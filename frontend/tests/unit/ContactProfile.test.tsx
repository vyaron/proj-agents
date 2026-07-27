import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ContactProfile } from '../../src/components/ContactProfile'
import { fetchProfile } from '../../src/lib/api'
import type { Conversation, Profile } from '../../src/types'

vi.mock('../../src/lib/api', () => ({ fetchProfile: vi.fn() }))

const fetchProfileMock = vi.mocked(fetchProfile)

const conversation: Conversation = {
  id: 'c1',
  name: 'Alice',
  avatar_url: null,
  created_at: '2026-07-27T09:00:00.000Z'
}

const profile: Profile = {
  conversation_id: 'c1',
  name: 'Alice',
  avatar_url: null,
  about: 'Designing things, mostly on time.',
  phone: '+1 555 0101',
  last_seen: '2026-07-27T09:03:00.000Z'
}

beforeEach(() => {
  fetchProfileMock.mockReset()
})

describe('ContactProfile', () => {
  it('renders the contact details from the loaded profile', async () => {
    fetchProfileMock.mockResolvedValue(profile)

    render(<ContactProfile conversation={conversation} onBack={vi.fn()} />)

    expect(await screen.findByText('Designing things, mostly on time.')).toBeInTheDocument()
    expect(screen.getByText('+1 555 0101')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Alice', level: 2 })).toBeInTheDocument()
    expect(fetchProfileMock).toHaveBeenCalledExactlyOnceWith('c1')
  })

  it('shows when the conversation started', async () => {
    fetchProfileMock.mockResolvedValue(profile)

    render(<ContactProfile conversation={conversation} onBack={vi.fn()} />)

    expect(await screen.findByText('Chatting since')).toBeInTheDocument()
    expect(screen.getByText('27 July 2026')).toBeInTheDocument()
  })

  it('goes back when Back is clicked', async () => {
    fetchProfileMock.mockResolvedValue(profile)
    const onBack = vi.fn()
    const user = userEvent.setup()

    render(<ContactProfile conversation={conversation} onBack={onBack} />)
    await user.click(screen.getByRole('button', { name: 'Back' }))

    expect(onBack).toHaveBeenCalledOnce()
  })

  it('still names the contact when the profile fails to load', async () => {
    fetchProfileMock.mockRejectedValue(new Error('Request failed (500).'))

    render(<ContactProfile conversation={conversation} onBack={vi.fn()} />)

    expect(await screen.findAllByText('Not available')).toHaveLength(2)
    expect(screen.getByRole('heading', { name: 'Alice', level: 2 })).toBeInTheDocument()
  })
})
