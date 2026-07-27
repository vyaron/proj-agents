# System Architecture

## Purpose
- Provide a concise architecture reference for service boundaries, ownership, and major flows.

## System Overview
- This document should describe the primary runtime components and how they interact.


## Stack
### Frontend
- React 18 + Vite + TypeScript
- Tailwind CSS (utility classes only — no custom CSS files)
- Socket.io client (for real-time messages)
- Supabase JS client (auth + direct DB reads if needed)
- Vitest + React Testing Library (unit tests)
- Playwright (e2e tests)

### Backend
- Node.js 20 + TypeScript
- Express 4
- Socket.io 4
- Supabase JS client (server-side)
- Vitest (API unit tests)
- Supertest (HTTP integration tests)

## Recommended Sections

- `Context`
	- What problem the system solves and key constraints.
- `Primary Components`
	- Main services/modules and their responsibilities.
- `Data Flow`
	- Request and event flow between components.
- `Auth and Org Boundaries`
	- Where authentication and organization scoping are enforced.
- `External Dependencies`
	- Third-party services and integration points.
- `Operational Concerns`
	- Logging, monitoring, retries, and failure handling.
- `Change Log`
	- Date-stamped notes for major architecture updates.

## Update Triggers
- Update this file when API routes, auth boundaries, org boundaries, or major component ownership changes.

