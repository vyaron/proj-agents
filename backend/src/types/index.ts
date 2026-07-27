// Shapes mirror `.orchestration/api-contract.yaml` exactly. Field names use the
// contract's snake_case so payloads pass through without translation.

export type Conversation = {
  id: string
  name: string
  avatar_url: string | null
  created_at: string
}

// A contact's public details, keyed by the conversation it belongs to — a contact
// is not a stored entity at this stage (`.doc/glossary.md`).
export type Profile = {
  conversation_id: string
  name: string
  avatar_url: string | null
  about: string
  phone: string
  last_seen: string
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

export type CreateMessageInput = NewMessage & {
  conversation_id: string
}

export type TypingEvent = {
  conversation_id: string
  sender_id: string
  sender_name: string
}
