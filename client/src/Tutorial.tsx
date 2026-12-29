import { Office } from './Home'
import { EvidenceArt, MissionArt, Portrait } from './art'
import { RoleArt } from './art'
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Check, Eye, FileSearch, Lock, MessageSquare, Puzzle, Trophy, Users, Vote } from 'lucide-react'
import { Avatar, resetTips, roleInfo } from './ui'

const Row = ({ children }: { children: ReactNode }) => <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-raised p-2 text-sm">{children}</div>

const steps = [
  {
    icon: Users, title: 'Join the investigation',
    text: 'A confidential Master File has vanished. One player creates a room and shares its code. Everyone else joins on a phone or computer. You need 4 to 20 players.',
    preview: (
      <>
        <p className="text-center font-serif text-3xl tracking-[0.3em] text-gold">K7P2QX</p>
        {['Asha', 'Ben', 'Chitra'].map((n, i) => <Row key={n}><Avatar name={n} size={28} />{n}<span className="ml-auto text-muted">{i ? 'Ready' : 'Host'}</span></Row>)}
      </>
    ),
  },
  {
    icon: Eye, title: 'Receive your secret role',
    text: 'You get a private role. Nobody else can see it on their screen.',
    preview: (
      <>
        {(['investigator', 'saboteur', 'analyst', 'officer'] as const).map(r => (
          <div key={r} className="rounded-lg border-l-4 bg-raised p-2 text-sm" style={{ borderColor: roleInfo[r].color }}>
            <RoleArt role={r} className="float-right ml-2 h-16 w-14 rounded" /><b>{roleInfo[r].name}</b>{r === 'analyst' && ' (5+ players)'}{r === 'officer' && ' (7+ players)'}
            <span className="block text-muted">{{ investigator: 'Find the culprit and protect the case.', saboteur: 'Secretly mislead the team so the case fails.', analyst: 'Spot contradictions between clues.', officer: 'Protect the team against sabotage.' }[r]}</span>
          </div>
        ))}
      </>
    ),
  },
  {
    icon: Puzzle, title: 'Understand your mission',
    text: 'Your role card shows your personal objective. Investigators also complete three short missions that unlock evidence for everyone.',
    preview: (
      <>
        <Row><Check size={18} className="text-gold" />Access Code Reconstruction<span className="ml-auto text-muted">Logic</span></Row>
        <Row><Lock size={18} className="text-muted" />Memory Recovery<span className="ml-auto text-muted">Memory</span></Row>
        <Row><Lock size={18} className="text-muted" />Timeline Reconstruction<span className="ml-auto text-muted">Order</span></Row>
      </>
    ),
  },
  {
    icon: FileSearch, title: 'Investigate',
    text: 'Tap clues to inspect, save and compare them. Check each suspect’s wing and card colour. Anonymous notes may be planted by saboteurs.',
    preview: (
      <>
        <div className="clue"><span className="text-xs font-bold uppercase text-danger">Security report · 21:04</span><b>A blue card opened the cabinet</b></div>
        <Row>Priya Nair<span className="ml-auto text-muted">East wing · Blue card</span></Row>
      </>
    ),
  },
  {
    icon: MessageSquare, title: 'Discuss',
    text: 'A meeting starts when time runs out, or when two players call one. Explain your suspicion and attach a clue as proof.',
    preview: (
      <>
        <Row><Avatar name="Ben" size={28} /><span>Clue <b className="text-gold">#1</b> and the cabinet card point to the same person.</span></Row>
        <Row><Avatar name="Asha" size={28} /><span><b className="text-danger">Accuses Dev:</b> you pushed a note that fights the records.</span></Row>
      </>
    ),
  },
  {
    icon: Vote, title: 'Vote',
    text: 'Pick who took the file, and which player is a saboteur. Then lock it. Votes are anonymous and final. A tie gets one runoff.',
    preview: (
      <>
        <Row>1. Who took the Master File?<span className="ml-auto text-gold">A suspect</span></Row>
        <Row>2. Which player is a saboteur?<span className="ml-auto text-gold">A player</span></Row>
        <Row><Lock size={16} />Lock my vote</Row>
      </>
    ),
  },
  {
    icon: FileSearch, title: 'Two separate investigations',
    text: 'The story suspect who took the file is fictional. The saboteur is a real person in your room. Solving one does not solve the other.',
    preview: (
      <>
        <Row><FileSearch size={18} className="shrink-0 text-gold" />Which suspect took the file? Use the clues.</Row>
        <Row><Users size={18} className="shrink-0 text-danger" />Which player is a saboteur? Watch your colleagues.</Row>
      </>
    ),
  },
  {
    icon: Trophy, title: 'Win the case',
    text: 'Investigators need both answers right. Anything else, including a tie after the runoff, and the saboteurs win.',
    preview: (
      <>
        <Row><Check size={18} className="text-steel" />Right culprit + saboteur exposed: Investigators</Row>
        <Row><Eye size={18} className="text-danger" />Either one missed: Saboteurs</Row>
      </>
    ),
  },
]

export default function Tutorial({ close }: { close: () => void }) {
  const [i, set] = useState(0)
  const { icon: Icon, title, text, preview } = steps[i]
  const end = i === steps.length - 1
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close()
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [close])
  return (
    <div role="dialog" aria-modal="true" aria-label="How to play" className="fixed inset-0 z-40 overflow-y-auto bg-navy p-4 stage"><p className="stage-title">Tutorial</p>
      <motion.section key={i} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} className="panel mx-auto w-full max-w-md lg:max-w-4xl tour">
        <div className="flex gap-1" aria-label={`Step ${i + 1} of ${steps.length}`}>
          {steps.map((x, n) => <span key={x.title} className={`h-1.5 flex-1 rounded-full ${n <= i ? 'bg-gold' : 'bg-white/15'}`} />)}
        </div>
        <p className="label">Step {i + 1} of {steps.length}</p>
        <h2 className="flex items-center gap-3 text-2xl"><Icon className="shrink-0 text-gold" />{title}</h2>
        <div className="grid gap-4 lg:grid-cols-2"><p className="text-lg">{text}</p><div className="exhibit"><div className="shots">{[
          [<Office />],
          [],
          [<MissionArt id="code" />, <MissionArt id="memory" />, <MissionArt id="timeline" />],
          [<EvidenceArt category="Access log" />, <EvidenceArt category="Security report" />, <EvidenceArt category="Unverified tip" />],
          [<EvidenceArt category="Meeting record" />],
          [<Portrait name="Priya Nair" />, <Portrait name="Dev Kapoor" />],
          [<Portrait name="Marcus Reed" />, <RoleArt role="saboteur" />],
          [<RoleArt role="investigator" />, <RoleArt role="saboteur" />],
        ][i].map((x, n) => <div key={n}>{x}</div>)}</div>{preview}</div></div>
        <div className="flex gap-2">
          <button className="btn btn-ghost" disabled={!i} onClick={() => set(i - 1)}><ArrowLeft size={18} />Previous</button>
          <button className="btn" autoFocus onClick={() => (end ? close() : set(i + 1))}>{end ? 'Start playing' : 'Next'}<ArrowRight size={18} /></button>
        </div>
        {end
          ? <button className="btn btn-ghost" onClick={() => { resetTips(); set(0) }}>Replay tutorial and in-game tips</button>
          : <button className="btn btn-ghost" onClick={close}>Skip tutorial</button>}
      </motion.section>
    </div>
  )
}
