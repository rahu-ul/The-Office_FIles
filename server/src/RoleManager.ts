import type { Ability, AbilityId, Role } from '../../shared/types'
import { Player, Room, notify, ensure } from './GameState'
import { ANALYST_FROM, OFFICER_FROM, limits, saboteurCount } from './GameRules'
import { compare, plant } from './EvidenceManager'
import { shuffle } from './random'

const abilitiesByRole: Record<Role, AbilityId[]> = {
  investigator: [],
  saboteur: ['plant', 'sabotage'],
  analyst: ['compare'],
  officer: ['firewall'],
}

export function assignRoles(room: Room) {
  const order = shuffle(room.players)
  const bad = order.slice(0, saboteurCount(order.length))
  const good = order.slice(bad.length)
  for (const p of bad) p.role = 'saboteur'
  for (const p of good) p.role = 'investigator'
  if (order.length >= ANALYST_FROM) {
    good[0].role = 'analyst'
    good[0].hint = `${good[1].name} is not a saboteur.`
  }
  if (order.length >= OFFICER_FROM) good[2].role = 'officer'
}

export const abilitiesOf = (room: Room, player: Player): Ability[] =>
  abilitiesByRole[player.role].map(id => ({ id, used: player.used[id], armed: id === 'firewall' && player.used.firewall && room.shield }))

const alertOfficers = (room: Room, text: string) => {
  for (const p of room.players) if (p.role === 'officer') notify(room, p, `Security alert: ${text}`)
}

const sabotageActive = (room: Room, now: number) => room.blurredUntil > now || room.players.some(p => p.jammedUntil > now)

function sabotage(room: Room, player: Player, value: unknown, now: number) {
  const { kind, target } = (value ?? {}) as { kind?: unknown; target?: unknown }
  ensure(kind === 'blackout' || kind === 'jam', 'Unknown sabotage')
  const victim = room.players.find(p => p.id === target)
  if (kind === 'jam') ensure(victim && victim.role !== 'saboteur', 'Choose a colleague who is not your partner')
  if (room.shield) {
    room.shield = false
    notify(room, player, 'Your sabotage was blocked by security. It is used up.')
    alertOfficers(room, 'your firewall blocked a sabotage attempt.')
    return
  }
  if (kind === 'jam') {
    victim!.jammedUntil = now + limits.jamMs
    victim!.lockedUntil = Math.max(victim!.lockedUntil, victim!.jammedUntil)
    notify(room, victim!, 'Your workstation was jammed for 15 seconds.')
    notify(room, player, `You jammed ${victim!.name}.`)
    alertOfficers(room, 'a workstation was jammed.')
  } else {
    room.blurredUntil = now + limits.blackoutMs
    notify(room, player, 'The evidence board is dark for 20 seconds.')
    alertOfficers(room, 'the evidence board was blacked out.')
  }
}

function firewall(room: Room, player: Player, now: number) {
  if (!sabotageActive(room, now)) {
    room.shield = true
    notify(room, player, 'Firewall armed. The next sabotage will be blocked.')
    return
  }
  room.blurredUntil = 0
  for (const p of room.players) {
    if (p.jammedUntil > now) {
      p.lockedUntil = 0
      p.jammedUntil = 0
    }
  }
  notify(room, player, 'Firewall used. The active sabotage was lifted.')
}

export function useAbility(room: Room, player: Player, id: AbilityId, value: unknown, now: number) {
  ensure(abilitiesByRole[player.role].includes(id), 'Your role cannot do that')
  ensure(!player.used[id], 'You already used this ability this round')
  if (id === 'plant') {
    plant(room, value)
    notify(room, player, 'Your note is on the board. Nobody can see who wrote it.')
    alertOfficers(room, 'an unverified document appeared on the case system.')
  }
  if (id === 'sabotage') sabotage(room, player, value, now)
  if (id === 'compare') notify(room, player, compare(room, value))
  if (id === 'firewall') firewall(room, player, now)
  player.used[id] = true
}
