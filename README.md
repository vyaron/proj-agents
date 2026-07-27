# WhatsApp Clone — Real-time Chat Demo

A browser-based 1:1 chat app: conversation list, message history, instant delivery over
WebSockets, and typing indicators. Built on reusable AI-project scaffolding — rules, docs, and
planning conventions that agents (and humans) follow, wired together from [AGENTS.md](AGENTS.md).

There is **no database and no credentials**: the backend keeps everything in process memory and
reloads seed data on restart. See [.doc/product-definition.md](.doc/product-definition.md).

## Run it

Two terminals, from the repo root:

```bash
cd backend  && npm install && npm start    # http://localhost:3001
cd frontend && npm install && npm run dev  # http://localhost:5173
```

Open http://localhost:5173 in two windows and send a message in one to watch it land in the other.

## Test it

```bash
cd backend  && npm test                    # API + socket tests (vitest, supertest)
cd frontend && npm test                    # component tests (vitest, testing-library)
cd frontend && npx playwright install chromium && npm run test:e2e   # e2e (starts both servers)
```

`npm run typecheck` works in both packages.

## Layout

| Folder | Purpose |
|---|---|
| [backend/](backend/) | Express + Socket.io server over an in-memory store |
| [frontend/](frontend/) | Vite + React + TypeScript + Tailwind client |
| [.orchestration/](.orchestration/) | [api-contract.yaml](.orchestration/api-contract.yaml) — the source of truth for REST endpoints and socket events |
| [.agents/](.agents/) | Specialist agent roles — orchestrator, frontend, backend, QA — each with its own `AGENT.md` |
| [.claude/](.claude/) | Guardrails: permissions in [settings.json](.claude/settings.json) and enforcement hooks in [.claude/hooks/](.claude/hooks/) |
| [.rule/](.rule/) | Required conventions agents must follow — coding, naming, security, testing, error handling, versioning, UI/style |
| [.doc/](.doc/) | Living reference docs — architecture, glossary, product definition |
| [.plan/](.plan/) | Backlog and task planning |

## .rule

| File | Covers |
|---|---|
| [coding-rules.md](.rule/coding-rules.md) | JS/TS coding conventions |
| [naming-rules.md](.rule/naming-rules.md) | Naming conventions |
| [database-rules.md](.rule/database-rules.md) | Schema, migrations, bootstrap |
| [error-handling-rules.md](.rule/error-handling-rules.md) | Error shapes, logging, status codes |
| [security-rules.md](.rule/security-rules.md) | Secrets, auth, input validation, dependencies |
| [testing-rules.md](.rule/testing-rules.md) | Test coverage and design expectations |
| [planning-rules.md](.rule/planning-rules.md) | Planning approach before implementation |
| [versioning-rules.md](.rule/versioning-rules.md) | Versioning and release conventions |
| [ui-rules.md](.rule/ui-rules.md) | UI-specific guidance |
| [style-rules.md](.rule/style-rules.md) | CSS and styling conventions |

Rule files may cross-reference each other using `[[name]]` links.

## .doc

| File | Covers |
|---|---|
| [architecture.md](.doc/architecture.md) | Service boundaries, ownership, data flow, auth/org boundaries |
| [glossary.md](.doc/glossary.md) | Canonical domain terms used across code, API, docs, and plans |
| [product-definition.md](.doc/product-definition.md) | Product vision, target users, scope, success metrics |

## .plan

| File | Covers |
|---|---|
| [000-backlog.md](.plan/000-backlog.md) | Prioritized backlog of current and completed tasks |
| [001-2026-07-27-scaffold.md](.plan/001-2026-07-27-scaffold.md) | Scaffolding plan for the frontend and backend (done) |

## How it fits together

[AGENTS.md](AGENTS.md) is the entry point: it tells agents which `.rule` file governs each area of work, and where to find `.doc` references and `.plan` backlog state. Update the relevant file when its underlying convention or reference changes — see each file's own update triggers.
