import { io, type Socket } from 'socket.io-client'
import { API_URL } from './config'

// Single shared connection for the whole app. Created lazily so importing this
// module in a unit test does not open a socket.
let socket: Socket | undefined

export function getSocket(): Socket {
  if (!socket) {
    socket = io(API_URL, { transports: ['websocket'] })
  }

  return socket
}

export function disconnectSocket(): void {
  socket?.disconnect()
  socket = undefined
}
