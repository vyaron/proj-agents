# Glossary

## Purpose
- Define canonical domain terms and approved short forms used across code, API routes, docs, and plans.

## Core Terms

### Domain Entities
- **conversation** — A 1:1 chat thread between the demo user and one contact. Holds `id`,
  `name`, `avatar_url`, `created_at`. The unit the UI lists and opens. Route: `/api/conversation`.
  Never call it a "chat", "thread", or "channel".
- **message** — A single text entry inside a conversation. Holds `id`, `conversation_id`,
  `sender_id`, `sender_name`, `content`, `created_at`. Immutable once created at this stage.
- **content** — The text body of a message. Never `text`, `body`, or `msg`.
- **sender** — The author of a message, identified by `sender_id` (opaque string) and
  `sender_name` (display name). Not "author", "from", or "user".
- **contact** — The other participant in a conversation, shown by `name` and `avatar_url`.
  A contact is not a stored entity at this stage; it is the conversation's own name/avatar.
- **profile** — The public details of a contact: `conversation_id`, `name`, `avatar_url`,
  `about`, `phone`, `last_seen`. Keyed by `conversation_id`, never by `sender_id`, because a
  contact is not a stored entity. Route: `/api/conversations/:id/profile`. Not "user", "account",
  or "bio".

### Real-time
- **room** — A Socket.io room whose name is exactly the `conversation_id`. Joining a room is
  how a client subscribes to a conversation's live events.
- **join_room** — Client-to-server event: subscribe to a conversation's room.
- **send_message** — Client-to-server event: submit a message for persistence and broadcast.
- **new_message** — Server-to-client event: a message was accepted; broadcast to the room.
- **user_typing** — Bidirectional event: a sender is composing. Relayed to other room members,
  never persisted.

### Storage
- **store** — The in-memory data layer behind a narrow interface (`listConversation`,
  `listMessage`, `createMessage`). The only module that touches data structures directly.
  Swappable for a real database without changing routes or socket handlers.
- **seed** — The fixed set of conversations and messages loaded into the store at boot and
  restored on reset. Restarting the backend returns the store to seed state.

### UI
- **chat list** — The conversation-list view: every conversation with name, avatar, and last
  message preview.
- **chat conversation** — The open-conversation view: message history plus the input.
- **message bubble** — The rendered message. `own` when `sender_id` matches the current demo
  user, `other` otherwise; the two variants differ in alignment and color.
- **chat input** — The text field plus send button at the bottom of a chat conversation.
- **contact profile** — The contact-info view: large avatar, name, and the contact's `profile`
  details. Opened from the chat conversation's header, which is one button wrapping the avatar
  and the name. Back returns to the conversation, not to the chat list.

### Identity
- **demo user** — The client-supplied identity used as `sender_id` / `sender_name`. Not
  authenticated; trusted for the demo only.

## Naming Alignment
- If a new domain term is introduced, add it here before broad usage.
- Prefer singular entity names in routes and files (`conversation`, not `conversations`) per
  `.rule/naming-rules.md`. Note the existing REST paths in `.orchestration/api-contract.yaml`
  are plural (`/api/conversations`); they stay as-is because the contract is already published,
  and new routes follow the singular convention.
- Use `org` (not `organization`) and `geo` (not `geolocation`) when those concepts appear.

## Update Rules
- Add new terms when introducing a new bounded context, entity, or shared API concept.
- Avoid synonyms for existing terms unless explicitly approved and documented here.
