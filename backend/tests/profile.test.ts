import { beforeEach, describe, expect, it } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'
import * as store from '../src/store/memory-store.js'
import { CONVERSATION_ALICE, CONVERSATION_BOB } from '../src/store/seed.js'

const app = createApp()

beforeEach(() => {
  store.reset()
})

describe('GET /api/conversations/:id/profile', () => {
  it('returns the contact profile in the contract shape', async () => {
    const response = await request(app).get(`/api/conversations/${CONVERSATION_ALICE}/profile`)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      conversation_id: CONVERSATION_ALICE,
      name: 'Alice',
      avatar_url: expect.any(String),
      about: expect.any(String),
      phone: expect.any(String),
      last_seen: expect.any(String)
    })
  })

  it('mirrors the conversation name and avatar so the two cannot drift', async () => {
    const conversations = await request(app).get('/api/conversations')
    const bob = conversations.body.find((item: { id: string }) => item.id === CONVERSATION_BOB)

    const response = await request(app).get(`/api/conversations/${CONVERSATION_BOB}/profile`)

    expect(response.body.name).toBe(bob.name)
    expect(response.body.avatar_url).toBe(bob.avatar_url)
  })

  it('does not collide with the message route mounted under the same prefix', async () => {
    const messages = await request(app).get(`/api/conversations/${CONVERSATION_ALICE}/messages`)

    expect(messages.status).toBe(200)
    expect(Array.isArray(messages.body)).toBe(true)
  })

  it('returns 404 in the standard error shape for an unknown conversation', async () => {
    const response = await request(app).get('/api/conversations/does-not-exist/profile')

    expect(response.status).toBe(404)
    expect(response.body.error.code).toBe('not_found')
    expect(response.body.error.message).toEqual(expect.any(String))
    expect(response.body.requestId).toEqual(expect.any(String))
  })
})
