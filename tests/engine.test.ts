import test from 'node:test'
import assert from 'assert/strict'
import { createRoom, addPlayer, findRoom, rooms } from '../server/src/RoomManager'
import { act, setOnline, tick } from '../server/src/GameEngine'
import { view } from '../server/src/ViewBuilder'
import { buildRecords, newCase, suspects } from '../server/src/EvidenceManager'
import { codeAnswer } from '../server/src/MissionManager'
import { durations, saboteurCount } from '../server/src/GameRules'
import { limiter } from '../server/src/SocketHandlers'
import type { Player, Room } from '../server/src/GameState'
import type { Role } from '../shared/types'

let clock = 1_000_000
const later = (ms: number) => (clock += ms)

function game(n: number, pace: 'quick' | 'standard' = 'quick') {
  const { room } = createRoom('p0', { maxPlayers: n, pace })
  for (let i = 1; i < n; i++) addPlayer(room, `p${i}`)
  return room
}
const host = (room: Room) => room.players.find(p => p.id === room.host)!
const next = (room: Room) => act(room, host(room), { type: 'next' }, later(10))
const startAt = (n: number, phase: 'investigation' | 'discuss' | 'vote') => {
  const room = game(n)
  act(room, host(room), { type: 'start' }, later(10))
  const steps = { investigation: 2, discuss: 3, vote: 4 }[phase]
  for (let i = 0; i < steps; i++) next(room)
  return room
}
const all = (room: Room, role: Role) => room.players.filter(p => p.role === role)
const one = (room: Room, role: Role) => all(room, role)[0]
const good = (room: Room) => room.players.filter(p => p.role !== 'saboteur')
const does = (room: Room, p: Player, type: Parameters<typeof act>[2]['type'], value?: unknown) => act(room, p, { type, value }, later(1000))
const solveCode = (room: Room, p: Player) => does(room, p, 'answer', { mission: 'code', input: codeAnswer(room.file, 1 + (room.players.indexOf(p) % 3)) })
const solveMemory = (room: Room, p: Player) => {
  does(room, p, 'recall')
  const sequence = [...p.sequence]
  later(6000)
  does(room, p, 'answer', { mission: 'memory', input: sequence })
}
const solveTimeline = (room: Room, p: Player) => does(room, p, 'answer', { mission: 'timeline', input: room.file.events.map(e => e.id) })
const culpritName = (room: Room) => suspects[room.file.culprit].name
const innocentName = (room: Room) => suspects[(room.file.culprit + 1) % 4].name

test('rooms: unique codes, joining rules and isolation', () => {
  const a = game(4)
  const b = game(4)
  assert.notEqual(a.code, b.code)
  assert.notEqual(a.id, b.id)
  assert.equal(findRoom(a.code.toLowerCase()), a)
  assert.throws(() => addPlayer(a, 'x'), /full/)
  assert.throws(() => findRoom('NOPE00'), /not found/)
  const open = createRoom('Asha').room
  assert.throws(() => addPlayer(open, 'asha'), /taken/)
  assert.throws(() => addPlayer(open, '   '), /name/)
  assert.throws(() => addPlayer(open, { toString: () => 'x' }), /name/)
  assert.equal(createRoom('z', { pace: 'toString' as never, maxPlayers: 999, rounds: -4 }).room.settings.pace, 'standard')
  assert.throws(() => act(a, b.players[0], { type: 'vote', value: {} }, clock))
  assert.equal(rooms.get(a.code), a)
})

for (const n of [4, 5, 7, 8, 13, 20])
  test(`roles for ${n} players`, () => {
    const room = startAt(n, 'investigation')
    assert.equal(all(room, 'saboteur').length, saboteurCount(n))
    assert.equal(all(room, 'analyst').length, n >= 5 ? 1 : 0)
    assert.equal(all(room, 'officer').length, n >= 7 ? 1 : 0)
    for (const p of room.players) {
      const v = view(room, p, clock)
      assert.ok(v.players.every(x => !('role' in x)))
      assert.equal(Boolean(v.you!.culprit), p.role === 'saboteur')
      if (p.role !== 'saboteur') assert.deepEqual(v.you!.allies, [])
      const text = JSON.stringify(v)
      for (const other of room.players) assert.ok(!text.includes(other.token))
      assert.ok(!text.includes('"planted"') && !text.includes('"points":['))
    }
    const analyst = one(room, 'analyst')
    if (analyst) assert.ok(!all(room, 'saboteur').some(s => analyst.hint!.startsWith(s.name)))
  })

