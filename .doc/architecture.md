# System Architecture

## Purpose
- Provide a concise architecture reference for service boundaries, ownership, and major flows.

## System Overview
Two processes, no external services.

```
┌──────────────────────────┐         ┌──────────────────────────────────────┐
│ frontend (Vite dev :5173)│         │ backend (Node/Express :3001)         │
│                          │  REST   │                                      │
│  App                     │────────▶│  /api/conversations                  │
│   ├─ ChatList            │         │  /api/conversations/:id/messages     │
│   ├─ ChatConversation    │         │  /api/conversations/:id/profile      │
│   │    ├─ MessageBubble  │         │                    │                 │
│   │    └─ ChatInput      │         │                    ▼                 │
│   └─ ContactProfile      │◀───────▶│  socket/chat  ──▶ store (in-memory)  │
│                          │ Socket  │  join_room / send_message /          │
│  lib/socket (singleton)  │  .io    │  user_typing → new_message           │
└──────────────────────────┘         └──────────────────────────────────────┘
```

- The frontend loads history over REST and then keeps the conversation live over a single
  Socket.io connection.
- The backend owns all writes. Both the REST `POST` and the socket `send_message` funnel
  through the same store call and the same room broadcast, so the two paths cannot diverge.
- The store is process-local memory. There is no database, no credentials, and no network
  dependency beyond the two local ports.

## Stack
### Frontend
- React 18 + Vite + TypeScript
- Tailwind CSS (utility classes only — no custom CSS files)
- Socket.io client (real-time messages)
- `lucide-react` for icons, `sonner` for toasts (per `.rule/ui-rules.md`)
- Vitest + React Testing Library (unit tests)
- Playwright (e2e tests)

### Backend
- Node.js 20+ + TypeScript
- Express 4
- Socket.io 4
- In-memory store (no database at this stage)
- Vitest (API unit tests)
- Supertest (HTTP integration tests)

## Context
- Problem: demonstrate a correct, genuinely real-time 1:1 chat flow with zero setup. See
  `.doc/product-definition.md`.
- Key constraints: single backend instance, no persistence, no auth. Data resets to seed on
  every restart.

## Primary Components
### Backend (`backend/src/`)
- `store/memory-store.ts` — The only module that owns data. Exposes `listConversation()`,
  `getConversation(id)`, `getProfile(conversationId)`, `listMessage(conversationId)`,
  `createMessage(input)`, and `reset()` for tests. Arrays and `Map`s, nothing more.
- `store/seed.ts` — Fixed demo conversations, profiles, and messages loaded at boot and on
  `reset()`. Profiles copy their `name` and `avatar_url` from the conversation, so the two
  cannot drift.
- `routes/conversation.ts` — `GET /api/conversations` and
  `GET /api/conversations/:id/profile`.
- `routes/message.ts` — `GET` and `POST /api/conversations/:id/messages`.
- `socket/chat.ts` — Socket.io handlers: `join_room`, `send_message`, `user_typing`.
- `app.ts` — Express app assembly (cors, json, routes, error handler). Exported without
  listening so tests can mount it with Supertest.
- `index.ts` — Creates the HTTP server, attaches Socket.io, listens on `PORT`.

### Frontend (`frontend/src/`)
- `types/index.ts` — Shared `Conversation`, `Profile`, `Message`, `NewMessage` types mirroring
  the contract.
- `lib/socket.ts` — Socket.io client singleton.
- `lib/api.ts` — Thin REST client for history loads.
- `components/ChatList.tsx` — Conversation list.
- `components/MessageBubble.tsx` — One message, `own` or `other` variant.
- `components/ChatInput.tsx` — Text field + send.
- `components/ChatConversation.tsx` — History + live updates + typing indicator. Its header
  avatar and name are a single button that opens the contact profile.
- `components/ContactProfile.tsx` — Contact info for the open conversation.
- `App.tsx` — Switches between chat list, chat conversation, and contact profile. The open
  conversation id and the view (`chat` | `profile`) are separate state; opening a conversation
  always resets the view to `chat`.

## Data Flow
### Load a conversation
1. `App` mounts, `ChatList` calls `GET /api/conversations`.
2. User picks one. `ChatConversation` calls `GET /api/conversations/:id/messages` for history.
3. `ChatConversation` emits `join_room` with the conversation id; the server joins the socket
   to the room named after that id and acks `{ status: 'joined', conversation_id }`.

### View a contact profile
1. The user activates the header button in `ChatConversation` (avatar + name, one target).
2. `App` switches the view to `profile`; `ContactProfile` calls
   `GET /api/conversations/:id/profile`.
3. The profile is keyed by `conversation_id` — there is no user entity to key it by. Name and
   avatar also come from the `Conversation` already in hand, so the page still identifies the
   contact if the request fails.
4. Back returns to the same conversation; its history and socket subscription reload on mount.

### Send a message
1. `ChatInput` calls back with the text; `ChatConversation` emits `send_message`.
2. `socket/chat` validates the payload, calls `store.createMessage`, then broadcasts
   `new_message` to the room — including back to the sender, so every client applies the
   server-assigned `id` and `created_at` rather than a local guess.
3. Each client in the room appends the message.

### REST fallback
`POST /api/conversations/:id/messages` performs the same `store.createMessage` and emits the
same `new_message` to the room, then returns `201` with the persisted message.

### Typing
`user_typing` is relayed to the rest of the room with `socket.to(room).emit(...)`. It never
reaches the store.

## Auth and Org Boundaries
- None enforced at this stage. `sender_id` and `sender_name` come from the client and are
  trusted. Auth is explicitly out of scope per `.doc/product-definition.md`.
- Consequence to respect when extending: any feature that assumes a verified sender identity
  must introduce auth first rather than layering on the trusted-client assumption.

## External Dependencies
- None at runtime. Avatar images are loaded from `i.pravatar.cc` in seed data and degrade to
  initials if unreachable.

## Operational Concerns
- Errors: routes return the stable shape from `.rule/error-handling-rules.md`
  (`{ error: { code, message, details? }, requestId }`) via a single Express error handler.
  Socket handlers reply with an error ack rather than throwing, so a bad payload never kills
  the connection.
- Logging: structured `console` logs with `requestId` and operation name. No secrets exist to
  redact at this stage.
- Failure handling: the frontend surfaces load/send failures with `sonner` toasts and keeps
  the last good state. Socket.io's built-in reconnect handles transient drops; on reconnect
  the client re-emits `join_room`.
- Restart behavior: all data returns to seed. This is intended, and tests rely on
  `store.reset()` for isolation.

## Change Log
- 2026-07-27 — Added `GET /api/conversations/:id/profile` and the `ContactProfile` view. The
  profile is keyed by `conversation_id` (a contact is not a stored entity) and carries public
  demo data only, so no new authorization boundary is introduced. The conversation header's
  title stopped being an `<h2>`: it is now a `<span>` inside the profile button, and the `<h2>`
  moved to `ContactProfile` as the page title.
- 2026-07-27 — Replaced Supabase (Postgres) with a process-local in-memory store to remove
  all external setup for the demo. Store sits behind a narrow interface so a real database
  can replace it without touching routes or socket handlers. Documented the WhatsApp-clone
  scope and the trusted-client identity assumption.

## Update Triggers
- Update this file when API routes, auth boundaries, org boundaries, or major component
  ownership changes.
- Update it when the store moves off in-memory.
