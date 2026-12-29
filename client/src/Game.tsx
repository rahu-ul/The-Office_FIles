import { useCallback, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Clock, Crown, Eye, EyeOff, Users, WifiOff } from 'lucide-react'
import type { Reply } from '../../shared/types'
import type { Snapshot } from './App'
import { socket } from './net'
import { Avatar, Send, Tip, clock, roleInfo, seconds, useNow } from './ui'
import Lobby from './phases/Lobby'
import Briefing from './phases/Briefing'
import Reveal from './phases/Reveal'
import Investigation from './phases/Investigation'
import Discussion from './phases/Discussion'
import VotePhase from './phases/Vote'
import Results from './phases/Results'

const steps = [['briefing', 'Briefing'], ['reveal', 'Role'], ['investigation', 'Investigate'], ['discuss', 'Discuss'], ['vote', 'Vote'], ['results', 'Results']]

const next: Record<string, string> = {
  lobby: 'Get ready and wait for the host to start.',
  briefing: 'Read the case file, then continue.',
  reveal: 'Read your secret role, then continue.',
  investigation: 'Inspect clues and finish your missions before the timer ends.',
  discuss: 'Share what you found. Press "Ready to vote" when done.',
  vote: 'Answer the ballot and lock your vote.',
  results: 'See who was who, then play again.',
}

export default function Game({ s, done }: { s: Snapshot; done: (r: Reply) => void }) {
  const now = useNow() + s.offset
  const [peek, setPeek] = useState(false)
  const act: Send = useCallback((type, value) => { socket.emit('act', { type, value }, done) }, [done])
  const host = s.host === s.me
  const left = seconds(s.endsAt, now)
  const share = s.duration ? Math.min(100, (left / s.duration) * 100) : 0
  const at = steps.findIndex(x => x[0] === s.phase)
  const props = { s, act, now }
  const role = s.you && roleInfo[s.you.role]

  return (
    <>
      <header className="flex items-center justify-between gap-2">
        <span className="text-sm text-muted">Room <b className="tracking-widest text-paper">{s.code}</b>{s.round > 0 && ` · Round ${s.round}/${s.settings.rounds}`}</span>
        {s.endsAt > 0 && <span role="timer" className={`flex items-center gap-1 font-serif text-2xl font-bold ${left <= 15 ? 'text-danger' : 'text-gold'}`}><Clock size={18} />{clock(left)}</span>}
      </header>
      {s.phase !== 'lobby' && (
        <ol className="grid grid-cols-6 gap-1 text-center text-[10px] sm:text-xs">
          {steps.map(([id, label], i) => <li key={id} aria-current={id === s.phase ? 'step' : undefined} className={`min-w-0 truncate border-t-4 pt-1 ${i === at ? 'border-gold text-paper' : i < at ? 'border-gold/40 text-muted' : 'border-white/10 text-muted'}`}>{label}</li>)}
        </ol>
      )}
      {s.endsAt > 0 && <div className="h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-steel transition-[width] duration-300" style={{ width: `${share}%` }} /></div>}
      <p className="text-sm"><b className="text-gold">Now: </b>{next[s.phase]}</p>
      <Tip key={s.phase} phase={s.phase} />

      {role && !['briefing', 'reveal', 'results'].includes(s.phase) && (
        <div className="rounded-xl border-l-4 bg-charcoal p-3 text-sm" style={{ borderColor: peek ? role.color : '#aab4c8' }}>
          <button className="flex min-h-11 w-full cursor-pointer items-center gap-2 text-left" aria-expanded={peek} onClick={() => setPeek(!peek)}>
            {peek ? <EyeOff size={18} /> : <Eye size={18} />}{peek ? 'Hide my secret role' : 'Show my secret role'}
          </button>
          {peek && (
            <div className="flex flex-col gap-1">
              <b style={{ color: role.color }}>{role.name}</b>
              <p>{role.objective}</p>
              <p className="text-muted">{role.ability}</p>
              {s.you!.culprit && <p>The culprit you protect: <b>{s.you!.culprit}</b></p>}
              {s.you!.allies.length > 0 && <p>Partners: {s.you!.allies.join(', ')}</p>}
              {s.you!.hint && <p>{s.you!.hint}</p>}
            </div>
          )}
        </div>
      )}

      {s.you && s.you.notices.length > 0 && s.phase !== 'results' && (
        <ul aria-live="polite" className="flex flex-col gap-1">
          <AnimatePresence initial={false}>
            {s.you.notices.slice(-2).map(n => <motion.li key={n.id} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-lg border border-gold/40 bg-gold/10 px-3 py-2 text-sm">{n.text}</motion.li>)}
          </AnimatePresence>
        </ul>
      )}

      <motion.div key={s.phase + s.round} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-4">
        {s.phase === 'lobby' && <Lobby {...props} />}
        {s.phase === 'briefing' && <Briefing {...props} />}
        {s.phase === 'reveal' && <Reveal {...props} />}
        {s.phase === 'investigation' && <Investigation {...props} />}
        {s.phase === 'discuss' && <Discussion {...props} />}
        {s.phase === 'vote' && <VotePhase {...props} />}
        {s.phase === 'results' && <Results {...props} />}
      </motion.div>

      {s.phase !== 'lobby' && s.phase !== 'results' && (
        <section className="panel">
          <h3 className="flex items-center gap-2"><Users size={18} className="text-gold" />Team ({s.players.filter(p => p.online).length}/{s.players.length} online)</h3>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {s.players.map(p => (
              <li key={p.id} className="flex min-w-0 items-center gap-2 rounded-lg bg-raised p-2 text-sm">
                <Avatar name={p.name} size={30} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1"><b className="truncate">{p.name}</b>{p.id === s.host && <Crown size={12} aria-label="Host" className="shrink-0 text-gold" />}</span>
                  <small className="flex items-center gap-1 text-muted">
                    {!p.online ? <><WifiOff size={12} />Offline</> : p.voted ? 'Voted' : p.continued ? 'Ready' : p.id === s.me ? 'You' : 'In the room'}
                    {p.accusations > 0 && <span className="text-danger">· {p.accusations} accused</span>}
                  </small>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {host && !['lobby', 'results'].includes(s.phase) && (
        <button className="btn btn-ghost" onClick={() => confirm('Skip to the next phase for everyone?') && act('next')}>Host: end this phase now</button>
      )}
    </>
  )
}
