import { randomInt } from 'crypto'
import type { MissionId, MissionView } from '../../shared/types'
import { CaseState, Player, Room, ensure } from './GameState'
import { limits, missionGoal, missionIds } from './GameRules'
import { teamDone, unlock } from './EvidenceManager'
import { shortKey, shuffle } from './random'

export const symbols = [
  { id: 'folder', label: 'Folder' },
  { id: 'key', label: 'Key' },
  { id: 'clock', label: 'Clock' },
  { id: 'phone', label: 'Phone' },
  { id: 'coffee', label: 'Coffee' },
  { id: 'stamp', label: 'Stamp' },
]

const eventTexts = [
  'The review date was removed from the file',
  'The "after tonight" message was sent',
  'Someone signed in to the retired archive account',
  'The Master File cabinet was opened',
  'The Master File was reported missing',
]

const eventRules = [
  'The review date was edited before the message was sent.',
  'The sign-in happened after the message was sent.',
  'The cabinet was opened after the sign-in, on the same evening.',
  'Nobody noticed the file was gone until the next morning.',
]

const info: Record<MissionId, { title: string; brief: string; story: string }> = {
  code: { title: 'Access Code Reconstruction', brief: 'Open the Access log clue, then follow the four rules to build the 4-digit code.', story: 'The code unlocks the deleted-message archive.' },
  memory: { title: 'Memory Recovery', brief: 'Reveal the torn note, memorise the order of items, then tap them back in the same order.', story: 'The note restores the real meeting minutes.' },
  timeline: { title: 'Timeline Reconstruction', brief: 'Tap the five events from earliest to latest, using the rules as your guide.', story: 'A clean timeline releases the cabinet security report.' },
}

const extra = (room: Room, player: Player) => 1 + (room.players.indexOf(player) % 3)

export const codeAnswer = (file: CaseState, add: number) => `${file.attempts}${file.terminal}${file.minute}${(file.attempts + file.terminal + add) % 10}`

export function setupEvents(room: Room) {
  room.file.events = eventTexts.map(text => ({ id: shortKey(), text }))
  for (const player of room.players) {
    let order = shuffle(room.file.events.map(e => e.id))
    if (order.every((id, i) => id === room.file.events[i].id)) order = order.reverse()
    room.file.orders[player.id] = order
  }
}

export function recall(player: Player, now: number) {
  ensure(!player.done.memory, 'You already recovered this note')
  ensure(player.lockedUntil <= now, 'You are locked for a few seconds')
  ensure(!player.sequence.length || player.revealUntil > now, 'The note was already shown. Enter the order from memory')
  if (player.sequence.length) return
  player.sequence = Array.from({ length: 5 }, () => symbols[randomInt(symbols.length)].id)
  player.revealUntil = now + limits.revealMs
}

const isMission = (id: unknown): id is MissionId => missionIds.includes(id as MissionId)

export function answer(room: Room, player: Player, value: unknown, now: number) {
  const { mission, input } = (value ?? {}) as { mission?: unknown; input?: unknown }
  ensure(isMission(mission), 'Unknown mission')
  ensure(!player.done[mission], 'Mission already completed')
  ensure(player.lockedUntil <= now, 'You are locked for a few seconds')
  let correct = false
  if (mission === 'code') {
    ensure(typeof input === 'string' && /^\d{4}$/.test(input), 'Enter all 4 digits')
    correct = input === codeAnswer(room.file, extra(room, player))
  } else if (mission === 'memory') {
    ensure(player.sequence.length, 'Reveal the note first')
    ensure(player.revealUntil <= now, 'Wait for the note to disappear')
    ensure(Array.isArray(input) && input.length === player.sequence.length, 'Choose all 5 items')
    correct = input.join() === player.sequence.join()
    if (!correct) player.sequence = []
  } else {
    ensure(Array.isArray(input) && input.length === eventTexts.length, 'Place all 5 events')
    correct = input.join() === room.file.events.map(e => e.id).join()
  }
  if (!correct) {
    player.lockedUntil = now + limits.wrongAnswerMs
    return false
  }
  player.done[mission] = true
  unlock(room)
  return true
}

export function missionViews(room: Room, player: Player, now: number): MissionView[] {
  const goal = missionGoal(room.players.length)
  return missionIds.map(id => {
    const view: MissionView = { id, ...info[id], done: player.done[id], teamDone: Math.min(goal, teamDone(room, id)), teamGoal: goal }
    if (id === 'code')
      view.rules = [
        'Digit 1: the number of failed login attempts.',
        'Digit 2: the terminal number.',
        'Digit 3: the last digit of the login time.',
        `Digit 4: add digit 1, digit 2 and ${extra(room, player)}, then keep only the last digit.`,
      ]
    if (id === 'memory') {
      view.options = symbols
      view.length = 5
      view.ready = player.sequence.length > 0 && player.revealUntil <= now
      if (player.sequence.length && player.revealUntil > now) {
        view.sequence = player.sequence
        view.revealUntil = player.revealUntil
      }
    }
    if (id === 'timeline') {
      view.rules = eventRules
      view.options = (room.file.orders[player.id] ?? []).map(key => ({ id: key, label: room.file.events.find(e => e.id === key)!.text }))
    }
    return view
  })
}
