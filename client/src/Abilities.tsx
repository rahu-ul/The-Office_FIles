import { useState } from 'react'
import { FileWarning, GitCompare, ShieldCheck, Zap } from 'lucide-react'
import { PhaseProps } from './ui'

export default function Abilities({ s, act }: PhaseProps) {
  const [frame, setFrame] = useState('')
  const [victim, setVictim] = useState('')
  const [a, setA] = useState('')
  const [b, setB] = useState('')
  const you = s.you!
  if (!you.abilities.length) return null
  const used = (id: string) => you.abilities.find(x => x.id === id)?.used
  const armed = you.abilities.find(x => x.id === 'firewall')?.armed
  return (
    <section className="panel border-gold/40">
      <p className="label">Your special ability · private</p>
      {you.role === 'saboteur' && (
        <>
          <div className="flex flex-col gap-2">
            <b className="flex items-center gap-2"><FileWarning size={18} />Plant misleading note {used('plant') && '· used'}</b>
            <p className="text-sm text-muted">Appears on everyone’s board with no author. Once per round, two per team.</p>
            <select aria-label="Note to plant" className="field" disabled={used('plant')} value={frame} onChange={e => setFrame(e.target.value)}>
              <option value="">Choose the lie</option>
              {s.suspects.filter(x => x.name !== you.culprit).map(x => <option key={x.name} value={x.name}>“I saw {x.name} at the cabinet”</option>)}
              <option value="alibi">Give {you.culprit} a false alibi</option>
            </select>
            <button className="btn btn-danger" disabled={used('plant') || !frame} onClick={() => act('plant', frame)}>Plant note</button>
          </div>
          <div className="flex flex-col gap-2 border-t border-white/10 pt-3">
            <b className="flex items-center gap-2"><Zap size={18} />Sabotage {used('sabotage') && '· used'}</b>
            <p className="text-sm text-muted">Choose one, once per round.</p>
            <button className="btn btn-danger" disabled={used('sabotage')} onClick={() => act('sabotage', { kind: 'blackout' })}>Black out the board (20s)</button>
            <select aria-label="Colleague to jam" className="field" disabled={used('sabotage')} value={victim} onChange={e => setVictim(e.target.value)}>
              <option value="">Or jam a colleague (15s)</option>
              {s.players.filter(p => p.id !== s.me && !you.allies.includes(p.name)).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <button className="btn btn-ghost" disabled={used('sabotage') || !victim} onClick={() => act('sabotage', { kind: 'jam', target: victim })}>Jam workstation</button>
          </div>
        </>
      )}
      {you.role === 'analyst' && (
        <div className="flex flex-col gap-2">
          <b className="flex items-center gap-2"><GitCompare size={18} />Cross-check two clues {used('compare') && '· used'}</b>
          <p className="text-sm text-muted">Once per round. The answer appears only on your screen.</p>
          {[[a, setA, 'First clue'] as const, [b, setB, 'Second clue'] as const].map(([value, set, label]) => (
            <select key={label} aria-label={label} className="field" disabled={used('compare')} value={value} onChange={e => set(e.target.value)}>
              <option value="">{label}</option>
              {s.evidence.map(e => <option key={e.key} value={e.key}>#{e.number} {e.category}</option>)}
            </select>
          ))}
          <button className="btn" disabled={used('compare') || !a || !b || a === b} onClick={() => act('compare', [a, b])}>Cross-check</button>
          {s.evidence.length < 2 && <p className="text-sm text-muted">Available once two clues are on the board.</p>}
        </div>
      )}
      {you.role === 'officer' && (
        <div className="flex flex-col gap-2">
          <b className="flex items-center gap-2"><ShieldCheck size={18} />Firewall {armed ? '· armed' : used('firewall') && '· used'}</b>
          <p className="text-sm text-muted">Once per round. Blocks the next sabotage, or lifts one that is active now.</p>
          <button className="btn" disabled={used('firewall')} onClick={() => act('firewall')}>Activate firewall</button>
        </div>
      )}
    </section>
  )
}
