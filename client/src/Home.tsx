import { useState } from 'react'
import { BookOpen, FileSearch, LogIn, Plus, RotateCcw, Users, Vote } from 'lucide-react'
import type { Pace, Reply } from '../../shared/types'
import { socket } from './net'

export function Office() {
  return (
    <svg viewBox="0 0 600 480" role="img" aria-label="Colleagues around a meeting table at night, one of them marked in red" preserveAspectRatio="xMidYMid slice" className="size-full">
      <defs>
        <radialGradient id="lamp"><stop stopColor="#d6b46a" stopOpacity=".55" /><stop offset="1" stopColor="#d6b46a" stopOpacity="0" /></radialGradient>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#26385f" /><stop offset="1" stopColor="#0b1020" /></linearGradient>
        <path id="person" d="M0-62a19 21 0 1 1-.1 0M-36 40q0-58 36-58t36 58z" />
        <path id="chair" d="M-34 0h68l-7 62h-54zM-4 62h8v38h-8zM-30 100h60v7h-60z" />
      </defs>
      <rect width="600" height="480" fill="#0b1020" />
      {[30, 215, 400].map(x => <g key={x}><rect x={x} y="40" width="170" height="210" fill="url(#sky)" />{Array.from({ length: 24 }, (_, n) => <rect key={n} x={x + 12 + (n % 6) * 26} y={150 + Math.floor(n / 6) * 24 - ((n * 7 + x) % 30)} width="7" height="9" fill="#d6b46a" opacity={(n * 5 + x) % 4 ? 0.12 : 0.7} />)}<path d={`M${x + 85} 40v210M${x} 130h170`} stroke="#080c18" strokeWidth="6" /></g>)}
      <ellipse cx="300" cy="250" rx="250" ry="200" fill="url(#lamp)" />
      <path d="M300 0v80" stroke="#7897c7" /><path d="M262 108q38-54 76 0z" fill="#d6b46a" />
      <g fill="#070a14">{[[170, 285], [300, 262], [430, 285]].map(([x, y]) => <use key={x} href="#person" x={x} y={y} />)}</g>
      <ellipse cx="300" cy="340" rx="215" ry="62" fill="#151d2e" stroke="#d6b46a" strokeWidth="2" />
      <path d="M250 320l58-8 8 32-58 8z" fill="#f4f1e9" /><path d="M330 330l46 6-5 28-46-6z" fill="#d6b46a" />
      <use href="#person" x="78" y="350" fill="#b94a48" />
      <g fill="#05070f"><use href="#person" x="522" y="350" />{[190, 410].map(x => <g key={x}><use href="#person" x={x} y="388" /><use href="#chair" x={x} y="372" /></g>)}</g>
    </svg>
  )
}

const facts = [
  [Users, '4 to 20 players, one secret role each'],
  [FileSearch, 'Solve missions to unlock evidence'],
  [Vote, 'Discuss, then vote. About 10 minutes'],
] as const

export default function Home({ done, help }: { done: (r: Reply) => void; help: () => void }) {
  const invited = new URLSearchParams(location.search).get('code') ?? ''
  const [name, setName] = useState('')
  const [code, setCode] = useState(invited.toUpperCase().slice(0, 6))
  const [cfg, setCfg] = useState<{ rounds: number; maxPlayers: number; pace: Pace }>({ rounds: 1, maxPlayers: 20, pace: 'standard' })
  const [saved] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('seat') ?? 'null') as Reply | null
    } catch {
      return null
    }
  })
  return (
    <>
      <header className="scene hero cinema">
        <div className="hero-copy">
          <h1 className="title">The Office Files</h1>
          <p className="tagline">A file vanished overnight. Someone at your table is lying.</p>
          <p className="max-w-md text-muted">Case 01, The Missing Master File. Gather evidence, question colleagues and vote before the cover-up holds.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <a className="btn" href="#host">Host a room</a>
            <a className="btn btn-ghost" href="#join">Join a room</a>
          </div>
          <button className="btn btn-ghost" onClick={help}><BookOpen size={18} />How to Play</button>
        </div>
        <div className="hero-art"><Office /></div>
      </header>
      <ul className="facts">
        {facts.map(([Icon, text]) => <li key={text}><Icon size={22} className="shrink-0 text-gold" />{text}</li>)}
      </ul>
      {saved?.code && saved.token && (
        <button className="btn btn-ghost" onClick={() => socket.emit('resume', saved, (r: Reply) => { if (r.error) localStorage.removeItem('seat'); done(r) })}>
          <RotateCcw size={18} />Rejoin room {saved.code}
        </button>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <form id="join" className="panel self-start" onSubmit={e => { e.preventDefault(); socket.emit('join', { name, code }, done) }}>
          <h2 className="text-xl">Join a room</h2>
          <label className="text-sm text-muted">Your name<input className="field" maxLength={16} value={name} onChange={e => setName(e.target.value)} autoComplete="nickname" /></label>
          <label className="text-sm text-muted">Room code<input className="field uppercase tracking-[0.3em]" maxLength={6} value={code} onChange={e => setCode(e.target.value.toUpperCase())} /></label>
          <button className="btn" disabled={!name.trim() || code.length !== 6}><LogIn size={18} />Join Room</button>
        </form>
        <form id="host" className="panel" onSubmit={e => { e.preventDefault(); socket.emit('create', { name, settings: cfg }, done) }}>
          <h2 className="text-xl">Host a new room</h2>
          <label className="text-sm text-muted">Your name<input className="field" maxLength={16} value={name} onChange={e => setName(e.target.value)} autoComplete="nickname" /></label>
          <fieldset>
            <legend className="text-sm text-muted">Case file</legend>
            <label className="choice"><input type="radio" name="case" defaultChecked />The Missing Master File</label>
          </fieldset>
          <label className="text-sm text-muted">Pace
            <select className="field" value={cfg.pace} onChange={e => setCfg({ ...cfg, pace: e.target.value as Pace })}>
              <option value="quick">Quick, about 7 minutes</option>
              <option value="standard">Standard, about 11 minutes</option>
              <option value="long">Long, about 13 minutes</option>
            </select>
          </label>
          <div className="grid grid-cols-2 gap-2">
            {([['rounds', 'Rounds', 1, 5], ['maxPlayers', 'Max players', 4, 20]] as const).map(([k, l, a, b]) => (
              <label key={k} className="text-sm text-muted">{l}<input className="field" type="number" min={a} max={b} value={cfg[k]} onChange={e => setCfg({ ...cfg, [k]: +e.target.value })} /></label>
            ))}
          </div>
          <button className="btn" disabled={!name.trim()}><Plus size={18} />Create Room</button>
        </form>
      </div>
    </>
  )
}
