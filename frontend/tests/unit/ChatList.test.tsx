import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ChatList } from '../../src/components/ChatList'
import type { Conversation, Message } from '../../src/types'

const conversation: Conversation[] = [
  { id: 'c1', name: 'Alice', avatar_url: null, created_at: '2026-07-27T09:00:00.000Z' },
  { id: 'c2', name: 'Bob', avatar_url: null, created_at: '2026-07-27T09:05:00.000Z' }
]

const lastMessage: Message = {
  id: 'm1',
  conversation_id: 'c1',
  sender_id: 'alice',
  sender_name: 'Alice',
  content: 'See you then',
  created_at: '2026-07-27T09:03:00.000Z'
}

describe('ChatList', () => {
  it('renders every conversation', () => {
    render(<ChatList conversation={conversation} onOpen={vi.fn()} />)

    expect(screen.getByText('Alice')).toBeInTheDocument()
    expect(screen.getByText('Bob')).toBeInTheDocument()
  })

  it('opens the conversation that was clicked', async () => {
    const onOpen = vi.fn()
    const user = userEvent.setup()

    render(<ChatList conversation={conversation} onOpen={onOpen} />)
    await user.click(screen.getByRole('button', { name: /Bob/ }))

    expect(onOpen).toHaveBeenCalledExactlyOnceWith('c2')
  })

  it('previews the last message and its time', () => {
    render(
      <ChatList
        conversation={conversation}
        lastMessageByConversation={{ c1: lastMessage }}
        onOpen={vi.fn()}
      />
    )

    expect(screen.getByText('See you then')).toBeInTheDocument()
    expect(screen.getByText('09:03')).toBeInTheDocument()
  })

  it('says so when a conversation has no messages yet', () => {
    render(<ChatList conversation={conversation} onOpen={vi.fn()} />)

    expect(screen.getAllByText('No messages yet')).toHaveLength(2)
  })

  it('shows an empty state when there are no conversations', () => {
    render(<ChatList conversation={[]} onOpen={vi.fn()} />)

    expect(screen.getByText('No conversations yet.')).toBeInTheDocument()
    expect(screen.queryAllByRole('button')).toHaveLength(0)
  })
})