test('the case is solvable for every culprit and never by one record', () => {
  for (let culprit = 0; culprit < 4; culprit++) {
    const records = buildRecords({ ...newCase(), culprit })
    assert.equal(records.length, 5)
    assert.equal(new Set(records.map(r => r.title)).size, 5)
    for (const r of records) {
      assert.equal(r.points.length, 2)
      assert.ok(r.points.includes(culprit))
    }
    const common = [0, 1, 2, 3].filter(i => records.every(r => r.points.includes(i)))
    assert.deepEqual(common, [culprit])
  }
})

test('phases run on server timers and show the next step', () => {
  const room = game(4)
  act(room, host(room), { type: 'start' }, later(10))
  const order = ['briefing', 'reveal', 'investigation', 'discuss', 'vote', 'results'] as const
  for (let i = 0; i < order.length - 1; i++) {
    assert.equal(room.phase, order[i])
    const phase = order[i]
    assert.equal(room.endsAt - room.startedAt, durations.quick[phase as 'vote'] * 1000)
    tick(room, room.endsAt - 1)
    assert.equal(room.phase, phase)
    clock = room.endsAt
    tick(room, clock)
  }
  assert.equal(room.phase, 'results')
  assert.equal(room.results!.winner, 'saboteur')
})

test('briefing advances once everyone online continues', () => {
  const room = game(4)
  act(room, host(room), { type: 'start' }, later(10))
  for (const p of room.players) does(room, p, 'continue')
  assert.equal(room.phase, 'reveal')
})

test('every completion counts toward evidence, so progress never exposes a role', () => {
  const room = startAt(4, 'investigation')
  const bad = one(room, 'saboteur')
  const [a, b] = good(room)
  solveCode(room, bad)
  assert.equal(room.file.board.length, 1)
  solveCode(room, a)
  assert.deepEqual(room.file.board.map(e => e.kind), ['access', 'message'])
  solveCode(room, b)
  solveMemory(room, a)
  solveMemory(room, b)
  solveTimeline(room, a)
  solveTimeline(room, b)
  assert.deepEqual(room.file.board.map(e => e.kind), ['access', 'message', 'meeting', 'security', 'revision'])
  assert.ok(view(room, a, clock).slots.every(s => s.found))
})

test('mission validation rejects wrong, repeated, early and malformed answers', () => {
  const room = startAt(4, 'investigation')
  const p = good(room)[0]
  does(room, p, 'answer', { mission: 'code', input: '0000' })
  assert.equal(p.done.code, false)
  assert.throws(() => solveCode(room, p), /locked/)
  later(6000)
  solveCode(room, p)
  assert.ok(p.done.code)
  assert.throws(() => solveCode(room, p), /already/)
  assert.throws(() => does(room, p, 'answer', { mission: 'memory', input: [] }), /Reveal/)
  does(room, p, 'recall')
  assert.equal(view(room, p, clock).missions[1].sequence!.length, 5)
  assert.throws(() => act(room, p, { type: 'answer', value: { mission: 'memory', input: p.sequence } }, clock), /disappear/)
  later(6000)
  assert.equal(view(room, p, clock).missions[1].sequence, undefined)
  assert.throws(() => does(room, p, 'recall'), /already shown/)
  for (const bad of [null, 'code', { mission: 'x' }, { mission: 'timeline', input: 'abc' }, { mission: 'memory', input: {} }])
    assert.throws(() => does(room, p, 'answer', bad))
})

test('saboteur plant and sabotage are limited and anonymous', () => {
  const room = startAt(4, 'investigation')
  const bad = one(room, 'saboteur')
  const victim = good(room)[0]
  assert.throws(() => does(room, victim, 'plant', innocentName(room)), /role/)
  assert.throws(() => does(room, bad, 'plant', culpritName(room)), /innocent/)
  does(room, bad, 'plant', innocentName(room))
  assert.throws(() => does(room, bad, 'plant', 'alibi'), /already/)
  const tip = view(room, victim, clock).evidence.at(-1)!
  assert.equal(tip.category, 'Unverified tip')
  assert.ok(!JSON.stringify(view(room, victim, clock)).includes('planted'))
  does(room, bad, 'sabotage', { kind: 'jam', target: victim.id })
  assert.throws(() => solveCode(room, victim), /locked/)
  assert.throws(() => does(room, bad, 'sabotage', { kind: 'blackout' }), /already/)
  later(16000)
  tick(room, clock)
  solveCode(room, victim)
  assert.ok(victim.done.code)
})

