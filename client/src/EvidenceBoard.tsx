import { EvidenceArt, Portrait } from './art'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Bookmark, BookmarkCheck, GitCompare, Link2, Lock, Quote, X } from 'lucide-react'
import type { Evidence, View } from '../../shared/types'
import { seconds } from './ui'

function useNotes(key: string) {
  const [notes, set] = useState<{ saved: string[]; links: string[] }>(() => {
    try {
      return JSON.parse(sessionStorage.getItem(key) ?? '') ?? { saved: [], links: [] }
    } catch {
      return { saved: [], links: [] }
    }
  })
  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(notes))
    } catch {}
  }, [key, notes])
  return [notes, set] as const
}

function Strings({ pairs }: { pairs: [string, string, boolean][] }) {
  const svg = useRef<SVGSVGElement>(null)
  const [lines, set] = useState<number[][]>([])
  const signature = JSON.stringify(pairs)
  useLayoutEffect(() => {
    const box = svg.current!.parentElement!
    const draw = () => set(pairs.flatMap(([a, b, mine]) => {
      const [x, y] = [a, b].map(k => box.querySelector<HTMLElement>(`[data-clue="${k}"]`))
      return x && y ? [[x.offsetLeft + x.offsetWidth / 2, x.offsetTop + 10, y.offsetLeft + y.offsetWidth / 2, y.offsetTop + 10, Number(mine)]] : []
    }))
    const watch = new ResizeObserver(draw)
    watch.observe(box)
    return () => watch.disconnect()
  }, [signature])
  return (
    <svg ref={svg} aria-hidden className="pointer-events-none absolute inset-0 z-[1] size-full">
      {lines.map(([x1, y1, x2, y2, mine], i) => <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={mine ? '#b94a48' : '#d6b46a'} strokeWidth="2" strokeOpacity=".75" strokeDasharray={mine ? undefined : '6 5'} />)}
    </svg>
  )
}

