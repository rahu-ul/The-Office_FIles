import type { AbilityId, Action } from '../../shared/types'
import { Player, Room, notify, ensure, roundDefaults } from './GameState'
import { MIN_PLAYERS, durations, limits, missionIds } from './GameRules'
import { elapsed, enter } from './GamePhases'
import { newCase, releaseTip } from './EvidenceManager'
import { answer, recall, setupEvents } from './MissionManager'
import { assignRoles, useAbility } from './RoleManager'
import { cast, hasVoted, resolve } from './VotingManager'
import { score } from './ScoringManager'
import { migrateHost, present, removePlayer } from './RoomManager'

export function beginRound(room: Room, now: number) {
  room.round++
  room.chat = []
  room.blurredUntil = 0
  room.shield = false
  room.runoff = undefined
  room.results = undefined
  for (const p of room.players) Object.assign(p, roundDefaults())
  assignRoles(room)
  room.file = newCase()
  setupEvents(room)
  enter(room, 'briefing', now)
}

function closeVote(room: Room, now: number) {
  const outcome = resolve(room)
  if (!outcome) return enter(room, 'vote', now, durations[room.settings.pace].runoff)
  room.results = score(room, outcome)
  enter(room, 'results', now)
}

export function advance(room: Room, now: number) {
  if (room.phase === 'briefing') enter(room, 'reveal', now)
  else if (room.phase === 'reveal') enter(room, 'investigation', now)
  else if (room.phase === 'investigation') {
    room.blurredUntil = 0
    for (const p of room.players) p.notices = p.notices.filter(n => !n.temporary)
    enter(room, 'discuss', now)
  } else if (room.phase === 'discuss') enter(room, 'vote', now)
  else if (room.phase === 'vote') closeVote(room, now)
}

function settle(room: Room, now: number) {
  if (!room.players.some(p => p.online)) return
  const online = room.players.filter(p => present(p, now))
  if ((room.phase === 'briefing' || room.phase === 'reveal' || room.phase === 'discuss') && online.every(p => p.continued)) advance(room, now)
  else if (room.phase === 'vote' && online.every(hasVoted)) closeVote(room, now)
  else if (room.phase === 'investigation') {
    const finished = online.every(p => missionIds.every(id => p.done[id]))
    if (finished) room.endsAt = Math.min(room.endsAt, now + limits.wrapUpMs)
  }
}

export function tick(room: Room, now: number) {
  let changed = false
  if (room.blurredUntil && now >= room.blurredUntil) {
    room.blurredUntil = 0
    changed = true
  }
  for (const p of room.players) {
    if (p.lockedUntil && now >= p.lockedUntil) {
      p.lockedUntil = 0
      p.jammedUntil = 0
      changed = true
    }
    if (p.revealUntil && now >= p.revealUntil) {
      p.revealUntil = 0
      changed = true
    }
  }
  if (room.phase === 'investigation' && !room.file.tipReleased && elapsed(room, now) >= limits.tipAt) {
    releaseTip(room)
    changed = true
  }
  const lapsed = room.players.filter(p => !p.online && p.offlineAt && !present(p, now))
  if (lapsed.length) {
    for (const p of lapsed) p.offlineAt = 0
    migrateHost(room, now)
    settle(room, now)
    changed = true
  }
  if (room.endsAt && now >= room.endsAt) {
    advance(room, now)
    changed = true
  }
  return changed
}

export function setOnline(room: Room, player: Player, online: boolean, now: number) {
  player.online = online
  player.offlineAt = online ? 0 : now
  migrateHost(room, now)
}

const refsFrom = (room: Room, refs: unknown) =>
  Array.isArray(refs) ? [...new Set(refs)].filter((k): k is string => room.file.board.some(e => e.key === k)).slice(0, 3) : []

const say = (room: Room, player: Player, text: string, refs: string[], now: number, accused?: string) => {
  player.lastChat = now
  room.chat = [...room.chat, { id: ++room.sequence, playerId: player.id, name: player.name, text, refs, accused }].slice(-limits.chatKept)
}