test('blackout hides the board from investigators only', () => {
  const room = startAt(4, 'investigation')
  const bad = one(room, 'saboteur')
  does(room, bad, 'sabotage', { kind: 'blackout' })
  assert.equal(view(room, good(room)[0], clock).evidence.length, 0)
  assert.equal(view(room, bad, clock).evidence.length, 1)
  later(21000)
  tick(room, clock)
  assert.equal(view(room, good(room)[0], clock).evidence.length, 1)
})

test('security officer blocks one sabotage and is alerted', () => {
  const room = startAt(8, 'investigation')
  const officer = one(room, 'officer')
  const [s1, s2] = all(room, 'saboteur')
  does(room, officer, 'firewall')
  assert.ok(view(room, officer, clock).you!.abilities[0].armed)
  does(room, s1, 'sabotage', { kind: 'blackout' })
  assert.equal(room.blurredUntil, 0)
  assert.ok(officer.notices.some(n => /blocked/.test(n.text)))
  does(room, s2, 'sabotage', { kind: 'blackout' })
  assert.ok(room.blurredUntil > clock)
  assert.throws(() => does(room, officer, 'firewall'), /already/)
})

test('security officer can lift an active sabotage', () => {
  const room = startAt(8, 'investigation')
  const officer = one(room, 'officer')
  const victim = one(room, 'investigator')
  const [s1, s2] = all(room, 'saboteur')
  does(room, s1, 'sabotage', { kind: 'jam', target: victim.id })
  does(room, s2, 'sabotage', { kind: 'blackout' })
  does(room, officer, 'firewall')
  assert.equal(room.blurredUntil, 0)
  assert.equal(victim.lockedUntil, 0)
})

test('senior analyst learns consistency once', () => {
  const room = startAt(5, 'investigation')
  const analyst = one(room, 'analyst')
  const bad = one(room, 'saboteur')
  does(room, bad, 'plant', innocentName(room))
  const [record, lie] = room.file.board
  assert.throws(() => does(room, analyst, 'compare', [record.key, record.key]), /different/)
  does(room, analyst, 'compare', [record.key, lie.key])
  const consistent = record.points.includes(lie.points[0])
  assert.match(analyst.notices.at(-1)!.text, consistent ? /can both be true/ : /cannot both be true/)
  assert.ok(!analyst.notices.at(-1)!.text.includes(culpritName(room)))
  assert.throws(() => does(room, analyst, 'compare', [record.key, lie.key]), /already/)
})

test('a genuine tip appears halfway through', () => {
  const room = startAt(4, 'investigation')
  tick(room, room.startedAt + room.duration * 500)
  assert.equal(room.file.board.length, 2)
  assert.equal(room.file.board[1].planted, false)
  assert.ok(room.file.board[1].points.includes(room.file.culprit))
})

test('emergency meeting needs time and two different players', () => {
  const room = startAt(4, 'investigation')
  const [a, b] = room.players
  assert.throws(() => act(room, a, { type: 'meeting' }, room.startedAt + 1000), /later/)
  clock = room.startedAt + room.duration * 300
  does(room, a, 'meeting')
  assert.throws(() => does(room, a, 'meeting'), /already/)
  assert.equal(room.phase, 'investigation')
  does(room, b, 'meeting')
  assert.equal(room.phase, 'discuss')
})

test('chat, evidence references and accusations', () => {
  const room = startAt(4, 'discuss')
  const [a, b] = room.players
  const key = room.file.board[0].key
  does(room, a, 'chat', { text: 'x'.repeat(500), refs: [key, 'fake', key] })
  assert.equal(room.chat[0].text.length, 200)
  assert.deepEqual(room.chat[0].refs, [key])
  assert.throws(() => act(room, a, { type: 'chat', value: { text: 'again' } }, clock), /too fast/)
  assert.throws(() => does(room, a, 'accuse', { target: a.id, reason: 'because reasons' }), /another/)
  assert.throws(() => does(room, a, 'accuse', { target: b.id, reason: 'no' }), /why/)
  does(room, a, 'accuse', { target: b.id, reason: 'pushed a note against the records', refs: [] })
  assert.throws(() => does(room, a, 'accuse', { target: b.id, reason: 'pushed a note again' }), /already/)
  assert.equal(view(room, b, clock).players.find(p => p.id === b.id)!.accusations, 1)
})

