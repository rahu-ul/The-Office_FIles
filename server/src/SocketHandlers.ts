import type { Server, Socket } from 'socket.io'
import { GameError, Player, Room, ensure } from './GameState'
import { act, setOnline, tick } from './GameEngine'
import { addPlayer, createRoom, findRoom, rooms } from './RoomManager'
import { view } from './ViewBuilder'

const EMPTY_ROOM_MS = 600000

export function limiter(max: number, windowMs: number) {
  const hits = new Map<string, number[]>()
  setInterval(() => {
    const now = Date.now()
    for (const [key, list] of hits) if (list.every(t => now - t >= windowMs)) hits.delete(key)
  }, windowMs).unref()
  return (key: string) => {
    const now = Date.now()
    const list = [...(hits.get(key) ?? []).filter(t => now - t < windowMs), now]
    hits.set(key, list)
    ensure(list.length <= max, 'Too many attempts. Wait a moment and try again')
  }
}

export function registerSockets(io: Server) {
  const actions = limiter(15, 1000)
  const entries = limiter(20, 10000)
  const addresses = limiter(Number(process.env.JOIN_LIMIT ?? 120), 60000)

  const push = async (room: Room) => {
    for (const socket of await io.in(room.id).fetchSockets()) {
      const player = room.players.find(p => p.id === socket.data.id)
      if (player) socket.emit('state', view(room, player))
    }
  }

  const dropIfEmpty = (room: Room) => {
    if (room.players.some(p => p.online) || rooms.get(room.code) !== room) return
    rooms.delete(room.code)
  }

  const release = async (socket: Socket) => {
    const room = rooms.get(socket.data.code)
    const id = socket.data.id
    if (!room || !id) return
    if ((await io.in(room.id).fetchSockets()).some(s => s.id !== socket.id && s.data.id === id)) return
    const player = room.players.find(p => p.id === id)
    if (!player) return
    setOnline(room, player, false, Date.now())
    await push(room)
    setTimeout(() => dropIfEmpty(room), EMPTY_ROOM_MS).unref()
  }

  const seat = (socket: Socket, room: Room, player: Player) => {
    socket.data.code = room.code
    socket.data.id = player.id
    socket.join(room.id)
    for (const other of io.sockets.sockets.values()) {
      if (other === socket || other.data.id !== player.id) continue
      other.data.code = other.data.id = undefined
      other.leave(room.id)
      other.emit('left')
    }
    setOnline(room, player, true, Date.now())
  }

  io.on('connection', socket => {
    const address = String(socket.handshake.headers['x-forwarded-for'] ?? socket.handshake.address).split(',').at(-1)!.trim()

    const on = (event: string, handler: (data: Record<string, unknown>) => { room: Room; token?: string }) =>
      socket.on(event, (data: unknown, ack: unknown) => {
        const reply = typeof ack === 'function' ? ack : () => {}
        try {
          const { room, token } = handler(data && typeof data === 'object' ? (data as Record<string, unknown>) : {})
          reply({ code: room.code, token })
          push(room).catch(e => console.error(e))
        } catch (e) {
          if (!(e instanceof GameError)) console.error(e)
          reply({ error: e instanceof GameError ? e.message : 'Something went wrong' })
        }
      })

    const enterGuard = () => {
      entries(socket.id)
      addresses(address)
      ensure(!socket.data.id, 'You are already in a room')
    }

    on('create', data => {
      enterGuard()
      const { room, player } = createRoom(data.name, data.settings as never)
      seat(socket, room, player)
      return { room, token: player.token }
    })

    on('join', data => {
      enterGuard()
      const room = findRoom(data.code)
      const player = addPlayer(room, data.name)
      seat(socket, room, player)
      return { room, token: player.token }
    })

    on('resume', data => {
      entries(socket.id)
      const room = findRoom(data.code)
      const player = room.players.find(p => p.token === data.token)
      ensure(player, 'Your seat has expired')
      ensure(!socket.data.id || socket.data.id === player.id, 'You are already in a room')
      seat(socket, room, player)
      return { room, token: player.token }
    })

    on('act', data => {
      actions(socket.id)
      const room = findRoom(socket.data.code)
      const player = room.players.find(p => p.id === socket.data.id)
      ensure(player, 'You are not in this room')
      act(room, player, { type: data.type as never, value: data.value })
      if (data.type === 'leave') {
        socket.leave(room.id)
        socket.data.code = socket.data.id = undefined
        socket.emit('left')
      }
      return { room }
    })

    socket.on('disconnect', () => release(socket).catch(e => console.error(e)))
  })

  setInterval(() => {
    const now = Date.now()
    for (const room of rooms.values()) if (tick(room, now)) push(room).catch(e => console.error(e))
  }, 250)
}
