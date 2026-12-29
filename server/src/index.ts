import express from 'express'
import { createServer } from 'http'
import { resolve } from 'path'
import { Server } from 'socket.io'
import { registerSockets } from './SocketHandlers'

const origin = process.env.CLIENT_ORIGIN ?? 'http://localhost:5173'
const app = express()
app.use(express.static('client/dist'))
app.get('/health', (_, res) => void res.json({ ok: true }))
app.get('/room', (_, res) => res.sendFile(resolve('client/dist/index.html')))

const http = createServer(app)
const io = new Server(http, { cors: { origin }, maxHttpBufferSize: 16000 })
registerSockets(io)

http.listen(Number(process.env.PORT ?? 3001))