export function Suspects({ s }: { s: View }) {
  return (
    <section className="panel">
      <h3>Suspect profiles</h3>
      <ul className="grid grid-cols-2 gap-2">
        {s.suspects.map(x => (
          <li key={x.name} className="min-w-0 rounded-lg bg-raised p-2 text-sm">
            <Portrait name={x.name} /><b className="block">{x.name}</b>
            <span className="text-muted">{x.department}<br />{x.wing} wing · {x.card} card</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function EvidenceBoard({ s, now, cite, cited = [] }: { s: View; now: number; cite?: (key: string) => void; cited?: string[] }) {
  const [open, setOpen] = useState<string>()
  const [compare, setCompare] = useState<string[]>([])
  const [onlySaved, setOnlySaved] = useState(false)
  const [notes, setNotes] = useNotes(`notes-${s.code}-${s.round}-${s.me}`)
  const find = (key?: string) => s.evidence.find(e => e.key === key)
  const current = find(open)
  const pair = compare.map(find).filter(Boolean) as Evidence[]
  const flip = (list: string[], value: string) => (list.includes(value) ? list.filter(x => x !== value) : [...list, value])
  const linkId = (a: string, b: string) => [a, b].sort().join('|')
  const links = notes.links.map(x => x.split('|').map(find)).filter(x => x[0] && x[1]) as Evidence[][]
  const shown = onlySaved ? s.evidence.filter(e => notes.saved.includes(e.key)) : s.evidence
  const locked = s.slots.filter(x => !x.found)

  if (s.blurredUntil > now)
    return <section className="panel items-center py-10 text-center"><Lock className="text-danger" /><h3>Evidence board blacked out</h3><p className="text-muted">Sabotage. Power returns in {seconds(s.blurredUntil, now)}s.</p></section>

  return (
    <section className="board flex min-w-0 flex-col gap-3" data-spot="investigation">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xl">Evidence board · {s.slots.length - locked.length}/{s.slots.length} records</h3>
        <button className="btn btn-ghost btn-small" aria-pressed={onlySaved} onClick={() => setOnlySaved(!onlySaved)}><Bookmark size={16} />{onlySaved ? 'Show all' : `Saved (${notes.saved.length})`}</button>
      </div>

      {current && (
        <motion.article key={current.key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="dossier flex flex-col gap-2">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-widest text-danger">#{current.number} · {current.category} · {current.time}</p>
            <button aria-label="Close clue" className="grid size-11 shrink-0 cursor-pointer place-items-center" onClick={() => setOpen(undefined)}><X size={20} /></button>
          </div>
          <EvidenceArt category={current.category} />
          <h4 className="font-serif text-xl font-bold">{current.title}</h4>
          <p>{current.text}</p>
          <p className="text-sm">{current.detail}</p>
          <p className="text-sm italic">Why it matters: {current.connection}</p>
          {current.related.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              Related:
              {current.related.map(k => find(k)).filter(Boolean).map(e => <button key={e!.key} className="min-h-11 cursor-pointer rounded border border-navy/40 px-3" onClick={() => setOpen(e!.key)}>#{e!.number} {e!.category}</button>)}
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button className="btn btn-paper btn-small w-full" onClick={() => setNotes({ ...notes, saved: flip(notes.saved, current.key) })}>{notes.saved.includes(current.key) ? <><BookmarkCheck size={16} />Saved</> : <><Bookmark size={16} />Save</>}</button>
            <button className="btn btn-paper btn-small w-full" onClick={() => { setCompare(flip(compare, current.key).slice(-2)); setOpen(undefined) }}><GitCompare size={16} />{compare.includes(current.key) ? 'Stop comparing' : 'Compare'}</button>
            {cite && <button className="btn btn-paper btn-small w-full" onClick={() => cite(current.key)}><Quote size={16} />{cited.includes(current.key) ? 'Remove from message' : 'Attach to message'}</button>}
          </div>
        </motion.article>
      )}

      {compare.length > 0 && (
        <div className="panel">
          <p className="label">Compare side by side</p>
          {pair.length < 2 && <p className="text-sm text-muted">Now open a second clue and press Compare.</p>}
          <div className="grid gap-2 sm:grid-cols-2">
            {pair.map(e => <div key={e.key} className="rounded bg-paper p-3 text-sm text-navy"><b>#{e.number} {e.category}</b><p>{e.text}</p><p className="mt-1">{e.detail}</p></div>)}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            {pair.length === 2 && <button className="btn btn-ghost" onClick={() => setNotes({ ...notes, links: flip(notes.links, linkId(pair[0].key, pair[1].key)) })}><Link2 size={16} />{notes.links.includes(linkId(pair[0].key, pair[1].key)) ? 'Remove my link' : 'Connect these clues'}</button>}
            <button className="btn btn-ghost" onClick={() => setCompare([])}>Close comparison</button>
          </div>
        </div>
      )}

      {links.length > 0 && <p className="text-sm"><span className="label">Your links </span>{links.map(([a, b]) => `#${a.number} ↔ #${b.number}`).join('  ·  ')}</p>}

      <div className="relative flex flex-col gap-8">
        <Strings pairs={[...links.map(([a, b]): [string, string, boolean] => [a.key, b.key, true]), ...s.evidence.flatMap(e => e.related.filter(k => e.key < k || !find(k)?.related.includes(e.key)).map((k): [string, string, boolean] => [e.key, k, false]))]} />
        {[false, true].map(tip => <div key={String(tip)} className={tip ? 'tier tier-tip' : 'tier'}>
        <h4>{tip ? 'Unverified notes, may be planted' : 'Official records'}</h4>
        {shown.filter(e => (e.category === 'Unverified tip') === tip).map(e => (
          <motion.button key={e.key} data-clue={e.key} initial={{ opacity: 0, y: -14 }} animate={{ opacity: 1, y: 0 }} aria-pressed={open === e.key} onClick={() => setOpen(open === e.key ? undefined : e.key)} className={`clue ${e.category === 'Unverified tip' ? 'clue-tip' : ''} ${open === e.key ? 'ring-4 ring-gold' : current?.related.includes(e.key) ? 'ring-4 ring-danger' : ''}`}>
            <span className="flex items-center justify-between gap-1 text-[11px] font-bold uppercase text-danger"><span>#{e.number} {e.category}</span>{notes.saved.includes(e.key) && <BookmarkCheck size={14} />}</span>
            <EvidenceArt category={e.category} />
            <b className="text-sm leading-snug">{e.title}</b>
            <span className="text-xs">{e.time}</span>
            <span className="mark">{e.category === 'Unverified tip' ? 'Unverified note' : 'On record'}</span>
          </motion.button>
        ))}
        {!shown.some(e => (e.category === 'Unverified tip') === tip) && <p className="blank">{tip ? 'No anonymous notes pinned.' : 'Nothing recovered yet. Complete missions to unlock records.'}</p>}
        </div>)}
        <div className="tier">
        {!onlySaved && locked.map(x => (
          <div key={x.category} className="flex min-w-0 flex-col gap-1 rounded-sm border border-dashed border-white/25 p-3 text-sm">
            <span className="flex items-center gap-1 font-semibold"><Lock size={14} />{x.category}</span>
            <span className="text-xs text-muted">{x.condition}</span>
          </div>
        ))}
        </div>
      </div>
    </section>
  )
}
