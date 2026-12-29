import type { Phase } from '../../shared/types'
import { Room } from './GameState'
import { durations } from './GameRules'

export function enter(room: Room, phase: Phase, now: number, seconds?: number) {
  const table = durations[room.settings.pace] as Partial<Record<Phase, number>>
  const length = seconds ?? table[phase] ?? 0
  room.phase = phase
  room.startedAt = now
  room.duration = length
  room.endsAt = length ? now + length * 1000 : 0
  for (const p of room.players) p.continued = false
}

export const elapsed = (room: Room, now: number) => (room.duration ? (now - room.startedAt) / (room.duration * 1000) : 0)
