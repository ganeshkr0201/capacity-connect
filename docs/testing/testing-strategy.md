# Testing Strategy — CAPACITY CONNECT

Rules: see `AGENTS.md` (strict TDD: RED → GREEN → REFACTOR). This file defines **how** we test, not the rules.

## Frameworks (already configured — do not add others)
| Layer | Tool | Config |
|---|---|---|
| Shared (unit) | Vitest | `shared/vitest.config.js` via `npm run test:shared` |
| Server (unit + integration) | Vitest + Supertest + mongodb-memory-server (`MongoMemoryReplSet`) | `server/vitest.config.js`, `server/src/__tests__/setup.js` |
| Client (component) | Vitest + React Testing Library + jsdom | `client/vitest.config.js`, `client/src/__tests__/setup.js` |
| E2E | Playwright | **Not yet set up** — to be configured when end-to-end work is explicitly assigned |

## Run commands
```bash
npm run test:server   # server suite (isolated in-memory Mongo replica set)
npm run test:client   # client suite
npm run test:shared   # shared suite (Zod schema unit tests)
npm test              # root: shared → server → client
npm run test:coverage # workspace-scoped coverage reporting; report MEASURED numbers
```
Prefer workspace-scoped runs during development; run the full chain before merging.

## Database isolation & Transactions
- Server tests: `mongodb-memory-server` using `MongoMemoryReplSet` (or `MONGODB_TEST_URI`). **Never** the dev/prod database.
- Replica Set capability: in-memory replica set ensures tests can validate multi-document transactions (e.g. atomic refresh token rotation in Phase 3).
- Reset state per test: `afterEach` iterates over collections and cleans up documents (`deleteMany({})`).

## Conventions
- Colocation: tests next to code (`__tests__/` dirs server-side, `*.test.jsx` beside client components).
- Naming: `describe('<module or component>')` → `it('should <behavior> <condition>')`.
- Server API tests: Supertest against `createApp()` — test the HTTP contract (status, envelope, validation errors, auth behavior), not internals.
- Client tests: behavior-based via React Testing Library (user interactions → observable output); avoid testing implementation details or snapshot-only tests.
- Security-sensitive behavior (RBAC, IDOR, validation rejection, replay attacks) gets explicit negative tests.

## Coverage
- Target ≥80% on critical business logic (auth, competency engine, services).
- Report measured coverage only; never estimate.

## CI gate
GitHub Actions (`.github/workflows/ci.yml`): runs workspace builds and tests across shared, server, and client.

## Last updated
2026-11-16 — Updated for native JavaScript ESM/JSX, MongoMemoryReplSet transaction support, and active shared test suite.
