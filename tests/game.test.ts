import test, { after, before } from 'node:test'
import assert from 'assert/strict'
import { ChildProcess, spawn } from 'child_process'
import { io, Socket } from 'socket.io-client'
import type { View } from '../shared/types'

const port = 3999
const url = `http://localhost:${port}`
const wait = (ms = 200) => new Promise(r => setTimeout(r, ms))
let server: ChildProcess
const sockets: Socket[] = []

before(async () => {
  server = spawn('npx', ['tsx', 'server/src/index.ts'], { env: { ...process.env, PORT: String(port), JOIN_LIMIT: '1000', MONGODB_URI: '' }, stdio: 'inherit', detached: true })
  while (!(await fetch(`${url}/health`).catch(() => null))) await wait()
})

after(() => {
  sockets.forEach(s => s.disconnect())
  process.kill(-server.pid!)
})

type Client = Socket & { v: View }
const client = () => {
  const s = io(url, { transports: ['websocket'], reconnection: false }) as Client
  s.on('state', (v: View) => (s.v = v))
  sockets.push(s)
  return s
}
const send = (s: Client, event: string, data: unknown) => s.timeout(5000).emitWithAck(event, data) as Promise<{ error?: string; code?: string; token?: string }>
const act = (s: Client, type: string, value?: unknown) => send(s, 'act', { type, value })
const ok = async (s: Client, type: string, value?: unknown) => {
  const r = await act(s, type, value)
  assert.ok(!r.error, `${type}: ${r.error}`)
}

const timeline = [/review date was removed/, /after tonight/, /signed in/, /cabinet was opened/, /reported missing/]

async function solveMissions(s: Client) {
  const record = s.v.evidence.find(e => e.category === 'Access log')!
  const [, terminal] = record.text.match(/terminal (\d)/)!
  const [, attempts] = record.text.match(/after (\d) failed/)!
  const minute = record.time.at(-1)!
  const [code, , order] = s.v.missions
  const add = Number(code.rules![3].match(/and (\d),/)![1])
  await ok(s, 'answer', { mission: 'code', input: `${attempts}${terminal}${minute}${(Number(attempts) + Number(terminal) + add) % 10}` })
  await ok(s, 'answer', { mission: 'timeline', input: timeline.map(pattern => order.options!.find(o => pattern.test(o.label))!.id) })
  await ok(s, 'recall')
  await wait()
  const sequence = s.v.missions[1].sequence!
  await wait(5500)
  await ok(s, 'answer', { mission: 'memory', input: sequence })
}

function deduce(v: View) {
  const fits = v.suspects.filter(x => {
    const pair = v.evidence.find(e => e.category === 'Revision history')!
    const absent = v.evidence.find(e => e.category === 'Meeting record')!
    const card = v.evidence.find(e => e.category === 'Security report')!
    const wing = v.evidence.find(e => e.category === 'Access log')!
    return pair.detail.concat(pair.text).includes(x.name) && absent.detail.includes(x.name) && card.text.includes(`A ${x.card.toLowerCase()}`) && wing.text.includes(`${x.wing} wing`)
  })
  assert.equal(fits.length, 1)
  return fits[0].name
}

