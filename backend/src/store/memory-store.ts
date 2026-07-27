import { randomUUID } from 'node:crypto'
import type { Conversation, CreateMessageInput, Message, Profile } from '../types/index.js'
import { seedConversation, seedMessage, seedProfile } from './seed.js'

// The only module that touches data structures directly. Routes and socket
// handlers go through this narrow interface, so swapping in a real database
// later is a change to this file alone.
//
// State is process-local: a single backend instance, no persistence. Restarting
// returns everything to seed.

let conversationById = new Map<string, Conversation>()
let profileByConversationId = new Map<string, Profile>()
let messageList: Message[] = []

function load(): void {
  conversationById = new Map(seedConversation().map(conversation => [conversation.id, conversation]))
  profileByConversationId = new Map(seedProfile().map(profile => [profile.conversation_id, profile]))
  // Insertion order is chronological order — `createMessage` only ever appends,
  // so reads stay oldest-first without sorting on a timestamp that can tie.
  messageList = seedMessage()
}

load()

export function reset(): void {
  load()
}

export function listConversation(): Conversation[] {
  return [...conversationById.values()]
}

export function getConversation(id: string): Conversation | undefined {
  return conversationById.get(id)
}

export function getProfile(conversationId: string): Profile | undefined {
  return profileByConversationId.get(conversationId)
}

export function listMessage(conversationId: string): Message[] {
  return messageList.filter(message => message.conversation_id === conversationId)
}

export function createMessage(input: CreateMessageInput): Message {
  const message: Message = {
    id: randomUUID(),
    conversation_id: input.conversation_id,
    sender_id: input.sender_id,
    sender_name: input.sender_name,
    content: input.content,
    created_at: new Date().toISOString()
  }

  messageList.push(message)

  return message
}
