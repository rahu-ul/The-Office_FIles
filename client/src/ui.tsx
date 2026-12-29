import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import type { ActionType, Role, View } from '../../shared/types'

export type Send = (type: ActionType, value?: unknown) => void
export type PhaseProps = { s: View; act: Send; now: number }

export const roleInfo: Record<Role, { name: string; color: string; about: string; objective: string; ability: string; win: string; tip: string }> = {
  investigator: {
    name: 'Investigator', color: '#7897C7',
    about: 'You work the case in the open. Your missions unlock the official records.',
    objective: 'Name who took the Master File and expose a saboteur.',
    ability: 'No special power. Your strength is missions, discussion and your vote.',
    win: 'The team wins only if the culprit is named correctly AND the most-voted player is a saboteur.',
    tip: 'Trust official records over anonymous notes. Ask people why they suspect someone.',
  },
  saboteur: {
    name: 'Saboteur', color: '#B94A48',
    about: 'You are protecting the culprit. Blend in and steer the team wrong.',
    objective: 'Get the team to name the wrong suspect, or to miss every saboteur.',
    ability: 'Once per round: plant one anonymous note, and use one sabotage (jam a colleague or black out the board).',
    win: 'Saboteurs win unless the team gets BOTH the culprit and a saboteur right.',
    tip: 'Do missions so you look busy. They also unlock evidence, so choose your moment.',
  },
  analyst: {
    name: 'Senior Analyst', color: '#D6B46A',
    about: 'An investigator with an eye for contradictions.',
    objective: 'Find the flaw in the evidence and guide the team without becoming a target.',
    ability: 'Once per round: compare two clues to learn whether they can both be true.',
    win: 'You win with the investigators.',
    tip: 'Compare an anonymous note with an official record.',
  },
  officer: {
    name: 'Security Officer', color: '#6FB7A8',
    about: 'An investigator who guards the case system.',
    objective: 'Keep the team working while saboteurs interfere.',
    ability: 'Once per round: use the firewall to block the next sabotage, or lift one that is active. You also get security alerts.',
    win: 'You win with the investigators.',
    tip: 'An alert tells you something happened, not who did it.',
  },
}

export function useNow() {
  const [now, set] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => set(Date.now()), 250)
    return () => clearInterval(t)
  }, [])
  return now
}

export const seconds = (until: number, now: number) => Math.max(0, Math.ceil((until - now) / 1000))

export const clock = (total: number) => `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const hue = [...name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % 360
  const initials = name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
  return (
    <span aria-hidden className="grid shrink-0 place-items-center rounded-full border border-white/25 font-serif font-bold" style={{ width: size, height: size, background: `hsl(${hue} 28% 28%)` }}>
      {initials}
    </span>
  )
}

export function Heading({ label, title, children }: { label: string; title: string; children?: ReactNode }) {
  return (
    <header>
      <p className="label">{label}</p>
      <h2 className="text-2xl">{title}</h2>
      {children && <p className="text-muted">{children}</p>}
    </header>
  )
}

const tips: Record<string, [string, string]> = {
  lobby: ['Waiting room', 'Press "I’m ready" so the host knows you are set. Only the host can start, once 4 or more players are in. Share the room code to invite others.'],
  reveal: ['Your secret role', 'Only your screen shows this card. Read your objective and ability, then continue. Keep your phone to yourself.'],
  investigation: ['First investigation', 'Tap a clue to inspect it. Open "Missions" to unlock more clues for your team. You can do all three.'],
  discuss: ['First meeting', 'Say who you suspect and why. Attach a clue to your message so others can check it. You get one formal accusation.'],
  vote: ['First vote', 'Answer both questions, then lock your vote. It cannot be changed. A tie means one short revote.'],
  results: ['Results', 'Roles are now public. Votes stay anonymous: only the outcome is shown. Awards are for recognition.'],
}

const seenKey = (k: string) => `tip-${k}`

export const resetTips = () => {
  try {
    Object.keys(tips).forEach(k => localStorage.removeItem(seenKey(k)))
  } catch {}
}

export function Tip({ phase }: { phase: string }) {
  const [hidden, set] = useState(() => {
    try {
      return Boolean(localStorage.getItem(seenKey(phase)))
    } catch {
      return false
    }
  })
  const show = !hidden && phase in tips
  useEffect(() => {
    if (show) document.body.dataset.guide = phase
    return () => {
      delete document.body.dataset.guide
    }
  }, [show, phase])
  if (!show) return null
  const dismiss = () => {
    try {
      localStorage.setItem(seenKey(phase), '1')
    } catch {}
    set(true)
  }
  return (
    <aside className="flex items-start gap-3 rounded-xl border border-steel bg-steel/10 p-3 text-sm">
      <p className="min-w-0 flex-1"><b className="block text-steel">{tips[phase][0]}</b>{tips[phase][1]}</p>
      <button aria-label="Dismiss tip" className="btn btn-ghost btn-small" onClick={dismiss}><X size={16} />Got it</button>
    </aside>
  )
}
