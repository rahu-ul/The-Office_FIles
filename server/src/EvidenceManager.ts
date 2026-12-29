import { randomInt } from 'crypto'
import type { Evidence, EvidenceSlot, Suspect } from '../../shared/types'
import { CaseState, Item, Kind, Room, emptyCase, ensure } from './GameState'
import { limits, missionGoal, missionIds } from './GameRules'
import { shortKey } from './random'

export const suspects: Suspect[] = [
  { name: 'Priya Nair', department: 'Finance', wing: 'East', card: 'Blue' },
  { name: 'Marcus Reed', department: 'Legal', wing: 'East', card: 'Red' },
  { name: 'Elena Petrova', department: 'IT', wing: 'West', card: 'Blue' },
  { name: 'Dev Kapoor', department: 'Operations', wing: 'West', card: 'Red' },
]

const categories: Record<Kind, string> = {
  access: 'Access log',
  meeting: 'Meeting record',
  security: 'Security report',
  message: 'Deleted message',
  revision: 'Revision history',
  tip: 'Unverified tip',
}

const recordOrder: Kind[] = ['access', 'message', 'meeting', 'security', 'revision']

const conditions: Record<Kind, string> = {
  access: 'Open from the start of the investigation',
  message: 'Team completes Access Code Reconstruction',
  meeting: 'Team completes Memory Recovery',
  security: 'Team completes Timeline Reconstruction',
  revision: 'Team completes all three missions',
  tip: '',
}

const related: Record<Kind, Kind[]> = {
  access: ['security', 'message'],
  meeting: ['security', 'access'],
  security: ['access', 'meeting'],
  message: ['revision', 'access'],
  revision: ['message', 'meeting'],
  tip: ['security', 'meeting'],
}

const item = (kind: Kind, title: string, time: string, text: string, detail: string, connection: string, points: number[], planted = false): Item => ({
  key: shortKey(), kind, category: categories[kind], title, time, text, detail, connection, points, planted,
})

export function buildRecords(file: CaseState): Item[] {
  const c = file.culprit
  const { wing, card } = suspects[c]
  const present = [suspects[c ^ 1].name, suspects[c ^ 2].name]
  const pair = [suspects[c].name, suspects[c ^ 3].name].sort()
  return [
    item('access', 'Unusual login on the archive account', `21:0${file.minute}`,
      `The retired "review-temp" account signed in from terminal ${file.terminal} in the ${wing} wing after ${file.attempts} failed attempts.`,
      `This account has not been used since March. Only people who sit in the ${wing} wing can reach terminal ${file.terminal} after 20:00.`,
      'Someone prepared a way into the archive minutes before the cabinet was opened.',
      [c, c ^ 1]),
    item('message', 'Recovered message sent before the theft', '17:40',
      `"Relax. After tonight nobody can hold the review without the original." Sent from the ${wing} wing kiosk, then deleted.`,
      'The file was not reported missing until the next morning. The writer knew what would happen.',
      'Prior knowledge: the theft was planned, not opportunistic.',
      [c, c ^ 1]),
    item('meeting', 'Minutes that do not add up', '21:00 to 21:30',
      `The minutes list all four staff as present. The 21:05 show of hands records only two votes: ${present.join(' and ')}.`,
      `So two people listed as present were out of the room: ${pair.join(' and ')}.`,
      'The written alibi is false for whoever slipped out.',
      [c, c ^ 3]),
    item('security', 'Cabinet opened by an access card', '21:04',
      `A ${card.toLowerCase()} access card opened the Master File cabinet. The card number was wiped from the export.`,
      'Card colours are listed on the suspect profiles. The wipe happened from inside the building.',
      'The same person who wiped the number had something to hide.',
      [c, c ^ 2]),
    item('revision', 'A hidden partnership in the file history', '16:12',
      `Revision 7 removed the review date. It was saved under the shared "Aster" login held only by ${pair.join(' and ')}.`,
      'Neither mentioned this side project during the review preparation.',
      'The edit links the file change to the two people who shared that login.',
      [c, c ^ 3]),
  ]
}

