import { API_URL } from './config'
import type { ApiError, Conversation, Message, Profile } from '../types'

// REST is used for history loads only; live updates arrive over the socket.

async function get<T>(path: string): Promise<T> {
  const response = await fetch(`${API_URL}${path}`)

  if (!response.ok) {
    const body = await response.json().catch(() => undefined) as ApiError | undefined

    throw new Error(body?.error?.message ?? `Request failed (${response.status}).`)
  }

  return response.json() as Promise<T>
}

export function fetchConversation(): Promise<Conversation[]> {
  return get<Conversation[]>('/api/conversations')
}

export function fetchMessage(conversationId: string): Promise<Message[]> {
  return get<Message[]>(`/api/conversations/${conversationId}/messages`)
}

export function fetchProfile(conversationId: string): Promise<Profile> {
  return get<Profile>(`/api/conversations/${conversationId}/profile`)
}
