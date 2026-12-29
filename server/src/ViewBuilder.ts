import type { View } from '../../shared/types'
import { Player, Room, nameOf } from './GameState'
import { limits } from './GameRules'
import { evidenceView, slots, suspects } from './EvidenceManager'
import { missionViews } from './MissionManager'
import { abilitiesOf } from './RoleManager'
import { hasVoted } from './VotingManager'

export function view(room: Room, player: Player, now = Date.now()): View {
  const live = room.phase !== 'lobby'
  const bad = player.role === 'saboteur'
  const hidden = room.blurredUntil > now && !bad
  const playing = live && room.phase !== 'briefing'
  const investigating = room.phase === 'investigation'
  return {
    code: room.code,
    me: player.id,
    host: room.host,
    phase: room.phase,
    round: room.round,
    settings: room.settings,
    endsAt: room.endsAt,
    duration: room.duration,
    serverNow: now,
    players: room.players.map(p => ({
      id: p.id, name: p.name, ready: p.ready, online: p.online, score: p.score,
      voted: hasVoted(p), continued: p.continued, accusations: room.players.filter(x => x.accused === p.id).length,
    })),
    you: playing
      ? {
          role: player.role,
          allies: bad ? room.players.filter(p => p.role === 'saboteur' && p !== player).map(p => p.name) : [],
          culprit: bad ? suspects[room.file.culprit].name : undefined,
          hint: player.hint,
          lockedUntil: player.lockedUntil,
          abilities: abilitiesOf(room, player),
          notices: player.notices,
          ballot: player.ballot,
          accused: player.accused && nameOf(room, player.accused),
        }
      : undefined,
    suspects: live ? suspects : [],
    missions: investigating ? missionViews(room, player, now) : [],
    evidence: playing && room.phase !== 'reveal' && !hidden ? evidenceView(room) : [],
    slots: playing ? slots(room) : [],
    blurredUntil: hidden ? room.blurredUntil : 0,
    meeting: {
      callers: investigating ? room.players.filter(p => p.calledMeeting && p.online).length : 0,
      needed: limits.meetingCallers,
      opensAt: investigating ? room.startedAt + room.duration * 1000 * limits.meetingOpensAt : 0,
      called: player.calledMeeting,
    },
    chat: room.phase === 'discuss' || room.phase === 'vote' ? room.chat : [],
    runoff: room.phase === 'vote' ? room.runoff : undefined,
    results: room.phase === 'results' ? room.results : undefined,
    record: room.record,
  }
}
