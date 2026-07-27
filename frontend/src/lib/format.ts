// Fixed locale so rendered timestamps are identical in tests and in the browser.
const timeFormat = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: 'UTC'
})

export function formatTime(isoDate: string): string {
  const date = new Date(isoDate)

  return Number.isNaN(date.getTime()) ? '' : timeFormat.format(date)
}

export function initialOf(name: string): string {
  return name.trim().charAt(0).toUpperCase() || '?'
}
