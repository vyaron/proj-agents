import type { Server } from 'socket.io'
import type { Message, TypingEvent } from '../types/index.js'

// Holds the Socket.io server so the REST route can broadcast without importing
// the HTTP bootstrap (which would start a listener during tests). When no server
// is attached — Supertest mounting the Express app alone — broadcasting is a
// no-op rather than an error.

let io: Server | undefined

export function setBroadcaster(server: Server): void {
  io = server
}

export function clearBroadcaster(): void {
  io = undefined
}

// Goes to the whole room including the sender, so every client applies the
// server-assigned id and created_at instead of a locally guessed one.
export function broadcastNewMessage(message: Message): void {
  io?.to(message.conversation_id).emit('new_message', message)
}

export function relayTyping(event: TypingEvent, exceptSocketId: string): void {
  io?.to(event.conversation_id).except(exceptSocketId).emit('user_typing', event)
}
