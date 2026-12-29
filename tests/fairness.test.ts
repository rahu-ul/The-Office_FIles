import test from 'node:test'
import assert from 'assert/strict'
import { createRoom, addPlayer } from '../server/src/RoomManager'
import { act } from '../server/src/GameEngine'
import { buildRecords, newCase, suspects } from '../server/src/EvidenceManager'
import { saboteurCount } from '../server/src/GameRules'

test('every culprit is the only suspect fitting all records', () => {
  for (let culprit = 0; culprit < 4; culprit++) {
    const records = buildRecords({ ...newCase(), culprit })
    assert.deepEqual([0, 1, 2, 3].filter(i => records.every(r => r.points.includes(i))), [culprit])
  }
})

test('roles and ballot-independent points for 4 to 20 players', () => {
  for (let n = 4; n <= 20; n++) {
    const { room, player } = createRoom('p0', { maxPlayers: n })
    for (let i = 1; i < n; i++) addPlayer(room, `p${i}`)
    const next = () => act(room, player, { type: 'next' })
    act(room, player, { type: 'start' })
    const count = (role: string) => room.players.filter(p => p.role === role).length
    assert.equal(count('saboteur'), saboteurCount(n))
    assert.equal(count('analyst'), n >= 5 ? 1 : 0)
    assert.equal(count('officer'), n >= 7 ? 1 : 0)
    for (let i = 0; i < 4; i++) next()
    const bad = room.players.find(p => p.role === 'saboteur')!
    const culprit = suspects[room.file.culprit].name
    for (const p of room.players.slice()) {
      const target = p === bad ? room.players.find(x => x !== p)! : bad
      act(room, p, { type: 'vote', value: { player: target.id, suspect: culprit } })
    }
    assert.equal(room.results?.winner, 'investigator')
    assert.equal(new Set(room.players.filter(p => p.role !== 'saboteur').map(p => p.points)).size, 1)
  }
})
