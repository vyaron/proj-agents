import type { Conversation, Message, Profile } from '../types/index.js'

// Fixed demo data. Loaded at boot and restored by `reset()`, so every test run
// and every backend restart starts from the same known state.

export const CONVERSATION_ALICE = '11111111-1111-1111-1111-111111111111'
export const CONVERSATION_BOB = '22222222-2222-2222-2222-222222222222'
export const CONVERSATION_CAROL = '33333333-3333-3333-3333-333333333333'

export const DEMO_USER_ID = 'me'
export const DEMO_USER_NAME = 'You'

export function seedConversation(): Conversation[] {
  return [
    {
      id: CONVERSATION_ALICE,
      name: 'Alice',
      avatar_url: 'https://i.pravatar.cc/150?u=alice',
      created_at: '2026-07-27T09:00:00.000Z'
    },
    {
      id: CONVERSATION_BOB,
      name: 'Bob',
      avatar_url: 'https://i.pravatar.cc/150?u=bob',
      created_at: '2026-07-27T09:05:00.000Z'
    },
    {
      id: CONVERSATION_CAROL,
      name: 'Carol',
      avatar_url: 'https://i.pravatar.cc/150?u=carol',
      created_at: '2026-07-27T09:10:00.000Z'
    }
  ]
}

// Only the fields a conversation does not already carry. `name` and `avatar_url`
// are copied from the conversation itself in `seedProfile`, so the two can never
// drift. Phone numbers use the reserved `555 01xx` range — never a real number.
type ProfileDetail = Pick<Profile, 'conversation_id' | 'about' | 'phone' | 'last_seen'>

const PROFILE_DETAIL: ProfileDetail[] = [
  {
    conversation_id: CONVERSATION_ALICE,
    about: 'Designing things, mostly on time.',
    phone: '+1 555 0101',
    last_seen: '2026-07-27T09:03:00.000Z'
  },
  {
    conversation_id: CONVERSATION_BOB,
    about: 'Ship it on Friday. Regret it on Monday.',
    phone: '+1 555 0102',
    last_seen: '2026-07-27T09:06:00.000Z'
  },
  {
    conversation_id: CONVERSATION_CAROL,
    about: 'Available',
    phone: '+1 555 0103',
    last_seen: '2026-07-27T09:10:00.000Z'
  }
]

export function seedProfile(): Profile[] {
  const conversationById = new Map(seedConversation().map(conversation => [conversation.id, conversation]))

  return PROFILE_DETAIL.map(detail => {
    const conversation = conversationById.get(detail.conversation_id)

    if (!conversation) {
      throw new Error(`Seed profile ${detail.conversation_id} has no matching conversation.`)
    }

    return { ...detail, name: conversation.name, avatar_url: conversation.avatar_url }
  })
}

export function seedMessage(): Message[] {
  return [
    {
      id: 'aaaaaaaa-0000-0000-0000-000000000001',
      conversation_id: CONVERSATION_ALICE,
      sender_id: 'alice',
      sender_name: 'Alice',
      content: 'Hey! Are we still on for tomorrow?',
      created_at: '2026-07-27T09:01:00.000Z'
    },
    {
      id: 'aaaaaaaa-0000-0000-0000-000000000002',
      conversation_id: CONVERSATION_ALICE,
      sender_id: DEMO_USER_ID,
      sender_name: DEMO_USER_NAME,
      content: 'Yes — 10am works for me.',
      created_at: '2026-07-27T09:02:00.000Z'
    },
    {
      id: 'aaaaaaaa-0000-0000-0000-000000000003',
      conversation_id: CONVERSATION_ALICE,
      sender_id: 'alice',
      sender_name: 'Alice',
      content: 'Perfect, see you then 👋',
      created_at: '2026-07-27T09:03:00.000Z'
    },
    {
      id: 'bbbbbbbb-0000-0000-0000-000000000001',
      conversation_id: CONVERSATION_BOB,
      sender_id: 'bob',
      sender_name: 'Bob',
      content: 'Did you get a chance to look at the deploy?',
      created_at: '2026-07-27T09:06:00.000Z'
    },
    {
      id: 'bbbbbbbb-0000-0000-0000-000000000002',
      conversation_id: CONVERSATION_BOB,
      sender_id: DEMO_USER_ID,
      sender_name: DEMO_USER_NAME,
      content: 'Looking now.',
      created_at: '2026-07-27T09:07:00.000Z'
    }
  ]
}
