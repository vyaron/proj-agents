# Product Definition

## Purpose
- Define shared product intent for the WhatsApp clone so planning, architecture, and delivery stay aligned.

## Product Vision
- A browser-based, real-time 1:1 messaging app with the familiar WhatsApp interaction model:
  a conversation list on the left, an open conversation on the right, instant delivery,
  and typing indicators.
- Long term: the same core (conversation, message, presence) supports groups, media, and
  multiple devices without reshaping the domain model.
- Current stage is a working demo: correctness of the real-time flow matters more than
  durability, scale, or account management.

## Target Users
- Primary users:
	- Demo participants and reviewers who open the app in two browser windows and exchange
	  messages to see real-time delivery working end to end.
	- They want to pick a conversation, read history, send a message, and see it land in the
	  other window immediately.
- Secondary users:
	- Developers and agents extending the app. They need a stable API contract, predictable
	  domain terms, and tests that fail loudly when the contract drifts.

## Problem Statement
Chat demos usually fake the hard part. They either poll a REST endpoint (so "real time" is
a lie the user can feel) or they wire up a full hosted backend, which drags credentials,
migrations, and network flakiness into what should be a five-minute run. Neither shows the
thing that actually matters: a message leaving one client, being accepted and ordered by a
server, and arriving in another client's open conversation. This product delivers that path
honestly over WebSockets, with zero external service setup, so the real-time behavior can be
seen, tested, and extended.

## Value Proposition
- Genuinely real-time: messages travel over Socket.io rooms, not polling.
- Zero setup: an in-memory store means `npm run dev` in two folders is the whole install.
- Contract-first: `.orchestration/api-contract.yaml` is the single source of truth that
  frontend, backend, and QA all build against, so parallel agent work stays coherent.
- Familiar UX: WhatsApp's layout and message-bubble conventions, so no one has to learn the
  demo before evaluating it.

## Product Scope
- In scope:
	- Conversation list with name, avatar, and last-message preview.
	- Open a conversation and read its message history, oldest-first.
	- Send a message over WebSocket; it is persisted in the in-memory store and broadcast to
	  every client in the conversation room.
	- REST fallback for sending, so the flow is testable without a socket client.
	- Typing indicator relayed to other members of the conversation.
	- Own vs. other message styling (alignment, color, timestamp).
	- Seeded demo conversations and messages available on boot.
- Out of scope:
	- Authentication, signup, and account recovery. The demo user identity is supplied by the
	  client and trusted.
	- Durable storage. Restarting the backend resets all data to the seed.
	- Group chats, media and file attachments, voice/video calls, reactions, replies, and
	  message editing or deletion.
	- Read receipts, presence/last-seen, push notifications, and end-to-end encryption.
	- Production deployment, CI, and multi-instance scaling.

## Success Metrics
- Business metrics:
	- Not applicable at demo stage. No activation, conversion, or revenue goals.
- Product metrics:
	- Delivery latency: a message sent in one client renders in another open client in under
	  200 ms on localhost.
	- Contract coverage: 100% of REST endpoints and WebSocket events in
	  `.orchestration/api-contract.yaml` have at least one test.
	- Test suites: `vitest` passes 100% in `frontend/` and `backend/`; `playwright` passes 100%
	  in `frontend/`.
	- Cold start: a fresh clone reaches a running app with no credentials and no database.

## Constraints and Assumptions
- Key constraints:
	- Storage is in-memory and process-local: a single backend instance, no persistence, no
	  horizontal scaling.
	- Node 20+ and npm available locally; no external services, no cloud accounts.
	- Frontend styling is Tailwind utility classes.
- Assumptions to validate:
	- Losing all data on restart is acceptable for every demo and test scenario.
	- Trusting a client-supplied `sender_id` is acceptable while auth is out of scope; it must
	  be revisited before any shared or public deployment.
	- The in-memory store stays behind a narrow interface so a real database can replace it
	  without touching route or socket handlers.

## Prioritization Rules
- Prioritize the real-time send/receive path over every other feature; if it is not instant
  and correct, nothing else counts.
- Keep the API contract and the implementation in lockstep — a contract change without tests
  is not done.
- Prefer changes that reduce setup friction over changes that add capability.
- Defer anything that requires auth, durability, or an external service until it is required
  for a stated goal.

## Update Triggers
- Update this file when core user segments, product scope, or success metrics change.
- Update it when storage moves off the in-memory store, or when auth enters scope.
