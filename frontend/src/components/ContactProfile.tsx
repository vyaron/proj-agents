import { useEffect, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { toast } from 'sonner'
import { Avatar } from './Avatar'
import { fetchProfile } from '../lib/api'
import { formatDate } from '../lib/format'
import type { Conversation, Profile } from '../types'

type ContactProfileProps = {
  conversation: Conversation
  onBack: () => void
}

// The contact of the open conversation. Name and avatar come from the
// `conversation` the caller already has, so the page still says who it is about
// when the profile request fails.
export function ContactProfile({ conversation, onBack }: ContactProfileProps) {
  const [profile, setProfile] = useState<Profile | undefined>()
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    setLoading(true)
    fetchProfile(conversation.id)
      .then(loaded => {
        if (active) {
          setProfile(loaded)
        }
      })
      .catch((error: Error) => {
        if (active) {
          toast.error(`Could not load ${conversation.name}'s profile. ${error.message}`)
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

  return (
    <div className="flex h-full flex-col bg-slate-100">
      <header className="flex items-center gap-3 bg-emerald-700 px-3 py-3">
        <button type="button" onClick={onBack} aria-label="Back" className="text-white">
          <ArrowLeft size={22} aria-hidden="true" />
        </button>
        <span className="font-semibold text-white">Contact info</span>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="flex flex-col items-center gap-3 bg-white px-4 py-8">
          <Avatar name={conversation.name} url={conversation.avatar_url} size="lg" />
          <h2 className="text-xl font-semibold text-slate-900">{conversation.name}</h2>
        </div>

        <dl className="mt-3 divide-y divide-slate-100 bg-white">
          <Row label="About" value={profile?.about} loading={loading} />
          <Row label="Phone" value={profile?.phone} loading={loading} />
          <Row label="Chatting since" value={formatDate(conversation.created_at)} loading={false} />
        </dl>
      </div>
    </div>
  )
}

type RowProps = {
  label: string
  value: string | undefined
  loading: boolean
}

function Row({ label, value, loading }: RowProps) {
  return (
    <div className="px-4 py-3">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="text-slate-900">
        {value ?? (loading ? 'Loading…' : 'Not available')}
      </dd>
    </div>
  )
}
