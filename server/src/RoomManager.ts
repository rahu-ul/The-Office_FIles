import { randomInt, randomUUID } from 'crypto'
import type { Settings } from '../../shared/types'
import { Player, Room, emptyCase, ensure, roundDefaults } from './GameState'
import { MAX_PLAYERS, MIN_PLAYERS, durations, limits } from './GameRules'

export const rooms = new Map<string, Room>()

const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

const clamp = (n: unknown, low: number, high: number, fallback: number) => Math.min(high, Math.max(low, Math.floor(Number(n ?? fallback)) || low))

export function addPlayer(room: Room, name: unknown): Player {
  const clean = typeof name === 'string' ? name.replace(/\s+/g, ' ').trim().slice(0, 16) : ''
  ensure(clean, 'Enter your name')
  ensure(room.phase === 'lobby', 'This game has already started. Ask the host for a rematch')
  ensure(room.players.length < room.settings.maxPlayers, 'Room is full')
  ensure(!room.players.some(p => p.name.toLowerCase() === clean.toLowerCase()), 'That name is taken in this room')
  const player: Player = { ...roundDefaults(), id: randomUUID(), token: randomUUID(), name: clean, ready: false, online: true, offlineAt: 0, score: 0, role: 'investigator' }
  room.players.push(player)
  return player
}

export function createRoom(name: unknown, input?: Partial<Settings> | null) {
  let code = ''
  do code = Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join('')
  while (rooms.has(code))
  const settings: Settings = {
    rounds: clamp(input?.rounds, 1, 5, 1),
    maxPlayers: clamp(input?.maxPlayers, MIN_PLAYERS, MAX_PLAYERS, MAX_PLAYERS),
    pace: input?.pace && Object.hasOwn(durations, input.pace) ? input.pace : 'standard',
  }
  const room: Room = {
    id: randomUUID(), code, host: '', phase: 'lobby', settings, round: 0, endsAt: 0, startedAt: 0, duration: 0,
    players: [], chat: [], record: { investigator: 0, saboteur: 0 }, file: emptyCase(), blurredUntil: 0, shield: false, sequence: 0,
  }
  const player = addPlayer(room, name)
  room.host = player.id
  rooms.set(code, room)
  return { room, player }
}

export function findRoom(code: unknown) {
  const room = rooms.get(String(code).trim().toUpperCase())
  ensure(room, 'Room not found. Check the code')
  return room
}

export const present = (player: Player, now: number) => player.online || now - player.offlineAt < limits.graceMs

export function migrateHost(room: Room, now: number) {
  if (room.players.some(p => p.id === room.host && present(p, now))) return false
  const next = room.players.find(p => p.online)
  if (!next || next.id === room.host) return false
  room.host = next.id
  return true
}

export function removePlayer(room: Room, player: Player) {
  room.players = room.players.filter(p => p !== player)
  if (room.host === player.id) room.host = room.players.find(p => p.online)?.id ?? room.players[0]?.id ?? ''
}
