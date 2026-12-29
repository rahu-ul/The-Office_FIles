import {io} from 'socket.io-client'
export const server:string=import.meta.env.VITE_SERVER_URL||(import.meta.env.DEV?`http://${location.hostname}:3001`:location.origin)
export const socket=io(server)
