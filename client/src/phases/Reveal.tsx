import { RoleArt } from '../art'
import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Check, Fingerprint, Lock, Search, ShieldCheck, VenetianMask } from 'lucide-react'
import { PhaseProps, roleInfo } from '../ui'

const icons = { investigator: Search, saboteur: VenetianMask, analyst: Fingerprint, officer: ShieldCheck }

export default function Reveal({ s, act }: PhaseProps) {
  const [open, setOpen] = useState(false)
  const you = s.you!
  const role = roleInfo[you.role]
  const Icon = icons[you.role]
  const waiting = s.players.find(p => p.id === s.me)?.continued
  if (!open)
    return (
      <section className="stage panel items-center py-16 text-center" data-spot="reveal">
        <div className="seal"><Lock size={36} /></div>
        <h2 className="text-2xl">Your role is sealed</h2>
        <p className="text-muted">Make sure nobody else can see your screen.</p>
        <button className="btn" onClick={() => setOpen(true)}>Reveal my role</button>
      </section>
    )
  const rows = [['Your role', role.about], ['Secret objective', role.objective], ['Special ability', role.ability], ['How you win', role.win], ['Practical tip', role.tip]]
  return (
    <div className="reveal" style={{ '--role': role.color } as React.CSSProperties}>
      <figure className="portrait"><RoleArt role={you.role} /><Icon size={56} /></figure>
      <motion.section initial={{ rotateY: 90, opacity: 0 }} animate={{ rotateY: 0, opacity: 1 }} transition={{ duration: 0.8 }} className="dossier flex flex-col gap-3" style={{ borderColor: role.color }} data-spot="reveal">
        <Icon size={44} style={{ color: role.color }} className="mx-auto" />
        <h2 className="text-center text-4xl font-bold" style={{ color: role.color }}>{role.name}</h2>
        <dl className="flex flex-col gap-3">
          {rows.map(([k, v]) => <div key={k}><dt className="font-bold text-danger">{k}</dt><dd>{v}</dd></div>)}
        </dl>
        {(you.culprit || you.hint || you.allies.length > 0) && (
          <div className="rounded-lg border border-dashed p-3" style={{ borderColor: role.color }}>
            <p className="font-bold">For your eyes only</p>
            {you.culprit && <p>The culprit you are protecting is <b>{you.culprit}</b>.</p>}
            {you.allies.length > 0 && <p>Your partners: <b>{you.allies.join(', ')}</b></p>}
            {you.hint && <p>{you.hint}</p>}
          </div>
        )}
      </motion.section>
      <button className="btn" disabled={waiting} onClick={() => act('continue')}>{waiting ? <><Check size={18} />Waiting for the others</> : 'I understand my role'}</button>
    </div>
  )
}
