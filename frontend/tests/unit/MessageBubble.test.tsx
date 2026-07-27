import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MessageBubble } from '../../src/components/MessageBubble'
import type { Message } from '../../src/types'

function buildMessage(overrides: Partial<Message> = {}): Message {
  return {
    id: 'm1',
    conversation_id: 'c1',
    sender_id: 'alice',
    sender_name: 'Alice',
    content: 'Hello there',
    created_at: '2026-07-27T09:05:00.000Z',
    ...overrides
  }
}

describe('MessageBubble', () => {
  it('renders the message content', () => {
    render(<MessageBubble message={buildMessage()} isOwn={false} />)

    expect(screen.getByText('Hello there')).toBeInTheDocument()
  })

  it('shows the sender name on a message from someone else', () => {
    render(<MessageBubble message={buildMessage()} isOwn={false} />)

    expect(screen.getByText('Alice')).toBeInTheDocument()
  })

  it('hides the sender name on your own message', () => {
    render(<MessageBubble message={buildMessage({ sender_name: 'You' })} isOwn />)

    expect(screen.queryByText('You')).not.toBeInTheDocument()
  })

  it('aligns your own message to the right and others to the left', () => {
    const { rerender } = render(<MessageBubble message={buildMessage()} isOwn />)

    expect(screen.getByTestId('message-bubble')).toHaveClass('justify-end')

    rerender(<MessageBubble message={buildMessage()} isOwn={false} />)

    expect(screen.getByTestId('message-bubble')).toHaveClass('justify-start')
  })

  it('renders the timestamp as a machine-readable time', () => {
    render(<MessageBubble message={buildMessage()} isOwn={false} />)

    const time = screen.getByText('09:05')

    expect(time).toHaveAttribute('dateTime', '2026-07-27T09:05:00.000Z')
  })
})
