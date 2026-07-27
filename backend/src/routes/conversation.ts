import { Router } from 'express'
import * as store from '../store/memory-store.js'

export const conversationRouter = Router()

conversationRouter.get('/', (_req, res) => {
  res.json(store.listConversation())
})
