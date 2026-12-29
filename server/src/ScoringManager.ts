import type { Award, Results } from '../../shared/types'
import { Room } from './GameState'
import { missionIds, points, verdict } from './GameRules'
import { solution, suspects } from './EvidenceManager'
import { Outcome, leaders } from './VotingManager'

export function score(room: Room, outcome: Outcome): Results {
  const culprit = suspects[room.file.culprit].name
  const topPlayers = outcome.playerTally.length ? leaders(outcome.playerTally) : []
  const topSuspects = outcome.suspectTally.length ? leaders(outcome.suspectTally) : []
  const exposed = topPlayers.length === 1 && room.players.find(p => p.id === topPlayers[0])?.role === 'saboteur'
  const solved = topSuspects.length === 1 && topSuspects[0] === culprit
  const { winner, reason } = verdict(exposed, solved)
  const isBad = (id?: string) => room.players.find(p => p.id === id)?.role === 'saboteur'
  const missions = (p: Room['players'][number]) => missionIds.filter(id => p.done[id]).length

  for (const p of room.players) {
    const bad = p.role === 'saboteur'
    let earned = (bad ? 'saboteur' : 'investigator') === winner ? points.win : 0
    if (bad) earned += exposed ? 0 : points.unexposed
    else {
      earned += missions(p) * points.mission
      if (exposed) earned += points.saboteurVote
      if (solved) earned += points.culprit
    }
    p.points = earned
    p.score += earned
  }
  room.record[winner]++

  const good = room.players.filter(p => p.role !== 'saboteur')
  const awards: Award[] = []
  const award = (title: string, names: string[], why: string) => {
    if (names.length) awards.push({ title, names, why })
  }
  const best = <T>(list: T[], value: (x: T) => number) => {
    const max = Math.max(...list.map(value))
    return list.filter(x => value(x) === max)
  }
  award('MVP', best(room.players, p => p.points).map(p => p.name), 'Most points this round')
  award('Best Detective', best(good, missions).filter(p => missions(p) > 0).map(p => p.name), 'Most missions completed')
  if (winner === 'saboteur') {
    award('Best Saboteur', room.players.filter(p => p.role === 'saboteur').map(p => p.name), 'Kept the team from solving the case')
  }
  if (exposed && solved) award('Perfect Deduction', good.map(p => p.name), 'The team found the culprit and a saboteur')

  return {
    winner,
    reason,
    culprit,
    solution: solution(room.file),
    players: room.players.map(p => ({ id: p.id, name: p.name, role: p.role, points: p.points, total: p.score, missions: missions(p) })).sort((a, b) => b.total - a.total),
    awards,
    accuracy: (Number(exposed) + Number(solved)) * 50,
    missionsDone: good.reduce((n, p) => n + missions(p), 0),
    missionsPossible: good.length * missionIds.length,
    evidenceFound: room.file.board.filter(e => e.kind !== 'tip').length,
    evidenceTotal: room.file.records.length,
    planted: room.file.board.flatMap((e, i) => (e.planted ? [`Clue #${i + 1}: ${e.text}`] : [])),
  }
}
