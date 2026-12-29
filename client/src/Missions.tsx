import { MissionArt } from './art'
import { useState } from 'react'
import { Check, Clock, Coffee, Folder, KeyRound, Phone, Puzzle, RotateCcw, Stamp } from 'lucide-react'
import type { MissionView } from '../../shared/types'
import { PhaseProps, seconds } from './ui'

const symbolIcons: Record<string, typeof Clock> = { folder: Folder, key: KeyRound, clock: Clock, phone: Phone, coffee: Coffee, stamp: Stamp }

type Props = PhaseProps & { m: MissionView; locked: number }

function Code({ act, locked }: Props) {
  const [value, set] = useState('')
  return (
    <form className="flex flex-col gap-2" onSubmit={e => { e.preventDefault(); act('answer', { mission: 'code', input: value }); set('') }}>
      <input aria-label="4-digit access code" className="field text-center font-serif text-3xl tracking-[0.5em]" inputMode="numeric" maxLength={4} placeholder="0000" value={value} onChange={e => set(e.target.value.replace(/\D/g, ''))} />
      <div className="keypad">{['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map(n => <button type="button" key={n} disabled={locked > 0} onClick={() => set((value + n).slice(0, 4))}>{n}</button>)}<button type="button" aria-label="Delete digit" onClick={() => set(value.slice(0, -1))}>⌫</button></div>
      <button className="btn" disabled={locked > 0 || value.length !== 4}>Unlock</button>
    </form>
  )
}

function Memory({ m, act, now, locked }: Props) {
  const [picked, set] = useState<string[]>([])
  const label = (id: string) => m.options!.find(o => o.id === id)!.label
  if (m.sequence && m.revealUntil! > now)
    return (
      <div className="flex flex-col gap-2">
        <p className="text-center text-gold">Memorise: {seconds(m.revealUntil!, now)}s</p>
        <ol className="grid grid-cols-5 gap-1">
          {m.sequence.map((id, i) => {
            const Icon = symbolIcons[id]
            return <li key={i} className="flex min-w-0 flex-col items-center rounded bg-paper py-2 text-navy"><Icon size={22} /><span className="text-[10px]">{label(id)}</span></li>
          })}
        </ol>
      </div>
    )
  if (!m.ready) return <button className="btn" disabled={locked > 0} onClick={() => { set([]); act('recall') }}>Reveal the torn note</button>
  return (
    <div className="flex flex-col gap-2">
      <p className="text-center text-sm">Tap the fragments in the order you saw them.</p>
      <ol className="slots">{Array.from({ length: m.length! }, (_, i) => <li key={i} className={picked[i] ? 'filled' : ''}>{picked[i] ? label(picked[i]) : i + 1}</li>)}</ol>
      <div className="grid grid-cols-3 gap-2">
        {m.options!.map(o => {
          const Icon = symbolIcons[o.id]
          return <button key={o.id} className="scrap" disabled={picked.length >= m.length!} onClick={() => set([...picked, o.id])}><Icon size={22} /><span className="text-xs">{o.label}</span></button>
        })}
      </div>
      <div className="flex gap-2">
        <button className="btn btn-ghost" onClick={() => set([])}><RotateCcw size={16} />Clear</button>
        <button className="btn" disabled={locked > 0 || picked.length !== m.length} onClick={() => { act('answer', { mission: 'memory', input: picked }); set([]) }}>Recover</button>
      </div>
    </div>
  )
}

function Timeline({ m, act, locked }: Props) {
  const [picked, set] = useState<string[]>([])
  return (
    <div className="thread">
      <p className="text-sm" style={{ order: -1 }}>{picked.length} of {m.options!.length} events placed. Tap the earliest first.</p>
      {m.options!.map(o => {
        const at = picked.indexOf(o.id)
        return (
          <button key={o.id} className="event" style={{ order: at >= 0 ? at : 20 }} aria-pressed={at >= 0} onClick={() => set(at >= 0 ? picked.filter(x => x !== o.id) : [...picked, o.id])}>
            <span className="grid size-7 shrink-0 place-items-center rounded-full border border-gold text-sm">{at >= 0 ? at + 1 : ''}</span>
            <span className="min-w-0 text-sm">{o.label}</span>
          </button>
        )
      })}
      <div className="flex gap-2" style={{ order: 30 }}>
        <button className="btn btn-ghost" onClick={() => set([])}><RotateCcw size={16} />Reset</button>
        <button className="btn" disabled={locked > 0 || picked.length !== m.options!.length} onClick={() => { act('answer', { mission: 'timeline', input: picked }); set([]) }}>Submit order</button>
      </div>
    </div>
  )
}

const games = { code: Code, memory: Memory, timeline: Timeline }

export default function Missions(props: PhaseProps) {
  const { s, now } = props
  const [open, set] = useState<string>()
  const locked = seconds(s.you!.lockedUntil, now)
  const finished = s.missions.filter(m => m.done).length
  return (
    <section className="panel">
      <h3 className="flex items-center gap-2 text-xl"><Puzzle size={20} className="text-gold" />Missions · {finished}/3 done</h3>
      {s.you!.role === 'saboteur' && <p className="text-sm text-muted">Your completions count like everyone else’s. Doing them is good cover, but it also unlocks evidence.</p>}
      {locked > 0 && <p role="status" className="rounded-lg bg-danger/20 p-2 text-center">Workstation locked for {locked}s</p>}
      {s.missions.map(m => {
        const Game = games[m.id]
        const active = open === m.id && !m.done
        return (
          <article key={m.id} className={`mission m-${m.id}`}>
            <button className="flex min-h-14 w-full cursor-pointer items-center gap-3 p-3 text-left" aria-expanded={active} disabled={m.done} onClick={() => set(active ? undefined : m.id)}>
              <span className={`grid size-8 shrink-0 place-items-center rounded-full ${m.done ? 'bg-gold text-navy' : 'border border-white/30'}`}>{m.done && <Check size={18} />}</span>
              <span className="min-w-0 flex-1"><b className="block">{m.title}</b><small className="text-muted">Team {m.teamDone}/{m.teamGoal} needed · {m.done ? 'Completed' : active ? 'Tap to close' : 'Tap to start'}</small></span>
            </button>
            {active && (
              <div className="flex flex-col gap-3 border-t border-white/10 p-3">
                <MissionArt id={m.id} />
                <p className="text-sm"><b>How to solve: </b>{m.brief}</p>
                <p className="text-sm text-muted">{m.story}</p>
                {m.rules && <ul className="list-disc pl-5 text-sm">{m.rules.map(r => <li key={r}>{r}</li>)}</ul>}
                <Game {...props} m={m} locked={locked} />
              </div>
            )}
          </article>
        )
      })}
    </section>
  )
}
