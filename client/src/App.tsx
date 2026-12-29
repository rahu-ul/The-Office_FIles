import { useCallback, useEffect, useState } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { CircleHelp, Fingerprint, WifiOff } from 'lucide-react'
import type { Reply, View } from '../../shared/types'
import { socket } from './net'
import Home from './Home'
import Game from './Game'
import Tutorial from './Tutorial'

export type Snapshot = View & { offset: number }

const forgetSeat = () => {
  sessionStorage.removeItem('seat')
  try {
    localStorage.removeItem('seat')
  } catch {}
}

function Shell() {
  const [s, set] = useState<Snapshot>()
  const [error, setError] = useState('')
  const [connected, setConnected] = useState(socket.connected)
  const [help, setHelp] = useState(false)
  const go = useNavigate()

  const done = useCallback((r: Reply) => {
    setError(r.error ?? '')
    if (r.token) {
      sessionStorage.setItem('seat', JSON.stringify(r))
      try {
        localStorage.setItem('seat', JSON.stringify(r))
      } catch {}
      go('/room')
    }
  }, [go])

  useEffect(() => {
    const resume = () => {
      setConnected(true)
      const v = sessionStorage.getItem('seat')
      if (v) socket.emit('resume', JSON.parse(v), (r: Reply) => {
        if (!r.error) return
        forgetSeat()
        set(undefined)
        setError(r.error)
      })
    }
    socket
      .on('left', () => { forgetSeat(); set(undefined) })
      .on('state', (v: View) => set({ ...v, offset: v.serverNow - Date.now() }))
      .on('connect', resume)
      .on('disconnect', () => setConnected(false))
    if (socket.connected) resume()
    return () => { socket.off('state').off('connect').off('left').off('disconnect') }
  }, [])

  useEffect(() => {
    if (!error) return
    const t = setTimeout(() => setError(''), 5000)
    return () => clearTimeout(t)
  }, [error])

  return (
    <main>
      <nav className="flex items-center justify-between gap-2">
        <Link to={s ? '/room' : '/'} className="flex min-w-0 items-center gap-2 font-serif font-bold"><Fingerprint className="shrink-0 text-gold" />The Office Files</Link>
        <button className="btn btn-ghost btn-small" onClick={() => setHelp(true)}><CircleHelp size={18} />How to Play</button>
      </nav>
      {help && <Tutorial close={() => setHelp(false)} />}
      {!connected && <p role="status" className="flex items-center gap-2 rounded-lg border border-gold p-3 text-sm"><WifiOff size={18} />Connecting to the server…</p>}
      {error && <p role="alert" className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-md rounded-lg bg-danger p-3 text-center font-semibold shadow-xl">{error}</p>}
      <Routes>
        <Route path="/" element={s ? <Navigate to="/room" /> : <Home done={done} help={() => setHelp(true)} />} />
        <Route path="/room" element={s ? <Game s={s} done={done} /> : sessionStorage.getItem('seat') ? <p role="status" className="state">Reconnecting to your seat…</p> : <Navigate to={`/${location.search}`} />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </main>
  )
}

export default () => <MotionConfig reducedMotion="user"><BrowserRouter><Shell /></BrowserRouter></MotionConfig>
