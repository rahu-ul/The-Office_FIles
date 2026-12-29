import { Portrait, RoleArt } from '../art'
import { motion } from 'framer-motion'
import { Award, LogOut, RotateCcw, ShieldCheck, VenetianMask } from 'lucide-react'
import { Avatar, PhaseProps, roleInfo } from '../ui'

export default function Results({ s, act }: PhaseProps) {
  const r = s.results!
  const host = s.host === s.me
  const last = s.round >= s.settings.rounds
  const good = r.winner === 'investigator'
  const Icon = good ? ShieldCheck : VenetianMask
  return (
    <div className="verdict">
      <motion.section initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', bounce: 0.35 }} className={`panel banner items-center border-2 py-10 lg:py-16 text-center ${good ? 'border-steel' : 'border-danger'}`} data-spot="results">
        <Icon size={52} className={good ? 'text-steel' : 'text-danger'} />
        <h2 className="text-5xl font-bold lg:text-7xl">{good ? 'Investigators win' : 'Saboteurs win'}</h2>
        <p>{r.reason}</p>
        <div className="unmask"><figure><Portrait name={r.culprit} /><figcaption>{r.culprit}<small>Took the file</small></figcaption></figure>{r.players.filter(p => p.role === 'saboteur').map(p => <figure key={p.id} className="foe"><RoleArt role="saboteur" /><figcaption>{p.name}<small>Saboteur</small></figcaption></figure>)}</div>
        
      </motion.section>

      <div className="grid items-start gap-4 lg:grid-cols-2">
      <motion.article initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }} className="dossier">
        <span className="stamp">Case closed</span>
        <h3 className="mt-3 text-2xl font-bold">{r.culprit}</h3>
        <p>{r.solution}</p>
        {r.planted.length > 0 && <><p className="mt-3 text-xs font-bold uppercase tracking-widest text-danger">Notes planted by saboteurs</p>{r.planted.map(x => <p key={x} className="text-sm">{x}</p>)}</>}
      </motion.article>

      <section className="panel">
        <h3 className="text-xl">Awards</h3>
        <ul className="awards">
          {r.awards.map((a, i) => (
            <motion.li key={a.title} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1 + i * 0.2 }} className="flex gap-3 rounded-lg bg-raised p-3">
              <Award className="shrink-0 text-gold" />
              <span className="min-w-0"><b className="block text-gold">{a.title}</b><span className="break-words">{a.names.join(', ')}</span><small className="block text-muted">{a.why}</small></span>
            </motion.li>
          ))}
        </ul>
      </section>
      </div>

      <section className="panel">
        <h3 className="text-xl">Who was who</h3>
        <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {r.players.map((p, i) => (
            <motion.li key={p.id} initial={{ opacity: 0, rotateX: 90 }} animate={{ opacity: 1, rotateX: 0 }} transition={{ delay: 0.5 + Math.min(i, 10) * 0.12 }} className="medal flex items-center gap-3 rounded-lg border-t-4 bg-raised p-3" style={{ borderColor: roleInfo[p.role].color }}>
              <b className="rank font-serif text-xl text-muted">{i + 1}</b>
              <Avatar name={p.name} size={34} />
              <span className="min-w-0 flex-1"><b className="block truncate">{p.name}</b><small style={{ color: roleInfo[p.role].color }}>{roleInfo[p.role].name}</small><small className="text-muted"> · {p.role === 'saboteur' ? 'cover missions' : 'missions'} {p.missions}/3</small></span>
              <span className="text-right text-sm"><b className="block">+{p.points}</b><small className="text-muted">{p.total} total</small></span>
            </motion.li>
          ))}
        </ol>
      </section>

      <section className="panel">
        <h3 className="text-xl">Case statistics</h3>
        <dl className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
          {[['Missions completed', `${r.missionsDone}/${r.missionsPossible}`], ['Records found', `${r.evidenceFound}/${r.evidenceTotal}`], ['Vote accuracy', `${r.accuracy}%`], ['Room history', `${s.record.investigator} – ${s.record.saboteur}`]].map(([k, v]) => (
            <div key={k} className="rounded-lg bg-raised p-2"><dd className="font-serif text-2xl text-gold">{v}</dd><dt className="text-xs text-muted">{k}</dt></div>
          ))}
        </dl>
        <p className="text-xs text-muted">Room history shows investigator wins, then saboteur wins, since this room opened.</p>
      </section>

      {host
        ? <>
          {!last && <button className="btn" onClick={() => act('next')}>Next round</button>}
          <button className={last ? 'btn' : 'btn btn-ghost'} onClick={() => act('again')}><RotateCcw size={18} />Rematch in this room</button>
        </>
        : <p className="text-center text-muted">Waiting for the host to {last ? 'start a rematch' : 'start the next round'}.</p>}
      <button className="btn btn-ghost" onClick={() => act('leave')}><LogOut size={18} />Leave room</button>
    </div>
  )
}
