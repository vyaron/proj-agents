import { createServer } from 'node:http'
import { Server } from 'socket.io'
import { createApp } from './app.js'
import { registerChatHandler } from './socket/chat.js'
import { setBroadcaster } from './socket/broadcast.js'

const port = Number(process.env.PORT ?? 3001)
const frontendUrl = process.env.FRONTEND_URL ?? 'http://localhost:5173'

const httpServer = createServer(createApp(frontendUrl))
const io = new Server(httpServer, { cors: { origin: frontendUrl } })

setBroadcaster(io)
registerChatHandler(io)

httpServer.listen(port, () => {
  console.log(JSON.stringify({
    level: 'info',
    operation: 'startup',
    message: `chat backend listening on http://localhost:${port}`,
    frontendUrl
  }))
})
