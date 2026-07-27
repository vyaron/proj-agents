import { beforeEach, describe, expect, it } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'
import * as store from '../src/store/memory-store.js'
import { CONVERSATION_ALICE } from '../src/store/seed.js'

const app = createApp()

beforeEach(() => {
  store.reset()
})

describe('GET /api/health', () => {
  it('reports ok so tooling can wait for the backend', async () => {
    const response = await request(app).get('/api/health')

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ status: 'ok' })
  })
})

describe('GET /api/conversations', () => {
  it('returns every seeded conversation', async () => {
    const response = await request(app).get('/api/conversations')

    expect(response.status).toBe(200)
    expect(Array.isArray(response.body)).toBe(true)
    expect(response.body).toHaveLength(3)
  })

  it('returns conversations in the contract shape', async () => {
    const response = await request(app).get('/api/conversations')

    const alice = response.body.find((conversation: { id: string }) => conversation.id === CONVERSATION_ALICE)

    expect(alice).toEqual({
      id: CONVERSATION_ALICE,
      name: 'Alice',
      avatar_url: expect.any(String),
      created_at: expect.any(String)
    })
  })
})

describe('unknown routes', () => {
  it('returns 404 in the standard error shape', async () => {
    const response = await request(app).get('/api/nope')

    expect(response.status).toBe(404)
    expect(response.body.error.code).toBe('not_found')
    expect(response.body.requestId).toEqual(expect.any(String))
  })
})
