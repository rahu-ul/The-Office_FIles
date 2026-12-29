import { Portrait } from '../art'
import { useState } from 'react'
import { motion } from 'framer-motion'
import { Lock } from 'lucide-react'
import { Avatar, PhaseProps } from '../ui'
import EvidenceBoard, { Suspects } from '../EvidenceBoard'

export default function VotePhase({ s, act, now }: PhaseProps) {
  const [suspect, setSuspect] = useState('')
  const [player, setPlayer] = useState('')
  const ballot = s.you!.ballot
  const locked = Boolean(ballot.player || ballot.suspect)
  const players = s.players.filter(p => p.id !== s.me)
  const online = s.players.filter(p => p.online)
  const voted = online.filter(p => p.voted).length
  const complete = suspect && player
  return (
    <div className="ballot">
      <section className="panel stage" data-spot="vote">
        <h2 className="text-2xl">{s.runoff ? 'Runoff vote' : 'Secret ballot'}</h2>
        {s.runoff && <p className="rounded-lg border border-gold p-2 text-sm">The first ballot was not decisive. Everyone votes again. If this one is not decisive either, the saboteurs win.</p>}
        <p className={`countdown ${s.endsAt - now <= 15000 ? 'urgent' : ''}`} aria-hidden>{Math.max(0, Math.ceil((s.endsAt - now) / 1000))}</p>
        <p className="text-sm text-muted">{voted} of {online.length} have locked their vote.</p>
        <div className="h-2 overflow-hidden rounded-full bg-white/10"><motion.div className="h-full bg-gold" animate={{ width: `${(voted / Math.max(1, online.length)) * 100}%` }} /></div>
        {locked ? (
          <div className="flex flex-col items-center gap-2 py-6 text-center">
            {ballot.suspect && <div className="w-32"><Portrait name={ballot.suspect} /></div>}
            <span className="stamp">Sealed</span>
            <h3 className="text-xl">Vote locked</h3>
            {ballot.suspect && <p>Culprit: <b>{ballot.suspect}</b></p>}
            {ballot.player && <p>Saboteur: <b>{s.players.find(p => p.id === ballot.player)?.name}</b></p>}
          </div>
        ) : (
          <>
                          <fieldset className="flex flex-col gap-2">
                <legend className="label mb-2">Who took the Master File?</legend>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {s.suspects.map(x => <button key={x.name} className="choice suspect" aria-pressed={suspect === x.name} onClick={() => setSuspect(x.name)}><Portrait name={x.name} /><b>{x.name}</b><small className="text-muted">{x.department}</small><small className="text-muted">{x.wing} wing, {x.card} card</small>{suspect === x.name && <span className="picked">Selected</span>}</button>)}
                </div>
              </fieldset>
                          <fieldset className="flex flex-col gap-2">
                <legend className="label mb-2">Which player is a saboteur?</legend>
                <div className="grid gap-2">
                  {players.map(p => <button key={p.id} className="choice" aria-pressed={player === p.id} onClick={() => setPlayer(p.id)}><Avatar name={p.name} size={30} /><span className="min-w-0 break-words">{p.name}</span></button>)}
                </div>
              </fieldset>
            <div className="confirm">
            <dl aria-live="polite"><div><dt>Culprit</dt><dd>{suspect || 'Not chosen'}</dd></div><div><dt>Saboteur</dt><dd>{players.find(p => p.id === player)?.name ?? 'Not chosen'}</dd></div></dl>
            <button className="btn" disabled={!complete} onClick={() => act('vote', { suspect, player })}><Lock size={18} />Lock my vote (final)</button>
            </div>
          </>
        )}
      </section>
      <EvidenceBoard s={s} now={now} />
      <Suspects s={s} />
    </div>
  )
}
