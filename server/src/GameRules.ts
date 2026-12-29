import type { MissionId, Pace, Team } from '../../shared/types'

export const MIN_PLAYERS = 4
export const MAX_PLAYERS = 20
export const ANALYST_FROM = 5
export const OFFICER_FROM = 7

export const durations: Record<Pace, { briefing: number; reveal: number; investigation: number; discuss: number; vote: number; runoff: number }> = {
  quick: { briefing: 25, reveal: 25, investigation: 210, discuss: 100, vote: 45, runoff: 25 },
  standard: { briefing: 35, reveal: 35, investigation: 300, discuss: 180, vote: 60, runoff: 30 },
  long: { briefing: 45, reveal: 45, investigation: 390, discuss: 240, vote: 75, runoff: 30 },
}

export const missionIds: MissionId[] = ['code', 'memory', 'timeline']

export const points = { win: 100, saboteurVote: 50, culprit: 50, mission: 25, unexposed: 50 }

export const limits = {
  jamMs: 15000,
  blackoutMs: 20000,
  wrongAnswerMs: 5000,
  revealMs: 5000,
  chatGapMs: 800,
  chatLength: 200,
  chatKept: 80,
  plantsPerRound: 2,
  meetingCallers: 2,
  meetingOpensAt: 0.25,
  tipAt: 0.5,
  wrapUpMs: 15000,
  graceMs: 15000,
}

export const saboteurCount = (players: number) => (players <= 6 ? 1 : players <= 12 ? 2 : 3)

export const missionGoal = (players: number) => Math.max(1, Math.ceil((players - saboteurCount(players)) / 2))

export const verdict = (exposed: boolean, solved: boolean): { winner: Team; reason: string } => {
  if (exposed && solved) return { winner: 'investigator', reason: 'The team named the right culprit and exposed a saboteur.' }
  if (exposed) return { winner: 'saboteur', reason: 'A saboteur was exposed, but the team named the wrong culprit.' }
  if (solved) return { winner: 'saboteur', reason: 'The culprit was named, but no saboteur was exposed.' }
  return { winner: 'saboteur', reason: 'The team missed both the culprit and the saboteurs.' }
}
