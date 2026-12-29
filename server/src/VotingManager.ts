import { Player, Room, ensure } from './GameState'
import { suspects } from './EvidenceManager'

export const hasVoted = (player: Player) => Boolean(player.ballot.player || player.ballot.suspect)

export function cast(room: Room, player: Player, value: unknown) {
  ensure(!hasVoted(player), 'Your vote is locked')
  const { player: target, suspect } = (value ?? {}) as { player?: unknown; suspect?: unknown }
  ensure(typeof target === 'string' && room.players.some(p => p.id === target), 'Choose a player you suspect is a saboteur')
  ensure(target !== player.id, 'You cannot vote for yourself')
  ensure(typeof suspect === 'string' && suspects.some(s => s.name === suspect), 'Choose who took the Master File')
  player.ballot = { player: target, suspect }
}

export function count(values: (string | undefined)[]) {
  const tally = new Map<string, number>()
  for (const v of values) if (v) tally.set(v, (tally.get(v) ?? 0) + 1)
  return [...tally].sort((a, b) => b[1] - a[1])
}

export const leaders = (tally: [string, number][]) => tally.filter(t => t[1] === tally[0][1]).map(t => t[0])

export type Outcome = { playerTally: [string, number][]; suspectTally: [string, number][] }

export function resolve(room: Room): Outcome | undefined {
  const playerTally = count(room.players.map(p => p.ballot.player))
  const suspectTally = count(room.players.map(p => p.ballot.suspect))
  const tied = (tally: [string, number][]) => tally.length > 0 && leaders(tally).length > 1
  if (!room.runoff && (tied(playerTally) || tied(suspectTally))) {
    room.runoff = true
    for (const p of room.players) p.ballot = {}
    return undefined
  }
  return { playerTally, suspectTally }
}
