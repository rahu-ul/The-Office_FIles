import { EvidenceArt } from '../art'
import { Portrait } from '../art'
import { motion } from 'framer-motion'
import { ArrowRight, Check } from 'lucide-react'
import { PhaseProps, clock } from '../ui'

export default function Briefing({ s, act }: PhaseProps) {
  const waiting = s.players.find(p => p.id === s.me)?.continued
  const total = { quick: 7, standard: 11, long: 13 }[s.settings.pace]
  const investigate = { quick: 210, standard: 300, long: 390 }[s.settings.pace]
  const lines = [
    ['What happened', 'At 21:04 last night, someone opened the Master File cabinet. Access records were changed to hide it.'],
    ['What is missing', 'The only signed copy of the confidential "Aster" project file.'],
    ['Why it matters', 'The internal review cannot go ahead without it, and the project could be cancelled.'],
    ['Your task', 'Find which of four staff members took it, and expose the saboteurs hiding among your own team.'],
    ['Time available', `${clock(investigate)} to investigate. About ${total} minutes for the whole case.`],
  ]
  return (
    <div className="trio">
      <nav className="rail" aria-label="Case file"><b className="font-serif text-xl">Case file</b><a href="#summary">Incident summary</a><a href="#suspects">Suspects</a></nav>
      <div className="flex min-w-0 flex-col gap-4">
      <article id="summary" className="dossier">
        <div className="filehead"><span>File OF-001, room {s.code}</span><span className="stamp">Classified</span></div>
        <h2 className="mt-3 text-3xl font-bold">Case 01: The Missing Master File</h2>
        <dl className="mt-3 flex flex-col gap-3">
          {lines.map(([k, v], i) => (
            <motion.div key={k} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 + i * 0.35 }}>
              <dt className="text-xs font-bold uppercase tracking-widest text-danger">{k}</dt>
              <dd>{v}</dd>
            </motion.div>
          ))}
        </dl>
        <figure className="exhibit-a"><EvidenceArt category="Access log" /><figcaption>Exhibit A: the access reader beside the cabinet</figcaption></figure>
      </article>
      <section id="suspects" className="panel">
        <h3>The four staff under suspicion</h3>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {s.suspects.map(x => <li key={x.name} className="mug"><Portrait name={x.name} /><b className="block">{x.name}</b><span className="text-muted">{x.department}<br />{x.wing} wing<br />{x.card} card</span></li>)}
        </ul>
        <p className="text-sm text-muted">These four are characters in the story, not players.</p>
      </section>
      </div>
      <aside className="rail !flex"><b className="font-serif text-xl">Objectives</b><p>Name who took the file.</p><p>Expose a saboteur.</p><p className="text-muted">Evidence unlocks as the team completes missions: {s.slots.filter(x => x.found).length} of {s.slots.length} records open.</p>
      <button className="btn" disabled={waiting} onClick={() => act('continue')}>{waiting ? <><Check size={18} />Waiting for the others</> : <>Get my secret role<ArrowRight size={18} /></>}</button>
      </aside>
    </div>
  )
}
