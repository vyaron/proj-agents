import { useState } from 'react'
import { initialOf } from '../lib/format'

type AvatarProps = {
  name: string
  url: string | null
  size?: 'sm' | 'md' | 'lg'
}

const DIMENSION = {
  sm: 'h-10 w-10 text-sm',
  md: 'h-12 w-12 text-base',
  lg: 'h-32 w-32 text-4xl'
} as const

// Falls back to an initial when the remote avatar fails — the demo must not
// depend on an external image host being reachable.
export function Avatar({ name, url, size = 'md' }: AvatarProps) {
  const [failed, setFailed] = useState(false)

  const dimension = DIMENSION[size]

  if (!url || failed) {
    return (
      <div
        aria-hidden="true"
        className={`${dimension} flex shrink-0 items-center justify-center rounded-full bg-emerald-600 font-semibold text-white`}
      >
        {initialOf(name)}
      </div>
    )
  }

  return (
    <img
      src={url}
      alt=""
      aria-hidden="true"
      onError={() => setFailed(true)}
      className={`${dimension} shrink-0 rounded-full object-cover`}
    />
  )
}
