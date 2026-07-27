import { beforeEach, describe, expect, it } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'
import * as store from '../src/store/memory-store.js'
import { CONVERSATION_ALICE, CONVERSATION_CAROL } from '../src/store/seed.js'

const app = createApp()
const UNKNOWN_CONVERSATION = '99999999-9999-9999-9999-999999999999'

const validBody = {
  sender_id: 'me',
  sender_name: 'You',
  content: 'Hello there'
}

beforeEach(() => {
  store.reset()
})

describe('GET /api/conversations/:id/messages', () => {
  it('returns only that conversation, oldest-first', async () => {
    const response = await request(app).get(`/api/conversations/${CONVERSATION_ALICE}/messages`)

    expect(response.status).toBe(200)
    expect(response.body).toHaveLength(3)
    expect(response.body.every((message: { conversation_id: string }) =>
      message.conversation_id === CONVERSATION_ALICE)).toBe(true)
    expect(response.body[0].content).toBe('Hey! Are we still on for tomorrow?')
    expect(response.body[2].content).toBe('Perfect, see you then 👋')
  })

  it('returns an empty array for a conversation with no messages', async () => {
    const response = await request(app).get(`/api/conversations/${CONVERSATION_CAROL}/messages`)

    expect(response.status).toBe(200)
    expect(response.body).toEqual([])
  })

  it('returns 404 for an unknown conversation', async () => {
    const response = await request(app).get(`/api/conversations/${UNKNOWN_CONVERSATION}/messages`)

    expect(response.status).toBe(404)
    expect(response.body.error.code).toBe('not_found')
  })
})

describe('POST /api/conversations/:id/messages', () => {
  it('persists the message and returns 201 with the created message', async () => {
    const response = await request(app)
      .post(`/api/conversations/${CONVERSATION_ALICE}/messages`)
      .send(validBody)

    expect(response.status).toBe(201)
    expect(response.body).toEqual({
      id: expect.any(String),
      conversation_id: CONVERSATION_ALICE,
      sender_id: 'me',
      sender_name: 'You',
      content: 'Hello there',
      created_at: expect.any(String)
    })

    const history = await request(app).get(`/api/conversations/${CONVERSATION_ALICE}/messages`)

    expect(history.body).toHaveLength(4)
    expect(history.body[3].id).toBe(response.body.id)
  })

  it('trims surrounding whitespace from content', async () => {
    const response = await request(app)
      .post(`/api/conversations/${CONVERSATION_ALICE}/messages`)
      .send({ ...validBody, content: '  padded  ' })

    expect(response.body.content).toBe('padded')
  })

  it('returns 400 when content is missing', async () => {
    const response = await request(app)
      .post(`/api/conversations/${CONVERSATION_ALICE}/messages`)
      .send({ sender_id: 'me', sender_name: 'You' })

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('validation_error')
    expect(response.body.error.details).toEqual({ field: 'content' })
  })

  it('returns 400 when content is only whitespace', async () => {
    const response = await request(app)
      .post(`/api/conversations/${CONVERSATION_ALICE}/messages`)
      .send({ ...validBody, content: '   ' })

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('validation_error')
  })

  it('returns 400 when sender_id is missing', async () => {
    const response = await request(app)
      .post(`/api/conversations/${CONVERSATION_ALICE}/messages`)
      .send({ sender_name: 'You', content: 'Hello' })

    expect(response.status).toBe(400)
    expect(response.body.error.details).toEqual({ field: 'sender_id' })
  })

  it('returns 404 for an unknown conversation', async () => {
    const response = await request(app)
      .post(`/api/conversations/${UNKNOWN_CONVERSATION}/messages`)
      .send(validBody)

    expect(response.status).toBe(404)
    expect(response.body.error.code).toBe('not_found')
  })

  it('does not persist a rejected message', async () => {
    await request(app)
      .post(`/api/conversations/${CONVERSATION_ALICE}/messages`)
      .send({ ...validBody, content: '' })

    const history = await request(app).get(`/api/conversations/${CONVERSATION_ALICE}/messages`)

    expect(history.body).toHaveLength(3)
  })
})