export function act(room: Room, player: Player, action: Action, now = Date.now()) {
  const { type, value } = action
  const host = player.id === room.host
  const inPhase = (...phases: Room['phase'][]) => ensure(phases.includes(room.phase), 'That is not possible right now')
  const hostOnly = () => ensure(host, 'Only the host can do that')

  switch (type) {
    case 'ready':
      inPhase('lobby')
      player.ready = !player.ready
      return
    case 'leave':
      inPhase('lobby', 'results')
      removePlayer(room, player)
      return
    case 'start': {
      inPhase('lobby')
      hostOnly()
      const online = room.players.filter(p => p.online)
      ensure(online.length >= MIN_PLAYERS, `Need at least ${MIN_PLAYERS} players`)
      room.players = online
      room.round = 0
      beginRound(room, now)
      return
    }
    case 'next':
      hostOnly()
      if (room.phase === 'results') {
        ensure(room.round < room.settings.rounds, 'That was the last round. Start a rematch')
        const staying = room.players.filter(p => present(p, now))
        ensure(staying.length >= MIN_PLAYERS, `Need at least ${MIN_PLAYERS} players`)
        room.players = staying
        beginRound(room, now)
        return
      }
      inPhase('briefing', 'reveal', 'investigation', 'discuss', 'vote')
      advance(room, now)
      return
    case 'again':
      inPhase('results')
      hostOnly()
      room.players = room.players.filter(p => p.online)
      for (const p of room.players) Object.assign(p, roundDefaults(), { score: 0, ready: false, role: 'investigator' })
      room.round = 0
      room.results = undefined
      room.runoff = undefined
      room.chat = []
      enter(room, 'lobby', now)
      return
    case 'continue':
      inPhase('briefing', 'reveal', 'discuss')
      player.continued = true
      settle(room, now)
      return
    case 'recall':
      inPhase('investigation')
      recall(player, now)
      return
    case 'answer': {
      inPhase('investigation')
      const correct = answer(room, player, value, now)
      notify(room, player, correct ? 'Correct. Mission complete.' : 'Not quite. Try again in 5 seconds.', true)
      settle(room, now)
      return
    }
    case 'plant':
    case 'sabotage':
    case 'compare':
    case 'firewall':
      inPhase('investigation')
      useAbility(room, player, type as AbilityId, value, now)
      return
    case 'meeting':
      inPhase('investigation')
      ensure(elapsed(room, now) >= limits.meetingOpensAt, 'Meetings open a little later. Investigate first')
      ensure(!player.calledMeeting, 'You already called for a meeting')
      player.calledMeeting = true
      if (room.players.filter(p => p.calledMeeting && p.online).length >= limits.meetingCallers) advance(room, now)
      return
    case 'chat': {
      inPhase('discuss')
      const { text, refs } = (value ?? {}) as { text?: unknown; refs?: unknown }
      const clean = typeof text === 'string' ? text.trim().slice(0, limits.chatLength) : ''
      ensure(clean, 'Type a message')
      ensure(now - player.lastChat >= limits.chatGapMs, 'You are sending messages too fast')
      say(room, player, clean, refsFrom(room, refs), now)
      return
    }
    case 'accuse': {
      inPhase('discuss')
      const { target, reason, refs } = (value ?? {}) as { target?: unknown; reason?: unknown; refs?: unknown }
      const accused = room.players.find(p => p.id === target)
      ensure(accused && accused !== player, 'Choose another player to accuse')
      const clean = typeof reason === 'string' ? reason.trim().slice(0, limits.chatLength) : ''
      ensure(clean.length >= 8, 'Explain why in at least 8 characters')
      ensure(!player.accused, 'You already made your accusation this round')
      player.accused = accused.id
      say(room, player, clean, refsFrom(room, refs), now, accused.name)
      return
    }
    case 'vote':
      inPhase('vote')
      cast(room, player, value)
      settle(room, now)
      return
    default:
      ensure(false, 'Unknown action')
  }
}
