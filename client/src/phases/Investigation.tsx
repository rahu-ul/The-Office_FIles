import { EvidenceArt } from '../art'
import { useState } from 'react'
import { FileSearch, Megaphone, Puzzle, Sparkles } from 'lucide-react'
import { PhaseProps, seconds } from '../ui'
import EvidenceBoard, { Suspects } from '../EvidenceBoard'
import Missions from '../Missions'
import Abilities from '../Abilities'

export default function Investigation(props: PhaseProps) {
  const { s, act, now } = props
  const [tab, setTab] = useState('clues')
  const wait = seconds(s.meeting.opensAt, now)
  const tabs = [['clues', 'Clues', FileSearch], ['missions', 'Missions', Puzzle], ...(s.you!.abilities.length ? [['ability', 'Ability', Sparkles] as const] : [])] as const
  const pane = (id: string) => (tab === id ? 'flex' : 'hidden lg:flex')
  return (
    <>
      <div role="tablist" className="tabs">
        {tabs.map(([id, label, Icon]) => <button key={id} role="tab" aria-selected={tab === id} className={`btn btn-small flex-1 ${tab === id ? '' : 'btn-ghost'}`} onClick={() => setTab(id)}><Icon size={16} />{label}</button>)}
      </div>
      <header className="command">
        <h2 className="font-serif text-2xl">Investigation room</h2>
        <ul>{s.slots.map(x => <li key={x.category} className={x.found ? 'found' : ''}><EvidenceArt category={x.category} /><span>{x.category}</span><small>{x.found ? 'Recovered' : 'Sealed'}</small></li>)}</ul>
      </header>
      <div className="desk">
        <div className={`${pane('clues')} desk-board min-w-0 flex-col`}><EvidenceBoard s={s} now={now} /></div>
        <aside className={`${pane('clues')} desk-rail min-w-0 flex-col gap-3`}>
          <nav aria-label="Sections" className="hidden flex-col gap-2 lg:flex">
            {tabs.map(([id, label, Icon]) => <a key={id} className="btn btn-ghost btn-small w-full" href={`#${id}`}><Icon size={16} />{label}</a>)}
          </nav>
          <div className="panel"><label className="text-sm">Records {s.slots.filter(x => x.found).length}/{s.slots.length}<progress max={s.slots.length} value={s.slots.filter(x => x.found).length} /></label><label className="text-sm">Your missions {s.missions.filter(m => m.done).length}/3<progress max={3} value={s.missions.filter(m => m.done).length} /></label></div>
          <Suspects s={s} />
        </aside>
        <div className="desk-side flex min-w-0 flex-col gap-4">
          <div id="ability" className={`${pane('ability')} flex-col`}><Abilities {...props} /></div>
          <div id="missions" className={`${pane('missions')} flex-col`}><Missions {...props} /></div>
        </div>
      </div>
      <button className="btn btn-danger" disabled={wait > 0 || s.meeting.called} onClick={() => act('meeting')}>
        <Megaphone size={18} />
        {wait > 0 ? `Emergency meeting opens in ${wait}s` : s.meeting.called ? `Meeting called: ${s.meeting.callers}/${s.meeting.needed} players` : `Call emergency meeting (${s.meeting.callers}/${s.meeting.needed})`}
      </button>
    </>
  )
}
