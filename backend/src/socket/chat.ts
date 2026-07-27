import type { Server, Socket } from 'socket.io'
import { AppError } from '../lib/error.js'
import { requireConversation, sendMessage } from '../lib/message-service.js'
import { relayTyping } from './broadcast.js'
import type { TypingEvent } from '../types/index.js'

// Room name == conversation id, per `.orchestration/api-contract.yaml`.

type Ack = (response: unknown) => void

function failureAck(error: unknown): { status: 'error'; error: { code: string; message: string } } {
  if (error instanceof AppError) {
    return { status: 'error', error: { code: error.code, message: error.message } }
  }

  console.error(JSON.stringify({
    level: 'error',
    operation: 'socket',
    message: error instanceof Error ? error.message : String(error)
  }))

  return { status: 'error', error: { code: 'internal_error', message: 'Something failed.' } }
}

// A bad payload must never kill the connection, so handlers reply with an error
// ack instead of throwing out of the listener. The handler always runs even when
// the client sent no ack callback — acking is optional, doing the work is not.
function guard(ack: unknown, run: () => unknown): void {
  const respond = typeof ack === 'function' ? (ack as Ack) : undefined

  try {
    const result = run()

    respond?.(result)
  } catch (error) {
    respond?.(failureAck(error))
  }
}

function readConversationId(payload: unknown): string {
  const id = (payload as { conversation_id?: unknown })?.conversation_id

  if (typeof id !== 'string' || id.trim() === '') {
    throw new AppError(400, 'validation_error', 'conversation_id is required.')
  }

  return id
}

export function registerChatHandler(io: Server): void {
  io.on('connection', (socket: Socket) => {
    socket.on('join_room', (payload: unknown, ack?: unknown) => {
      guard(ack, () => {
        const conversationId = readConversationId(payload)

        requireConversation(conversationId)
        socket.join(conversationId)

        return { status: 'joined', conversation_id: conversationId }
      })
    })

    socket.on('send_message', (payload: unknown, ack?: unknown) => {
      guard(ack, () => {
        const conversationId = readConversationId(payload)

        // Broadcast happens inside sendMessage — the same write path as REST.
        return { status: 'sent', message: sendMessage(conversationId, payload) }
      })
    })

    socket.on('user_typing', (payload: unknown, ack?: unknown) => {
      guard(ack, () => {
        const conversationId = readConversationId(payload)
        const typed = payload as Partial<TypingEvent>

        relayTyping({
          conversation_id: conversationId,
          sender_id: String(typed.sender_id ?? ''),
          sender_name: String(typed.sender_name ?? '')
        }, socket.id)

        return { status: 'relayed' }
      })
    })
  })
}
