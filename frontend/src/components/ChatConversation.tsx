import { useEffect, useRef, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { toast } from 'sonner'
import { Avatar } from './Avatar'
import { ChatInput } from './ChatInput'
import { MessageBubble } from './MessageBubble'
import { fetchMessage } from '../lib/api'
import { getSocket } from '../lib/socket'
import { DEMO_USER } from '../lib/config'
import type { Conversation, Message, TypingEvent } from '../types'

type ChatConversationProps = {
  conversation: Conversation
  onBack: () => void
  onOpenProfile: () => void
}

const TYPING_VISIBLE_MS = 2500

export function ChatConversation({ conversation, onBack, onOpenProfile }: ChatConversationProps) {
  const [message, setMessage] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const [typingName, setTypingName] = useState<string | undefined>()
  const bottomRef = useRef<HTMLDivElement>(null)
  const typingTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => {
    let active = true

    setLoading(true)
    fetchMessage(conversation.id)
      .then(history => {
        if (active) {
          setMessage(history)
        }
      })
      .catch((error: Error) => {
        if (active) {
          toast.error(`Could not load ${conversation.name}'s messages. ${error.message}`)
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [conversation.id, conversation.name])

  useEffect(() => {
    const socket = getSocket()

    function join() {
      socket.emit('join_room', { conversation_id: conversation.id })
    }

    function onNewMessage(incoming: Message) {
      if (incoming.conversation_id !== conversation.id) {
        return
      }

      // The server echoes to the sender too, so guard against a double append if
      // the same id arrives twice (for example after a reconnect replay).
      setMessage(current => current.some(item => item.id === incoming.id)
        ? current
        : [...current, incoming])
    }

    function onTyping(event: TypingEvent) {
      if (event.conversation_id !== conversation.id) {
        return
      }

      setTypingName(event.sender_name)
      clearTimeout(typingTimer.current)
      typingTimer.current = setTimeout(() => setTypingName(undefined), TYPING_VISIBLE_MS)
    }

    join()
    // Socket.io reconnects on its own; re-join so the room survives a drop.
    socket.on('connect', join)
    socket.on('new_message', onNewMessage)
    socket.on('user_typing', onTyping)

    return () => {
      socket.off('connect', join)
      socket.off('new_message', onNewMessage)
      socket.off('user_typing', onTyping)
      clearTimeout(typingTimer.current)
    }
  }, [conversation.id])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' })
  }, [message])

  function send(content: string) {
    getSocket().emit(
      'send_message',
      {
        conversation_id: conversation.id,
        sender_id: DEMO_USER.id,
        sender_name: DEMO_USER.name,
        content
      },
      (ack: { status: string; error?: { message: string } }) => {
        if (ack?.status === 'error') {
          toast.error(`Message not sent. ${ack.error?.message ?? ''}`.trim())
        }
      }
    )
  }

  function notifyTyping() {
    getSocket().emit('user_typing', {
      conversation_id: conversation.id,
      sender_id: DEMO_USER.id,
      sender_name: DEMO_USER.name
    })
  }

  return (
    <div className="flex h-full flex-col bg-slate-100">
      <header className="flex items-center gap-3 bg-emerald-700 px-3 py-3">
        <button type="button" onClick={onBack} aria-label="Back" className="text-white">
          <ArrowLeft size={22} aria-hidden="true" />
        </button>
        {/* Avatar and name are one target, like WhatsApp. The name is a span, not a
            heading: a button's children are presentational, so a heading inside it
            would not be announced. The page heading lives in `ContactProfile`. */}
        <div className="flex min-w-0 flex-1 flex-col">
          <button
            type="button"
            onClick={onOpenProfile}
            aria-label={`View ${conversation.name}'s profile`}
            className="flex min-w-0 items-center gap-3 text-left"
          >
            <Avatar name={conversation.name} url={conversation.avatar_url} size="sm" />
            <span className="truncate font-semibold text-white">{conversation.name}</span>
          </button>
          {/* Outside the button so it is not read as part of the button's name. */}
          <p className="h-4 pl-13 text-xs text-emerald-100">
            {typingName ? `${typingName} is typing…` : ''}
          </p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-3">
        {loading ? (
          <p className="text-sm text-slate-500">Loading messages…</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {message.map(item => (
              <MessageBubble
                key={item.id}
                message={item}
                isOwn={item.sender_id === DEMO_USER.id}
              />
            ))}
          </ul>
        )}
        <div ref={bottomRef} />
      </div>

      <ChatInput onSend={send} onTyping={notifyTyping} />
    </div>
  )
}
