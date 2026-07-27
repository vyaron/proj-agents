import { Router } from 'express'
import * as store from '../store/memory-store.js'
import { requireConversation, sendMessage } from '../lib/message-service.js'

// Mounted at /api/conversations/:id/messages — `mergeParams` keeps `:id` visible.
export const messageRouter = Router({ mergeParams: true })

type ConversationParams = { id: string }

messageRouter.get('/', (req, res) => {
  const { id } = req.params as ConversationParams

  requireConversation(id)

  res.json(store.listMessage(id))
})

messageRouter.post('/', (req, res) => {
  const { id } = req.params as ConversationParams

  res.status(201).json(sendMessage(id, req.body))
})
