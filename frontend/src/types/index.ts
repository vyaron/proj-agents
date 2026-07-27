// Mirrors `.orchestration/api-contract.yaml`. Field names stay snake_case so
// server payloads need no translation.

export type Conversation = {
  id: string
  name: string
  avatar_url: string | null
  created_at: string
}

export type Message = {
  id: string
  conversation_id: string
  sender_id: string
  sender_name: string
  content: string
  created_at: string
}

export type NewMessage = {
  sender_id: string
  sender_name: string
  content: string
}

export type TypingEvent = {
  conversation_id: string
  sender_id: string
  sender_name: string
}

export type ApiError = {
  error: {
    code: string
    message: string
    details?: unknown
  }
  requestId: string
}
