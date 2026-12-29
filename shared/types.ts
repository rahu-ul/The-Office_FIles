export type Phase = 'lobby' | 'briefing' | 'reveal' | 'investigation' | 'discuss' | 'vote' | 'results'
export type Role = 'investigator' | 'saboteur' | 'analyst' | 'officer'
export type Team = 'investigator' | 'saboteur'
export type Pace = 'quick' | 'standard' | 'long'
export type MissionId = 'code' | 'memory' | 'timeline'
export type AbilityId = 'plant' | 'sabotage' | 'compare' | 'firewall'
export type Settings = { rounds: number; maxPlayers: number; pace: Pace }

export type Evidence = {
  key: string
  number: number
  category: string
  title: string
  time: string
  text: string
  detail: string
  connection: string
  related: string[]
}

export type EvidenceSlot = { category: string; condition: string; found: boolean }

export type Suspect = { name: string; department: string; wing: string; card: string }

export type MissionView = {
  id: MissionId
  title: string
  brief: string
  story: string
  done: boolean
  teamDone: number
  teamGoal: number
  rules?: string[]
  options?: { id: string; label: string }[]
  length?: number
  sequence?: string[]
  revealUntil?: number
  ready?: boolean
}

export type Ability = { id: AbilityId; used: boolean; armed?: boolean }

export type ChatMessage = { id: number; playerId: string; name: string; text: string; refs: string[]; accused?: string }

export type Award = { title: string; names: string[]; why: string }

export type Results = {
  winner: Team
  reason: string
  culprit: string
  solution: string
  players: { id: string; name: string; role: Role; points: number; total: number; missions: number }[]
  awards: Award[]
  accuracy: number
  missionsDone: number
  missionsPossible: number
  evidenceFound: number
  evidenceTotal: number
  planted: string[]
}

export type View = {
  code: string
  me: string
  host: string
  phase: Phase
  round: number
  settings: Settings
  endsAt: number
  duration: number
  serverNow: number
  players: { id: string; name: string; ready: boolean; online: boolean; score: number; voted: boolean; continued: boolean; accusations: number }[]
  you?: {
    role: Role
    allies: string[]
    culprit?: string
    hint?: string
    lockedUntil: number
    abilities: Ability[]
    notices: { id: number; text: string }[]
    ballot: { player?: string; suspect?: string }
    accused?: string
  }
  suspects: Suspect[]
  missions: MissionView[]
  evidence: Evidence[]
  slots: EvidenceSlot[]
  blurredUntil: number
  meeting: { callers: number; needed: number; opensAt: number; called: boolean }
  chat: ChatMessage[]
  runoff?: boolean
  results?: Results
  record: { investigator: number; saboteur: number }
}

export type ActionType =
  | 'ready' | 'start' | 'next' | 'again' | 'leave' | 'continue'
  | 'recall' | 'answer' | 'plant' | 'sabotage' | 'compare' | 'firewall'
  | 'meeting' | 'chat' | 'accuse' | 'vote'

export type Action = { type: ActionType; value?: unknown }
export type Reply = { error?: string; code?: string; token?: string }
