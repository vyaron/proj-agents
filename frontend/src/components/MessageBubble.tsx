import { formatTime } from '../lib/format'
import type { Message } from '../types'

type MessageBubbleProps = {
  message: Message
  isOwn: boolean
}

export function MessageBubble({ message, isOwn }: MessageBubbleProps) {
  return (
    <li
      data-testid="message-bubble"
      data-own={isOwn}
      className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
    >
      <div
        className={`max-w-[75%] rounded-lg px-3 py-2 shadow-sm ${
          isOwn ? 'rounded-br-none bg-emerald-100' : 'rounded-bl-none bg-white'
        }`}
      >
        {!isOwn && (
          <p className="text-xs font-semibold text-emerald-700">{message.sender_name}</p>
        )}
        <p className="whitespace-pre-wrap break-words text-sm text-slate-800">{message.content}</p>
        <time
          dateTime={message.created_at}
          className="mt-1 block text-right text-[11px] text-slate-500"
        >
          {formatTime(message.created_at)}
        </time>
      </div>
    </li>
  )
}
