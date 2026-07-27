import express from 'express'
import cors from 'cors'
import { conversationRouter } from './routes/conversation.js'
import { messageRouter } from './routes/message.js'
import { attachRequestId, errorHandler, notFoundError } from './lib/error.js'

// Exported without listening so Supertest can mount it directly.
export function createApp(frontendUrl = process.env.FRONTEND_URL ?? 'http://localhost:5173') {
  const app = express()

  app.use(cors({ origin: frontendUrl }))
  app.use(express.json())
  app.use(attachRequestId)

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' })
  })

  app.use('/api/conversations/:id/messages', messageRouter)
  app.use('/api/conversations', conversationRouter)

  app.use((req, _res, next) => {
    next(notFoundError(`No route for ${req.method} ${req.path}.`))
  })

  app.use(errorHandler)

  return app
}
