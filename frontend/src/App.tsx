import { useEffect, useState } from 'react'
import { Toaster, toast } from 'sonner'
import { ChatList } from './components/ChatList'
import { ChatConversation } from './components/ChatConversation'
import { ContactProfile } from './components/ContactProfile'
import { fetchConversation } from './lib/api'
import type { Conversation } from './types'

type View = 'chat' | 'profile'

export default function App() {
  const [conversation, setConversation] = useState<Conversation[]>([])
  const [openId, setOpenId] = useState<string | undefined>()
  const [view, setView] = useState<View>('chat')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchConversation()
      .then(setConversation)
      .catch((error: Error) => toast.error(`Could not load chats. ${error.message}`))
      .finally(() => setLoading(false))
  }, [])

  const open = conversation.find(item => item.id === openId)

  // Opening a conversation always lands on the chat, never on a profile left
  // over from the previous one.
  function openConversation(conversationId: string) {
    setOpenId(conversationId)
    setView('chat')
  }

  function renderOpen(current: Conversation) {
    return view === 'profile' ? (
      <ContactProfile conversation={current} onBack={() => setView('chat')} />
    ) : (
      <ChatConversation
        conversation={current}
        onBack={() => setOpenId(undefined)}
        onOpenProfile={() => setView('profile')}
      />
    )
  }

  return (
    <div className="flex h-dvh justify-center bg-slate-200 sm:p-6">
      <main className="h-full w-full overflow-hidden bg-white shadow-lg sm:max-w-md sm:rounded-lg">
        {loading ? (
          <p className="p-6 text-sm text-slate-500">Loading chats…</p>
        ) : open ? (
          renderOpen(open)
        ) : (
          <ChatList conversation={conversation} onOpen={openConversation} />
        )}
      </main>
      <Toaster richColors position="top-center" />
    </div>
  )
}
