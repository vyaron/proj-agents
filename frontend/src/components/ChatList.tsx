import { Avatar } from './Avatar'
import { formatTime } from '../lib/format'
import type { Conversation, Message } from '../types'

type ChatListProps = {
  conversation: Conversation[]
  lastMessageByConversation?: Record<string, Message | undefined>
  onOpen: (conversationId: string) => void
}

export function ChatList({ conversation, lastMessageByConversation = {}, onOpen }: ChatListProps) {
  return (
    <div className="flex h-full flex-col bg-white">
      <header className="bg-emerald-700 px-4 py-4">
        <h1 className="text-lg font-semibold text-white">Chats</h1>
      </header>

      {conversation.length === 0 ? (
        <p className="p-6 text-sm text-slate-500">No conversations yet.</p>
      ) : (
        <ul className="flex-1 divide-y divide-slate-100 overflow-y-auto">
          {conversation.map(item => {
            const last = lastMessageByConversation[item.id]

            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onOpen(item.id)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50"
                >
                  <Avatar name={item.name} url={item.avatar_url} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-slate-900">{item.name}</span>
                    <span className="block truncate text-sm text-slate-500">
                      {last ? last.content : 'No messages yet'}
                    </span>
                  </span>
                  {last && (
                    <span className="shrink-0 text-xs text-slate-400">{formatTime(last.created_at)}</span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
