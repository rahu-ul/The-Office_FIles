import { Portrait } from '../art'
import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Check, Send as SendIcon, Siren, X } from 'lucide-react'
import { Avatar, PhaseProps } from '../ui'
import EvidenceBoard, { Suspects } from '../EvidenceBoard'

export default function Discussion({ s, act, now }: PhaseProps) {
  const [text, setText] = useState('')
  const [refs, setRefs] = useState<string[]>([])
  const [target, setTarget] = useState('')
  const [reason, setReason] = useState('')
  const log = useRef<HTMLDivElement>(null)
  const ready = s.players.find(p => p.id === s.me)?.continued
  const online = s.players.filter(p => p.online)
  const clue = (key: string) => s.evidence.find(e => e.key === key)
  const toggle = (key: string) => setRefs(refs.includes(key) ? refs.filter(x => x !== key) : [...refs, key].slice(-3))
  useEffect(() => { log.current?.scrollTo(0, log.current.scrollHeight) }, [s.chat.length])

  const attached = refs.length > 0 && (
    <div className="flex flex-wrap gap-2">
      {refs.map(k => <button key={k} className="flex min-h-11 cursor-pointer items-center gap-1 rounded-full border border-gold px-3 text-sm" onClick={() => toggle(k)}>Clue #{clue(k)?.number}<X size={14} aria-label="Remove" /></button>)}
    </div>
  )

  return (
    <div className="talk">
      <ul className="roll" aria-label="Players">{s.players.map(p => <li key={p.id}><Avatar name={p.name} size={36} /><span>{p.name}</span>{p.accusations > 0 && <small className="text-danger">{p.accusations} accused</small>}</li>)}</ul>
      <div className="flex min-w-0 flex-col gap-4">
      <section className="panel" data-spot="discuss">
        <h2 className="text-2xl">Emergency meeting</h2>
        <p className="text-sm text-muted">Who took the file, and who is steering the team wrong? Give a reason.</p>
        <ul className="lineup" aria-label="Suspects under review">{s.suspects.map(x => <li key={x.name}><Portrait name={x.name} /><span>{x.name}</span></li>)}</ul>
        <div ref={log} role="log" className="flex max-h-80 min-h-24 lg:h-[28rem] lg:max-h-none flex-col gap-2 overflow-y-auto">
          {!s.chat.length && <p className="m-auto text-center text-sm text-muted">No messages yet. Start with what the records prove.</p>}
          {s.chat.map(c => (
            <motion.div key={c.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={`bubble ${c.name === s.players.find(p => p.id === s.me)?.name ? 'mine' : ''} ${c.accused ? 'border border-danger bg-danger/15' : 'bg-raised'}`}>
              <Avatar name={c.name} size={30} />
              <div className="min-w-0 flex-1 break-words">
                <b className="who">{c.name}</b>
                {c.accused && <b className="charge">accuses {c.accused}</b>}
                <p>{c.text}</p>
                {c.refs.length > 0 && <div className="flex flex-wrap gap-1">{c.refs.map(k => clue(k) && <span key={k} title={clue(k)!.text} className="rounded bg-paper px-2 text-xs font-semibold text-navy">#{clue(k)!.number} {clue(k)!.category}</span>)}</div>}
              </div>
            </motion.div>
          ))}
        </div>
        {attached}
        <form className="flex gap-2" onSubmit={e => { e.preventDefault(); if (!text.trim()) return; act('chat', { text, refs }); setText(''); setRefs([]) }}>
          <input aria-label="Message" className="field" placeholder="Share what you found" maxLength={200} value={text} onChange={e => setText(e.target.value)} />
          <button aria-label="Send message" className="btn btn-small" disabled={!text.trim()}><SendIcon size={18} /></button>
        </form>
        <p className="text-xs text-muted">To attach proof, open a clue below and press “Attach to message”.</p>
      </section>

      <details className="panel">
        <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-semibold"><Siren size={18} className="text-danger" />{s.you?.accused ? `You accused ${s.you.accused}` : 'Make a formal accusation (one per round)'}</summary>
        {!s.you?.accused && (
          <form className="mt-2 flex flex-col gap-2" onSubmit={e => { e.preventDefault(); act('accuse', { target, reason, refs }); setRefs([]) }}>
            <select aria-label="Player to accuse" className="field" value={target} onChange={e => setTarget(e.target.value)}>
              <option value="">Which player?</option>
              {s.players.filter(p => p.id !== s.me).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <input aria-label="Reason for accusation" className="field" placeholder="Why? (required)" maxLength={200} value={reason} onChange={e => setReason(e.target.value)} />
            <button className="btn btn-danger" disabled={!target || reason.trim().length < 8}>Accuse</button>
          </form>
        )}
      </details>

      <button className="btn" disabled={ready} onClick={() => act('continue')}><Check size={18} />{ready ? 'Waiting for others' : 'Ready to vote'} ({online.filter(p => p.continued).length}/{online.length})</button>

      </div>
      <div className="flex min-w-0 flex-col gap-4">
      <EvidenceBoard s={s} now={now} cite={toggle} cited={refs} />
      <Suspects s={s} />
      </div>
    </div>
  )
}