const sighting = (suspect: number, planted: boolean) =>
  item('tip', 'Anonymous note about the cabinet', '21:04',
    `"I saw ${suspects[suspect].name} at the cabinet with a folder."`,
    'Nobody signed it. It may be true, or a saboteur may have written it.',
    'Check it against the official records before trusting it.',
    [suspect], planted)

const alibi = (suspect: number, planted: boolean) =>
  item('tip', 'Anonymous note offering an alibi', '21:04',
    `"${suspects[suspect].name} was with me on a call the whole time."`,
    'Nobody signed it. It may be true, or a saboteur may have written it.',
    'Check it against the official records before trusting it.',
    [0, 1, 2, 3].filter(i => i !== suspect), planted)

export function newCase(): CaseState {
  const file: CaseState = { ...emptyCase(), culprit: randomInt(4), minute: 1 + randomInt(3), attempts: 2 + randomInt(5), terminal: 2 + randomInt(8) }
  file.records = buildRecords(file)
  file.board = [file.records[0]]
  return file
}

export function teamDone(room: Room, id: (typeof missionIds)[number]) {
  return room.players.filter(p => p.done[id]).length
}

const earned = (room: Room, kind: Kind) => {
  const goal = missionGoal(room.players.length)
  const met = missionIds.map(id => teamDone(room, id) >= goal)
  return { access: true, message: met[0], meeting: met[1], security: met[2], revision: met.every(Boolean), tip: false }[kind]
}

export function unlock(room: Room) {
  for (const record of room.file.records)
    if (!room.file.board.some(e => e.key === record.key) && earned(room, record.kind)) room.file.board.push(record)
}

export function releaseTip(room: Room) {
  const { culprit } = room.file
  room.file.tipReleased = true
  const others = [0, 1, 2, 3].filter(i => i !== culprit)
  room.file.board.push(randomInt(2) ? sighting(culprit, false) : alibi(others[randomInt(3)], false))
}

export const plantedCount = (room: Room) => room.file.board.filter(e => e.planted).length

export function plant(room: Room, choice: unknown) {
  ensure(plantedCount(room) < limits.plantsPerRound, 'The board cannot take any more planted notes this round')
  const { culprit } = room.file
  if (choice === 'alibi') {
    room.file.board.push(alibi(culprit, true))
    return
  }
  const target = suspects.findIndex(s => s.name === choice)
  ensure(target >= 0 && target !== culprit, 'Choose an innocent suspect to frame, or give the culprit an alibi')
  room.file.board.push(sighting(target, true))
}

export function compare(room: Room, value: unknown) {
  ensure(Array.isArray(value) && value.length === 2 && value[0] !== value[1], 'Choose two different clues')
  const [a, b] = (value as unknown[]).map(key => {
    const index = room.file.board.findIndex(e => e.key === key)
    ensure(index >= 0, 'That clue is not on the board')
    return { ...room.file.board[index], number: index + 1 }
  })
  const shared = a.points.filter(p => b.points.includes(p))
  if (!shared.length) return `Inconsistency: clue #${a.number} and clue #${b.number} cannot both be true.`
  const link = shared.length === 1 ? 'Exactly one suspect fits both.' : 'More than one suspect still fits both.'
  return `Hidden connection: clue #${a.number} and clue #${b.number} can both be true. ${link}`
}

export function evidenceView(room: Room): Evidence[] {
  const { board } = room.file
  return board.map((e, i) => ({
    key: e.key,
    number: i + 1,
    category: e.category,
    title: e.title,
    time: e.time,
    text: e.text,
    detail: e.detail,
    connection: e.connection,
    related: board.filter(other => other.key !== e.key && related[e.kind].includes(other.kind)).map(other => other.key),
  }))
}

export const slots = (room: Room): EvidenceSlot[] =>
  recordOrder.map(kind => ({ category: categories[kind], condition: conditions[kind], found: room.file.board.some(e => e.kind === kind) }))

export const solution = (file: CaseState) => {
  const s = suspects[file.culprit]
  return `${s.name} of ${s.department} took the Master File. Every official record fits only one person: ${s.wing} wing, ${s.card.toLowerCase()} card, absent from the 21:05 vote.`
}