async function fullGame(n: number) {
  const all = Array.from({ length: n }, client)
  const { code } = await send(all[0], 'create', { name: 'p0', settings: { maxPlayers: n, pace: 'standard' } })
  for (let i = 1; i < n; i++) assert.ok(!(await send(all[i], 'join', { name: `p${i}`, code })).error)
  await ok(all[0], 'start')
  await wait()
  assert.ok(all.every(s => s.v.phase === 'briefing'))
  for (const s of all) await ok(s, 'continue')
  await wait()
  assert.ok(all.every(s => s.v.phase === 'reveal'))
  for (const s of all) await ok(s, 'continue')
  await wait()
  assert.ok(all.every(s => s.v.phase === 'investigation'))
  const bad = all.filter(s => s.v.you!.role === 'saboteur')
  const good = all.filter(s => s.v.you!.role !== 'saboteur')
  assert.equal(bad.length, n <= 6 ? 1 : n <= 12 ? 2 : 3)
  await Promise.all(good.map(solveMissions))
  await wait()
  assert.ok(good.every(s => s.v.evidence.filter(e => e.category !== 'Unverified tip').length === 5))
  const culprit = deduce(good[0].v)
  assert.equal(culprit, bad[0].v.you!.culprit)
  await ok(all[0], 'next')
  await wait()
  await ok(good[0], 'chat', { text: 'The records agree', refs: [good[0].v.evidence[0].key] })
  await ok(good[0], 'accuse', { target: bad[0].v.me, reason: 'argued against the records' })
  await wait()
  assert.ok(all.every(s => s.v.chat.length === 2))
  for (const s of all) await ok(s, 'continue')
  await wait()
  assert.ok(all.every(s => s.v.phase === 'vote'))
  const target = bad[0].v.me
  for (const s of all) await ok(s, 'vote', { player: s.v.me === target ? good[0].v.me : target, suspect: culprit })
  await wait()
  assert.ok(all.every(s => s.v.phase === 'results' && s.v.results!.winner === 'investigator'))
  const results = all[0].v.results!
  assert.equal(results.missionsDone, good.length * 3)
  assert.equal(results.players.length, n)
  assert.ok(results.awards.some(a => a.title === 'MVP') && results.awards.some(a => a.title === 'Perfect Deduction'))
  await ok(all[0], 'again')
  await wait()
  assert.ok(all.every(s => s.v.phase === 'lobby' && !s.v.you && !s.v.results))
  return code!
}

test('complete games with 4, 8 and 20 players run side by side', { timeout: 60000 }, async () => {
  const codes = await Promise.all([fullGame(4), fullGame(8), fullGame(20)])
  assert.equal(new Set(codes).size, 3)
})

test('rooms stay isolated', async () => {
  const [a, b] = [client(), client()]
  const first = await send(a, 'create', { name: 'alice' })
  const second = await send(b, 'create', { name: 'bob' })
  await wait()
  assert.notEqual(first.code, second.code)
  assert.deepEqual(a.v.players.map(p => p.name), ['alice'])
  assert.deepEqual(b.v.players.map(p => p.name), ['bob'])
  const stranger = client()
  assert.ok((await send(stranger, 'resume', { code: second.code, token: first.token })).error)
  assert.ok((await send(a, 'join', { name: 'again', code: second.code })).error)
  assert.ok((await act(stranger, 'start')).error)
})

test('disconnect and reconnect keep the same seat and role', async () => {
  const all = Array.from({ length: 4 }, client)
  const seats = [await send(all[0], 'create', { name: 'r0' })]
  for (let i = 1; i < 4; i++) seats.push(await send(all[i], 'join', { name: `r${i}`, code: seats[0].code }))
  await ok(all[0], 'start')
  await wait()
  for (const s of all) await ok(s, 'continue')
  await wait()
  const { me, you } = all[0].v
  all[0].disconnect()
  await wait()
  assert.equal(all[1].v.players.find(p => p.id === me)!.online, false)
  assert.equal(all[1].v.host, me)
  assert.ok((await send(client(), 'join', { name: 'late', code: seats[0].code })).error)
  const back = client()
  assert.ok((await send(back, 'resume', { code: seats[0].code, token: 'wrong' })).error)
  assert.ok(!(await send(back, 'resume', { code: seats[0].code, token: seats[0].token })).error)
  await wait()
  assert.equal(back.v.me, me)
  assert.equal(back.v.you!.role, you!.role)
})

test('malformed and excessive client messages are refused safely', async () => {
  const s = client()
  for (const data of [null, 5, 'x', [], { code: {} }]) assert.ok((await send(s, 'join', data)).error)
  s.emit('create')
  s.emit('act', { type: 'start' })
  assert.ok(!(await send(s, 'create', { name: 'm', settings: null })).error)
  assert.ok((await act(s, '__proto__')).error)
  assert.ok((await send(s, 'act', null)).error)
  const replies = await Promise.all(Array.from({ length: 30 }, () => act(s, 'ready')))
  assert.ok(replies.some(r => /Too many/.test(r.error ?? '')))
  assert.ok((await fetch(`${url}/health`)).ok)
})
