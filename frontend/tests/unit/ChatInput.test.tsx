import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ChatInput } from '../../src/components/ChatInput'

describe('ChatInput', () => {
  it('calls onSend with the typed text', async () => {
    const onSend = vi.fn()
    const user = userEvent.setup()

    render(<ChatInput onSend={onSend} />)
    await user.type(screen.getByLabelText('Message'), 'hello world')
    await user.click(screen.getByLabelText('Send'))

    expect(onSend).toHaveBeenCalledExactlyOnceWith('hello world')
  })

  it('clears the field after sending', async () => {
    const user = userEvent.setup()

    render(<ChatInput onSend={vi.fn()} />)

    const field = screen.getByLabelText('Message')

    await user.type(field, 'hello{Enter}')

    expect(field).toHaveValue('')
  })

  it('sends on Enter', async () => {
    const onSend = vi.fn()
    const user = userEvent.setup()

    render(<ChatInput onSend={onSend} />)
    await user.type(screen.getByLabelText('Message'), 'via enter{Enter}')

    expect(onSend).toHaveBeenCalledExactlyOnceWith('via enter')
  })

  it('trims surrounding whitespace before sending', async () => {
    const onSend = vi.fn()
    const user = userEvent.setup()

    render(<ChatInput onSend={onSend} />)
    await user.type(screen.getByLabelText('Message'), '  padded  {Enter}')

    expect(onSend).toHaveBeenCalledExactlyOnceWith('padded')
  })

  it('does not send whitespace-only input', async () => {
    const onSend = vi.fn()
    const user = userEvent.setup()

    render(<ChatInput onSend={onSend} />)
    await user.type(screen.getByLabelText('Message'), '   {Enter}')

    expect(onSend).not.toHaveBeenCalled()
  })

  it('disables the send button until there is something to send', async () => {
    const user = userEvent.setup()

    render(<ChatInput onSend={vi.fn()} />)

    expect(screen.getByLabelText('Send')).toBeDisabled()

    await user.type(screen.getByLabelText('Message'), 'hi')

    expect(screen.getByLabelText('Send')).toBeEnabled()
  })

  it('reports typing as the user writes', async () => {
    const onTyping = vi.fn()
    const user = userEvent.setup()

    render(<ChatInput onSend={vi.fn()} onTyping={onTyping} />)
    await user.type(screen.getByLabelText('Message'), 'abc')

    expect(onTyping).toHaveBeenCalledTimes(3)
  })
})
