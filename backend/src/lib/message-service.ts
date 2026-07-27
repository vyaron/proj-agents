import * as store from '../store/memory-store.js'
import { broadcastNewMessage } from '../socket/broadcast.js'
import { notFoundError, validationError } from './error.js'
import type { Message } from '../types/index.js'

// The single write path. REST POST and socket `send_message` both land here, so
// validation, persistence, and broadcast can never drift apart.

const MAX_CONTENT_LENGTH = 4000

export function requireConversation(conversationId: string): void {
  if (!store.getConversation(conversationId)) {
    throw notFoundError(`No conversation with id ${conversationId}.`)
  }
}

function requireString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw validationError(`${field} is required.`, { field })
  }

  return value
}

export function sendMessage(conversationId: string, payload: unknown): Message {
  if (typeof payload !== 'object' || payload === null) {
    throw validationError('A message body is required.')
  }

  const body = payload as Record<string, unknown>
  const senderId = requireString(body.sender_id, 'sender_id')
  const senderName = requireString(body.sender_name, 'sender_name')
  const content = requireString(body.content, 'content').trim()

  if (content.length > MAX_CONTENT_LENGTH) {
    throw validationError(`content must be ${MAX_CONTENT_LENGTH} characters or fewer.`, {
      field: 'content',
      max: MAX_CONTENT_LENGTH
    })
  }

  requireConversation(conversationId)

  const message = store.createMessage({
    conversation_id: conversationId,
    sender_id: senderId,
    sender_name: senderName,
    content
  })

  broadcastNewMessage(message)

  return message
}
