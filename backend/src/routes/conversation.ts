import { Router } from 'express'
import * as store from '../store/memory-store.js'
import { notFoundError } from '../lib/error.js'

export const conversationRouter = Router()

conversationRouter.get('/', (_req, res) => {
  res.json(store.listConversation())
})

// The contact's public details. Keyed by conversation id — a contact is not a
// stored entity at this stage (`.doc/glossary.md`).
conversationRouter.get('/:id/profile', (req, res) => {
  const profile = store.getProfile(req.params.id)

  if (!profile) {
    throw notFoundError(`No profile for conversation ${req.params.id}.`)
  }

  res.json(profile)
})
