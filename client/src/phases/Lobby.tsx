import { Office } from '../Home'
import { useState } from 'react'
import { motion } from 'framer-motion'
import { Check, Copy, Crown, Hourglass, LogOut, Play, WifiOff } from 'lucide-react'
import { Avatar, PhaseProps } from '../ui'

export default function Lobby({ s, act }: PhaseProps) {
  const [copied, setCopied] = useState('')
  const host = s.host === s.me
  const mine = s.players.find(p => p.id === s.me)!
  const online = s.players.filter(p => p.online).length
  const hostName = s.players.find(p => p.id === s.host)?.name
  const copy = (text: string, what: string) => navigator.clipboard?.writeText(text).then(() => setCopied(what), () => setCopied(''))
  const ready = s.players.filter(p => p.ready && p.online).length
  return (
    <div className="flex flex-col gap-4">
      <header className="marquee"><Office /><h1 className="lobby-title">Briefing room</h1></header>
      <dl className="plaques">
        {[['Case', 'Missing Master File'], ['Pace', s.settings.pace], ['Rounds', s.settings.rounds], ['Players', `${s.players.length}/${s.settings.maxPlayers}`], ['Ready', `${ready} of ${online}`]].map(([k, v]) => <div key={k} className="plaque"><dt>{k}</dt><dd>{v}</dd></div>)}
      </dl>
      <div className="lobby">
        <section className="panel">
          <h3 className="text-xl">Investigators</h3>
          <ul className="badges">
            {s.players.map(p => (
              <motion.li layout key={p.id} className={`badge ${p.ready ? 'is-ready' : ''} ${p.online ? '' : 'away'}`}>
                <Avatar name={p.name} size={56} />
                <b>{p.name}{p.id === s.me && ' (you)'}</b>
                {p.id === s.host && <small className="flex items-center gap-1 text-gold"><Crown size={14} />Host</small>}
                <span className="status">{!p.online ? <><WifiOff size={12} />Offline</> : p.ready ? <><Check size={12} />Ready</> : 'Not ready'}</span>
              </motion.li>
            ))}
            {Array.from({ length: Math.max(0, 4 - s.players.length) }, (_, i) => <li key={i} className="badge vacant"><span className="chair" aria-hidden />Empty chair<small>Send the invite link</small></li>)}
          </ul>
          <progress aria-label="Players ready" max={Math.max(1, online)} value={ready} />
        </section>
      <section className="panel items-center text-center" data-spot="lobby">
        <p className="label">Room code</p>
        <p className="roomcode">{s.code}</p>
        <p className="text-sm text-muted">Share the code or link. Four players are needed.</p>
        <div className="flex w-full flex-col gap-2 sm:flex-row lg:flex-col">
          <button className="btn btn-ghost" onClick={() => copy(s.code, 'code')}><Copy size={18} />{copied === 'code' ? 'Code copied' : 'Copy code'}</button>
          <button className="btn btn-ghost" onClick={() => copy(`${location.origin}/?code=${s.code}`, 'link')}><Copy size={18} />{copied === 'link' ? 'Link copied' : 'Copy invite link'}</button>
        </div>
        <p className="flex items-center justify-center gap-2 text-sm text-muted">
          <Hourglass size={16} className="shrink-0" />
          {online < 4 ? `Waiting for ${4 - online} more player${online === 3 ? '' : 's'}.` : host ? 'You can start whenever the team is ready.' : `Waiting for ${hostName} to start.`}
        </p>
      </section>
      </div>
      <div className="actions" role="group" aria-label={host ? 'Host controls' : 'Your controls'}>
      <button className={mine.ready ? 'btn btn-ghost' : 'btn'} onClick={() => act('ready')}><Check size={18} />{mine.ready ? 'Cancel ready' : 'I’m ready'}</button>
      {host && <button className="btn" disabled={online < 4} onClick={() => act('start')}><Play size={18} />{online < 4 ? 'Start game (needs 4 players)' : 'Start game'}</button>}
      <button className="btn btn-ghost" onClick={() => act('leave')}><LogOut size={18} />Leave room</button>
      </div>
    </div>
  )
}
