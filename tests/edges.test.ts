import test from 'node:test'
import assert from 'assert/strict'
import { createRoom, addPlayer } from '../server/src/RoomManager'
import { act, setOnline, tick } from '../server/src/GameEngine'
import { view } from '../server/src/ViewBuilder'
import { suspects } from '../server/src/EvidenceManager'
import { codeAnswer } from '../server/src/MissionManager'
import type { Room } from '../server/src/GameState'

const host = (r: Room) => r.players.find(p => p.id === r.host)!
const next = (r: Room) => act(r, host(r), { type: 'next' })
function game(n: number, steps = 0) {
  const { room } = createRoom('p0', { maxPlayers: n })
  for (let i = 1; i < n; i++) addPlayer(room, `p${i}`)
  if (steps) act(room, host(room), { type: 'start' })
  for (let i = 1; i < steps; i++) next(room)
  return room
}

test('results never carry ballots or totals, for 4 and 20 players', () => {
  for (const n of [4, 20]) for (const voters of [0, 1, n]) {
    const r = game(n, 5)
    for (const p of r.players.slice(0, voters)) {
      const target = r.players[p === r.players[0] ? 1 : 0]
      act(r, p, { type: 'vote', value: { player: target.id, suspect: suspects[0].name } })
    }
    while (r.phase === 'vote') next(r)
    assert.doesNotMatch(JSON.stringify(view(r, r.players[0]).results), /Tally|votes"|exposed"|ballot/)
    if (!voters) assert.equal(r.results!.winner, 'saboteur')
  }
})

test('a tie that survives the runoff goes to the saboteurs', () => {
  const r = game(4, 5)
  const vote = () => r.players.forEach((p, i) => act(r, p, { type: 'vote', value: { player: r.players[i ^ 1].id, suspect: suspects[i % 2].name } }))
  vote()
  assert.ok(r.runoff)
  vote()
  assert.equal(r.results!.winner, 'saboteur')
})

test('host and multiple disconnects do not stall lobby or game', () => {
  for (const steps of [0, 3, 5]) {
    const r = game(8, steps)
    const gone = r.players.slice(0, 3)
    for (const p of gone) setOnline(r, p, false, Date.now())
    tick(r, Date.now() + 16000)
    assert.ok(!gone.some(p => p.id === r.host))
    setOnline(r, gone[0], true, Date.now())
    assert.notEqual(r.host, gone[0].id)
  }
})

test('invalid phases, repeats and private data are rejected or hidden', () => {
  const lobby = game(8)
  for (const type of ['answer', 'plant', 'compare', 'vote', 'chat', 'meeting'] as const)
    assert.throws(() => act(lobby, host(lobby), { type }))
  const r = game(8, 3)
  const bad = r.players.find(p => p.role === 'saboteur')!
  const good = r.players.find(p => p.role === 'investigator')!
  assert.throws(() => act(r, good, { type: 'answer', value: { mission: 'code', input: '' } }))
  act(r, bad, { type: 'plant', value: 'alibi' })
  assert.throws(() => act(r, bad, { type: 'plant', value: 'alibi' }))
  const input = codeAnswer(r.file, 1 + (r.players.indexOf(bad) % 3))
  act(r, bad, { type: 'answer', value: { mission: 'code', input } })
  assert.throws(() => act(r, bad, { type: 'answer', value: { mission: 'code', input } }))
  const seen = view(r, good)
  assert.equal(seen.you!.culprit, undefined)
  assert.deepEqual(seen.you!.allies, [])
  assert.ok(r.players.every(p => !JSON.stringify(seen).includes(p.token)))
  assert.equal(seen.missions[0].teamDone, view(r, bad).missions[0].teamDone)
  assert.equal(seen.missions[0].teamDone, 1)
})

test('runoff is neutral, survives reconnect views and hides other ballots', () => {
  const r = game(4, 5)
  r.players.forEach((p, i) => act(r, p, { type: 'vote', value: { player: r.players[i ^ 1].id, suspect: suspects[0].name } }))
  assert.equal(view(r, r.players[0]).runoff, true)
  act(r, r.players[0], { type: 'vote', value: { player: r.players[2].id, suspect: suspects[3].name } })
  setOnline(r, r.players[1], false, Date.now())
  setOnline(r, r.players[1], true, Date.now())
  const other = view(r, r.players[1])
  assert.deepEqual(other.you!.ballot, {})
  assert.ok(!JSON.stringify(other).includes(suspects[3].name + '"}'))
  assert.throws(() => act(r, r.players[0], { type: 'vote', value: { player: r.players[3].id, suspect: suspects[0].name } }))
})
