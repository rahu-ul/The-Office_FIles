import type { ChatMessage, MissionId, AbilityId, Phase, Results, Role, Settings } from '../../shared/types'

export type Kind = 'access' | 'meeting' | 'security' | 'message' | 'revision' | 'tip'

export type Item = {
  key: string
  kind: Kind
  category: string
  title: string
  time: string
  text: string
  detail: string
  connection: string
  points: number[]
  planted: boolean
}

export type Ballot = { player?: string; suspect?: string }

export type Player = {
  id: string
  token: string
  name: string
  ready: boolean
  online: boolean
  offlineAt: number
  score: number
  points: number
  role: Role
  continued: boolean
  done: Record<MissionId, boolean>
  lockedUntil: number
  jammedUntil: number
  sequence: string[]
  revealUntil: number
  used: Record<AbilityId, boolean>
  notices: { id: number; text: string; temporary?: boolean }[]
  ballot: Ballot
  accused?: string
  hint?: string
  calledMeeting: boolean
  lastChat: number
}

export type CaseState = {
  culprit: number
  minute: number
  attempts: number
  terminal: number
  records: Item[]
  board: Item[]
  tipReleased: boolean
  events: { id: string; text: string }[]
  orders: Record<string, string[]>
}

export type Room = {
  id: string
  code: string
  host: string
  phase: Phase
  settings: Settings
  round: number
  endsAt: number
  startedAt: number
  duration: number
  players: Player[]
  chat: ChatMessage[]
  record: { investigator: number; saboteur: number }
  file: CaseState
  blurredUntil: number
  shield: boolean
  runoff?: boolean
  results?: Results
  sequence: number
}

export class GameError extends Error {}

export function ensure(condition: unknown, message: string): asserts condition {
  if (!condition) throw new GameError(message)
}

export const roundDefaults = () => ({
  points: 0,
  continued: false,
  done: { code: false, memory: false, timeline: false },
  lockedUntil: 0,
  jammedUntil: 0,
  sequence: [] as string[],
  revealUntil: 0,
  used: { plant: false, sabotage: false, compare: false, firewall: false },
  notices: [] as Player['notices'],
  ballot: {} as Ballot,
  accused: undefined,
  hint: undefined,
  calledMeeting: false,
  lastChat: 0,
})

export const emptyCase = (): CaseState => ({ culprit: 0, minute: 2, attempts: 3, terminal: 4, records: [], board: [], tipReleased: false, events: [], orders: {} })

export const nameOf = (room: Room, id?: string) => room.players.find(p => p.id === id)?.name ?? ''

export const notify = (room: Room, player: Player, text: string, temporary?: boolean) => {
  player.notices = [...player.notices, { id: ++room.sequence, text, temporary }].slice(-6)
}