test('votes lock, stay private and reject invalid ballots', () => {
  const room = startAt(4, 'vote')
  const [a, b, c] = room.players
  const suspect = suspects[0].name
  assert.throws(() => does(room, a, 'vote', { player: a.id, suspect }), /yourself/)
  assert.throws(() => does(room, a, 'vote', { player: b.id, suspect: 'Nobody' }), /took/)
  assert.throws(() => does(room, a, 'vote', { player: 'ghost', suspect }), /Choose/)
  assert.throws(() => does(room, a, 'vote', { player: b.id }), /took/)
  does(room, a, 'vote', { player: b.id, suspect })
  assert.throws(() => does(room, a, 'vote', { player: c.id, suspect }), /locked/)
  assert.equal(a.ballot.player, b.id)
  const seen = view(room, b, clock)
  assert.ok(seen.players.find(p => p.id === a.id)!.voted)
  assert.deepEqual(seen.you!.ballot, {})
})

function ballots(room: Room, exposeSaboteur: boolean, rightCulprit: boolean) {
  const bad = one(room, 'saboteur')
  const target = exposeSaboteur ? bad : good(room)[0]
  const suspect = rightCulprit ? culpritName(room) : innocentName(room)
  for (const p of room.players) does(room, p, 'vote', { player: p === target ? room.players.find(x => x !== p)!.id : target.id, suspect })
}

for (const [expose, solve, winner] of [[true, true, 'investigator'], [true, false, 'saboteur'], [false, true, 'saboteur'], [false, false, 'saboteur']] as const)
  test(`win condition: exposed=${expose} culprit=${solve}`, () => {
    const room = startAt(4, 'vote')
    ballots(room, expose, solve)
    assert.equal(room.phase, 'results')
    assert.equal(room.results!.winner, winner)
    assert.equal(room.record[winner], 1)
    assert.equal(view(room, room.players[0], clock).results!.players.length, 4)
  })

test('disconnected players get a grace period, then stop blocking', () => {
  const room = startAt(4, 'vote')
  const bad = one(room, 'saboteur')
  const g = good(room)
  const suspect = culpritName(room)
  for (const p of g) does(room, p, 'vote', { player: p === bad ? g[0].id : bad.id, suspect })
  assert.equal(room.phase, 'vote')
  setOnline(room, bad, false, later(10))
  tick(room, later(5000))
  assert.equal(room.phase, 'vote')
  tick(room, later(11000))
  assert.equal(room.phase, 'results')
  const old = host(room)
  setOnline(room, old, false, later(10))
  assert.equal(room.host, old.id)
  tick(room, later(16000))
  assert.notEqual(room.host, old.id)
  assert.ok(host(room).online)
})

test('rematch resets state but keeps room history', () => {
  const room = startAt(4, 'vote')
  ballots(room, true, true)
  assert.throws(() => does(room, room.players.find(p => p.id !== room.host)!, 'again'), /host/)
  does(room, host(room), 'again')
  assert.equal(room.phase, 'lobby')
  assert.ok(room.players.every(p => p.score === 0))
  assert.equal(room.record.investigator, 1)
  assert.equal(view(room, room.players[0], clock).you, undefined)
})

test('players who left are not dealt into the next round', () => {
  const { room } = createRoom('p0', { rounds: 2, pace: 'quick' })
  for (let i = 1; i < 5; i++) addPlayer(room, `p${i}`)
  act(room, host(room), { type: 'start' }, later(10))
  for (let i = 0; i < 5; i++) next(room)
  const gone = room.players.find(p => p.id !== room.host)!
  setOnline(room, gone, false, later(10))
  later(20000)
  next(room)
  assert.equal(room.round, 2)
  assert.equal(room.players.length, 4)
  assert.ok(!room.players.includes(gone))
})

test('actions outside their phase or from the wrong person are rejected', () => {
  const room = game(4)
  const guest = room.players[1]
  assert.throws(() => does(room, guest, 'start'), /host/)
  assert.throws(() => does(room, guest, 'vote', {}))
  assert.throws(() => does(room, guest, 'answer', {}))
  assert.throws(() => does(room, guest, 'hack' as never), /Unknown/)
  act(room, host(room), { type: 'start' }, later(10))
  assert.throws(() => does(room, guest, 'next'), /host/)
  assert.throws(() => does(room, guest, 'ready'))
  assert.throws(() => addPlayer(room, 'late'), /started/)
  const small = createRoom('solo').room
  assert.throws(() => act(small, host(small), { type: 'start' }, clock), /at least 4/)
})

test('rate limiter blocks bursts', () => {
  const limit = limiter(3, 1000)
  limit('a')
  limit('a')
  limit('a')
  assert.throws(() => limit('a'), /Too many/)
  limit('b')
})
