// One place that knows where the backend lives, so tests and the dev server can
// point elsewhere without touching call sites.
export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001'

// Auth is out of scope for the demo — the sender identity is client-supplied and
// trusted. See `.doc/product-definition.md`.
export const DEMO_USER = {
  id: 'me',
  name: 'You'
}
