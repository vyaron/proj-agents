import { createServer, type Server as HttpServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { Server } from 'socket.io'
import { io as createClient, type Socket as ClientSocket } from 'socket.io-client'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { registerChatHandler } from '../src/socket/chat.js'
import { clearBroadcaster, setBroadcaster } from '../src/socket/broadcast.js'
import * as store from '../src/store/memory-store.js'
import { CONVERSATION_ALICE, CONVERSATION_BOB } from '../src/store/seed.js'

let httpServer: HttpServer
let io: Server
let port: number
const openClient: ClientSocket[] = []

// `forceNew` matters: socket.io-client multiplexes same-URL clients onto one
// connection, which would silently collapse sender and receiver into one socket.
function connect(): Promise<ClientSocket> {
  return new Promise(resolve => {
    const client = createClient(`http://localhost:${port}`, {
      transports: ['websocket'],
      forceNew: true
    })

    openClient.push(client)
    client.on('connect', () => resolve(client))
  })
}

// Resolves on the next matching event, or rejects if it never arrives — so a
// missing broadcast fails loudly instead of hanging the suite.
function nextEvent<T>(client: ClientSocket, event: string, timeoutMs = 2000): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timed out waiting for "${event}"`)), timeoutMs)

    client.once(event, (payload: T) => {
      clearTimeout(timer)
      resolve(payload)
    })
  })
}

function join(client: ClientSocket, conversationId: string): Promise<unknown> {
  return client.emitWithAck('join_room', { conversation_id: conversationId })
}

beforeAll(async () => {
  httpServer = createServer(createApp())
  io = new Server(httpServer)
  setBroadcaster(io)
  registerChatHandler(io)

  await new Promise<void>(resolve => httpServer.listen(0, resolve))
  port = (httpServer.address() as AddressInfo).port
})

afterAll(async () => {
  clearBroadcaster()
  await io.close()
  await new Promise<void>(resolve => { httpServer.close(() => resolve()) })
})

beforeEach(() => {
  store.reset()
})

afterEach(() => {
  while (openClient.length > 0) {
    openClient.pop()?.disconnect()
  }
})

describe('join_room', () => {
  it('acks with joined and the conversation id', async () => {
    const client = await connect()

    const ack = await join(client, CONVERSATION_ALICE)

    expect(ack).toEqual({ status: 'joined', conversation_id: CONVERSATION_ALICE })
  })

  it('rejects an unknown conversation without dropping the connection', async () => {
    const client = await connect()

    const ack = await client.emitWithAck('join_room', { conversation_id: 'nope' })

    expect(ack).toMatchObject({ status: 'error', error: { code: 'not_found' } })
    expect(client.connected).toBe(true)
  })

  it('rejects a payload with no conversation_id', async () => {
    const client = await connect()

    const ack = await client.emitWithAck('join_room', {})

    expect(ack).toMatchObject({ status: 'error', error: { code: 'validation_error' } })
  })
})

describe('send_message', () => {
  it('broadcasts new_message to another client in the room', async () => {
    const sender = await connect()
    const receiver = await connect()

    await join(sender, CONVERSATION_ALICE)
    await join(receiver, CONVERSATION_ALICE)

    const delivered = nextEvent<{ content: string; sender_name: string }>(receiver, 'new_message')

    sender.emit('send_message', {
      conversation_id: CONVERSATION_ALICE,
      sender_id: 'me',
      sender_name: 'You',
      content: 'over the wire'
    })

    expect(await delivered).toMatchObject({
      conversation_id: CONVERSATION_ALICE,
      content: 'over the wire',
      sender_name: 'You'
    })
  })

  it('echoes new_message back to the sender so ids match everywhere', async () => {
    const sender = await connect()

    await join(sender, CONVERSATION_ALICE)

    const echoed = nextEvent<{ id: string }>(sender, 'new_message')

    const ack = await sender.emitWithAck('send_message', {
      conversation_id: CONVERSATION_ALICE,
      sender_id: 'me',
      sender_name: 'You',
      content: 'echo me'
    }) as { message: { id: string } }

    expect((await echoed).id).toBe(ack.message.id)
  })

  it('does not reach clients in a different room', async () => {
    const sender = await connect()
    const bystander = await connect()

    await join(sender, CONVERSATION_ALICE)
    await join(bystander, CONVERSATION_BOB)

    const leaked = nextEvent(bystander, 'new_message', 300)

    sender.emit('send_message', {
      conversation_id: CONVERSATION_ALICE,
      sender_id: 'me',
      sender_name: 'You',
      content: 'private'
    })

    await expect(leaked).rejects.toThrow(/timed out/)
  })

  it('persists the message so REST history sees it', async () => {
    const sender = await connect()

    await join(sender, CONVERSATION_ALICE)
    await sender.emitWithAck('send_message', {
      conversation_id: CONVERSATION_ALICE,
      sender_id: 'me',
      sender_name: 'You',
      content: 'persisted'
    })

    expect(store.listMessage(CONVERSATION_ALICE).at(-1)?.content).toBe('persisted')
  })

  it('rejects empty content without persisting or dropping the connection', async () => {
    const sender = await connect()

    await join(sender, CONVERSATION_ALICE)

    const ack = await sender.emitWithAck('send_message', {
      conversation_id: CONVERSATION_ALICE,
      sender_id: 'me',
      sender_name: 'You',
      content: '   '
    })

    expect(ack).toMatchObject({ status: 'error', error: { code: 'validation_error' } })
    expect(store.listMessage(CONVERSATION_ALICE)).toHaveLength(3)
    expect(sender.connected).toBe(true)
  })
})

describe('user_typing', () => {
  it('relays to other room members', async () => {
    const sender = await connect()
    const receiver = await connect()

    await join(sender, CONVERSATION_ALICE)
    await join(receiver, CONVERSATION_ALICE)

    const relayed = nextEvent<{ sender_name: string }>(receiver, 'user_typing')

    sender.emit('user_typing', {
      conversation_id: CONVERSATION_ALICE,
      sender_id: 'me',
      sender_name: 'You'
    })

    expect(await relayed).toMatchObject({ conversation_id: CONVERSATION_ALICE, sender_name: 'You' })
  })

  it('is not echoed back to the sender', async () => {
    const sender = await connect()

    await join(sender, CONVERSATION_ALICE)

    const echoed = nextEvent(sender, 'user_typing', 300)

    await sender.emitWithAck('user_typing', {
      conversation_id: CONVERSATION_ALICE,
      sender_id: 'me',
      sender_name: 'You'
    })

    await expect(echoed).rejects.toThrow(/timed out/)
  })
})
