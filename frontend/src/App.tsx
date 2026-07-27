import { useEffect, useState } from 'react'
import { Toaster, toast } from 'sonner'
import { ChatList } from './components/ChatList'
import { ChatConversation } from './components/ChatConversation'
import { fetchConversation } from './lib/api'
import type { Conversation } from './types'

export default function App() {
  const [conversation, setConversation] = useState<Conversation[]>([])
  const [openId, setOpenId] = useState<string | undefined>()
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchConversation()
      .then(setConversation)
      .catch((error: Error) => toast.error(`Could not load chats. ${error.message}`))
      .finally(() => setLoading(false))
  }, [])

  const open = conversation.find(item => item.id === openId)

  return (
    <div className="flex h-dvh justify-center bg-slate-200 sm:p-6">
      <main className="h-full w-full overflow-hidden bg-white shadow-lg sm:max-w-md sm:rounded-lg">
        {loading ? (
          <p className="p-6 text-sm text-slate-500">Loading chats…</p>
        ) : open ? (
          <ChatConversation conversation={open} onBack={() => setOpenId(undefined)} />
        ) : (
          <ChatList conversation={conversation} onOpen={setOpenId} />
        )}
      </main>
      <Toaster richColors position="top-center" />
    </div>
  )
}
