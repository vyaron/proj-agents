# Clickable Top-Bar Avatar → Contact Profile

Status: done
Owner: Yaron Biton
Last updated: 2026-07-27

## Outcome (2026-07-27)
Executed on branch `feat/scaffold`, taking the recommended answer to all four open questions
(backend-backed profile, avatar + name as one button, plain Tailwind now, back → chat).
Validation:
- `backend/` — 28 vitest tests pass (4 new), `tsc --noEmit` clean.
- `frontend/` — 21 vitest tests pass (4 new), 7 Playwright e2e tests pass (1 new), typecheck
  and `npm run lint` clean.

Two notes on the steps below:
- **`seedProfile` builds from an explicit detail list, not a `Record` keyed by conversation id.**
  `noUncheckedIndexedAccess` is on in `backend/tsconfig.json`, so a keyed lookup types as
  possibly-`undefined` and cannot be spread into a `Profile`. The detail list carries
  `conversation_id`, looks its conversation up, and throws if one is missing — same
  no-drift guarantee, no unchecked index.
- **`last_seen` is in the contract and the store but is not rendered.** F3 specifies About,
  Phone, and "Chatting since" (the conversation's `created_at`) as the profile's rows. The
  field is covered by a backend test and is available for a follow-up header line.
- The backlog already listed "contact info page" under DONE, so no move was needed.

## Goal
Make the avatar and name in the conversation top bar a single clickable target that opens a
basic profile view for that contact, with a back path that returns to the open conversation.

## Scope
- In scope:
  - The conversation header contact block becomes an accessible button.
  - A new `ContactProfile` view: large avatar, name, about, phone, "chatting since".
  - Backend `GET /api/conversations/:id/profile` plus seeded profile data.
  - Contract, architecture, and glossary updates.
  - Unit tests for the new component, backend tests for the new route, one e2e flow.
- Out of scope: editing a profile, the demo user's own profile, mute/block/media/search actions,
  shared-media galleries, auth, a real `user` entity, a routing library.

## Assumptions
- **Contact == conversation.** Per `.doc/glossary.md`, a contact "is not a stored entity at this
  stage; it is the conversation's own name/avatar". The profile is therefore keyed by
  `conversation_id`, not by a user id. `sender_id` values in seed data (`alice`, `bob`) are
  opaque strings and are deliberately not used as profile keys.
- "That user" in the request means the contact of the open conversation, not the demo user.
- No React Router. `App.tsx` already switches views with state; the profile is a third state.
- Profile data is public demo data. No auth exists (`.doc/architecture.md`), so no new
  authorization boundary is introduced — the profile exposes exactly what the chat list already
  exposes, plus fabricated demo about/phone strings.

## Open Questions
1. **Backend-backed profile, or frontend-only from the `Conversation` object?**
   Recommended: **backend-backed.** A profile page showing only `name` + `avatar_url` (all the
   frontend has today) is not a page. Adding `about`, `phone`, `last_seen` to the store and the
   contract costs ~40 lines and keeps this repo's contract-first pattern intact. Answer "frontend
   only" to drop Steps B1–B6 and render from the existing `Conversation` fields.
2. **Click target: avatar only, or avatar + name?**
   Recommended: **avatar + name as one button** (matches WhatsApp; a 40px avatar alone is a poor
   touch target). Answer "avatar only" to shrink the hit area.
3. **Match the Figma "contact info page" now?**
   `.plan/000-backlog.md` links
   `figma:https://www.figma.com/design/tHm72cbGTItMqApwFQ7pkZ/WhatsAppUI?node-id=0-9486`.
   Recommended: **ship the plain Tailwind layout in this plan**, then do a design-fidelity pass
   against that node as a follow-up. Answer "match Figma now" to fold the design pass into Step F3.
4. **Back from the profile goes where?**
   Recommended: **back to the conversation** (`profile → chat`), so the header is a drill-down,
   not a replacement. Answer "back to list" for a flat two-view model.

## Decisions
- **The header `<h2>` becomes a `<span>` inside a button.** An `<h2>` cannot legally nest inside a
  `<button>`, and putting `role="heading"` on a span inside a button is ignored by assistive tech
  (buttons have presentational children). So the conversation title stops being a heading and the
  `<h2>` moves to `ContactProfile`, where it is the page title.
  Consequence: `openConversation()` in `frontend/tests/e2e/chat.spec.ts:9-13` asserts
  `getByRole('heading', { name, level: 2 })` and must switch to the header button's accessible
  name. That helper is used by all six e2e tests — one edit, six tests affected.
  Alternative rejected: two buttons (one on the avatar, one inside the `<h2>` around the name)
  keeps the heading but creates two tab stops for one action.
- **Route stays under the plural path.** `GET /api/conversations/:id/profile` is nested under the
  existing published path, consistent with `/api/conversations/:id/messages`. This follows the
  exception already recorded in `.doc/glossary.md:50-53` rather than opening a second convention.
- **`getProfile` returns `undefined` for unknown ids**; the route raises `notFoundError` so the
  404 body matches every other route (`.rule/error-handling-rules.md`).

## Steps

### Backend

#### B1 — `backend/src/types/index.ts`
Add:
```ts
export type Profile = {
  conversation_id: string
  name: string
  avatar_url: string | null
  about: string
  phone: string
  last_seen: string   // ISO 8601
}
```

#### B2 — `backend/src/store/seed.ts`
Add `seedProfile(): Profile[]` with one entry per seeded conversation (Alice, Bob, Carol), reusing
each conversation's `name`/`avatar_url` so the two can't drift. Fixed strings and fixed timestamps
only — no `Date.now()`, per `.rule/testing-rules.md` (freeze time). Phone numbers use the reserved
`+1 555 01xx` range, never a real number.

#### B3 — `backend/src/store/memory-store.ts`
Add `profileByConversationId` to `load()` (so `reset()` restores it) and export
`getProfile(conversationId: string): Profile | undefined`. No other module touches the map.

#### B4 — `backend/src/routes/conversation.ts`
```ts
conversationRouter.get('/:id/profile', (req, res) => {
  const profile = store.getProfile(req.params.id)
  if (!profile) throw notFoundError(`No profile for conversation ${req.params.id}.`)
  res.json(profile)
})
```
Check the mount order in `backend/src/app.ts` — the message router is mounted at
`/api/conversations/:id/messages`; make sure `/:id/profile` resolves on the conversation router and
doesn't collide.

#### B5 — `.orchestration/api-contract.yaml`
Add the `/api/conversations/{id}/profile` path (200 → `Profile`, 404 → `Error`) and the `Profile`
schema. The contract is the source of truth; it changes before the frontend consumes the route.

#### B6 — `backend/tests/profile.test.ts`
- `GET /api/conversations/:id/profile` returns 200 with every contract field for a seeded id.
- The returned `name` and `avatar_url` equal that conversation's own values.
- An unknown id returns 404 in the standard error shape with `code: 'not_found'`.
- Calls `store.reset()` in `beforeEach`, like the existing test files.

### Frontend

#### F1 — `frontend/src/types/index.ts`
Mirror the contract's `Profile` type (snake_case, no translation layer).

#### F2 — `frontend/src/lib/api.ts`
`export function fetchProfile(conversationId: string): Promise<Profile>` using the existing `get<T>`
helper, so error shaping and messages stay in one place.

#### F3 — `frontend/src/components/ContactProfile.tsx`
Props: `{ conversation: Conversation; onBack: () => void }`.
- Same header pattern as `ChatConversation`: emerald bar, `ArrowLeft` back button (`aria-label="Back"`).
- Loads via `fetchProfile(conversation.id)` in an effect with the `active` cleanup flag used in
  `ChatConversation.tsx:26-50`; failure raises a `sonner` toast and the view still renders name and
  avatar from the `conversation` prop it was handed.
- Body: large `Avatar`, `<h2>` with the contact name, then labelled rows for About, Phone, and
  "Chatting since" (`formatDate` — extend `lib/format.ts` if only `formatTime` exists).
- `Avatar` currently maxes out at `md` (`h-12`); add a `lg` size rather than passing ad-hoc classes.

#### F4 — `frontend/src/components/ChatConversation.tsx`
- New prop `onOpenProfile: () => void`.
- Wrap `Avatar` + name in one `<button type="button" aria-label={`View ${conversation.name}'s profile`}>`;
  the name becomes a `<span>` (see Decisions). The typing line stays outside the button so it
  isn't read as part of the button's name.
- Keep the back button separate and first in tab order.

#### F5 — `frontend/src/App.tsx`
Replace `openId` with `openId` + `view: 'chat' | 'profile'` (reset to `'chat'` whenever `openId`
changes, so reopening a conversation never lands on the profile). Render:
`list` → `chat` → `profile`, with `onBack` on the profile returning to `chat`.

#### F6 — Tests
- `frontend/tests/unit/ContactProfile.test.tsx` — renders name/about/phone from a stubbed
  `fetchProfile`; clicking Back calls `onBack`; a rejected fetch still renders the contact name
  (failure path, per `.rule/testing-rules.md`).
- Update `openConversation()` in `frontend/tests/e2e/chat.spec.ts` per Decisions.
- New e2e: open Alice → click the header → profile shows her name, about, and phone → Back →
  the message history is visible again.

### Docs
- `.doc/glossary.md` — add **contact profile** under UI and note that `profile` is keyed by
  `conversation_id`.
- `.doc/architecture.md` — add the route to the diagram and the component list, add a "View a
  contact profile" data flow, and add a Change Log line (required by `AGENTS.md` when routes change).
- `.plan/000-backlog.md` — move this item to the done list once shipped.

## Validation
- `cd backend && npx vitest run` — 100% pass, including the new profile tests.
- `cd frontend && npx vitest run && npx playwright test` — 100% pass.
- `npx tsc --noEmit` clean in both packages; `npm run lint` clean in `frontend`.
- Keyboard-only check: Tab reaches Back, then the contact button; Enter opens the profile; Back
  returns to the conversation with history intact.
- Every new contract path and schema field has a backend test (existing bar from plan 001).

## Risks
- **The e2e heading assertion breaks all six tests at once** if F4 lands before the helper edit.
  Do F4 and the helper edit in the same commit.
- **Avatar is `aria-hidden` with empty `alt`** (`Avatar.tsx:22,32`). That is correct inside a
  labelled button, but the button must carry the `aria-label` or the control ends up nameless.
- **Route collision** between `/:id/profile` and the message router mount — verify with a test, not
  by reading.
- **Seeded phone numbers must not resemble real numbers.** Use the `555-01xx` reserved range.
- Stale profile data: the store is process-local and profiles are read-only here, so nothing can
  drift within a run.

## Rollout Order
1. Contract + backend route + backend tests green (B1–B6).
2. Frontend types, API client, `ContactProfile`, unit tests green (F1–F3, F6 unit).
3. Header button + `App` view state + e2e green (F4–F5, F6 e2e).
4. Docs (glossary, architecture, backlog).

## Rollback
Revert the feature commit. The store change is additive and process-local — nothing persists, no
migration, no external state. The frontend degrades to the current two-view app; the contract
returns to its pre-profile version.
