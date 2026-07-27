import { useState, type FormEvent } from 'react'
import { Send } from 'lucide-react'

type ChatInputProps = {
  onSend: (content: string) => void
  onTyping?: () => void
}

export function ChatInput({ onSend, onTyping }: ChatInputProps) {
  const [draft, setDraft] = useState('')

  function submit(event: FormEvent) {
    event.preventDefault()

    const content = draft.trim()

    // Empty or whitespace-only drafts are dropped here so the server never sees
    // a request it would only reject.
    if (content === '') {
      return
    }

    onSend(content)
    setDraft('')
  }

  return (
    <form onSubmit={submit} className="flex items-center gap-2 border-t border-slate-200 bg-slate-50 p-3">
      <input
        type="text"
        value={draft}
        aria-label="Message"
        placeholder="Type a message"
        onChange={event => {
          setDraft(event.target.value)
          onTyping?.()
        }}
        className="flex-1 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm text-slate-800 outline-none focus:border-emerald-500"
      />
      <button
        type="submit"
        aria-label="Send"
        disabled={draft.trim() === ''}
        className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-600 text-white disabled:opacity-40"
      >
        <Send size={18} aria-hidden="true" />
      </button>
    </form>
  )
}
