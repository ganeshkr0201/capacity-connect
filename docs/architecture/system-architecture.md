# System Architecture — CAPACITY CONNECT

> Verified against commit `7c3964e` (2026-11-15) and updated for Phase 3 (ADR-008, ADR-009).

## Stack
| Layer | Technology |
|---|---|
| Frontend | React 19 (JSX), Vite, Tailwind CSS 4, React Router 7, TanStack Query 5, axios |
| Backend | Node.js (ESM), Express 5, native JavaScript |
| Database | MongoDB + Mongoose (Atlas in cloud / Replica set `rs0` locally for transactions) |
| Cache (planned) | Redis 7 (in `docker-compose.yml`, not yet used by code) |
| Shared | Zod schemas, shared constants, API validation in the `shared` workspace |

## Monorepo layout (npm workspaces)
| Workspace | Responsibility |
|---|---|
| `shared/` | Single source of truth for Zod schemas, role/status constants, API validation contracts |
| `server/` | REST API, security middleware, Mongo access, transactions, business logic |
| `client/` | SPA UI, API client with in-memory auth handling, UI primitives |

## Server structure (current, verified)
```
server/src/
├── app.js            # createApp(): middleware chain + inline routes + 404 + error handler
├── server.js         # bootstrap: env → Mongo connect → listen → graceful shutdown
├── config/           # environment.js (validated env), database.js (connection manager), logger.js (winston)
├── middleware/       # securityHeaders.js (helmet+CSP), rateLimiter.js (generalLimiter),
│                     # validate.js (Zod), errorHandler.js (central)
└── utils/            # ApiError.js, ApiResponse.js, constants.js, helpers.js
```
Domain modules will be mounted under:
`server/src/modules/<domain>/{<domain>.routes.js, <domain>.controller.js, <domain>.service.js}`
and mounted in `app.js` under `/api/v1/<domain>` (see `docs/architecture/system-patterns.md`).

## Request flow
```
Client (axios, in-memory Bearer access token; refresh via httpOnly cookie on /api/v1/auth)
  → helmet security headers
  → CORS (origin from CORS_ORIGIN, credentials, restricted methods/headers)
  → express.json/urlencoded (10mb) → cookie-parser
  → generalLimiter (skipped when NODE_ENV=test)
  → route → validate(zodSchema) → controller → service → Mongoose (transactions where required)
  → ApiResponse.success/created | ApiError → errorHandler (central JSON error)
```

## Authentication & Authorization Model (Phase 3 — ADR-009)
- **Passwords:** Argon2id with explicit parameters (`memoryCost: 19456`, `timeCost: 2`, `parallelism: 1`, `hashLength: 32`).
- **Access Tokens:** Short-lived JWT (15 minutes) kept strictly in JavaScript runtime memory; no `localStorage` token storage.
- **Refresh Tokens & Sessions:**
  - 7-day expiration; delivered via secure, httpOnly, sameSite: strict cookie restricted to path `/api/v1/auth`.
  - Persisted as SHA-256 hashes in a dedicated `RefreshSession` collection (supporting family tracking, atomic rotation, and replay revocation).
  - Atomic rotation executed inside a MongoDB multi-document transaction without predecessor grace period.
- **Cross-Tab Synchronization:** Web Locks API (`navigator.locks`) paired with `BroadcastChannel` to coordinate token refresh across browser tabs.
- **CSRF & Origin Verification:** Strict trusted-Origin validation with Referer fallback on cookie-authenticated state-changing endpoints.
- **Role-Based Access Control:** Trainee (ACTIVE on registration), Trainer (PENDING until approved by Admin), Admin (provisioned via interactive CLI).
- **Admin Approvals:** Dedicated admin endpoints for trainer review (`GET /api/v1/admin/trainers/pending`, `PATCH /api/v1/admin/trainers/:id/status`).

## Environments
- `NODE_ENV`: development / test / production; env validated at startup (`config/environment.js`).
- Default dev ports: Backend on `5001`, Frontend on `5173`.
- Local services via `docker-compose.yml` (mongo:7 with single-node replica set `rs0` for transaction support, redis:7).
- Server integration tests use `MongoMemoryReplSet` (or `MONGODB_TEST_URI`) ensuring transaction support in test suites.
- Production/Cloud connects to MongoDB Atlas multi-node replica set.
