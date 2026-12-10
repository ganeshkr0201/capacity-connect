# Architecture Decision Records — CAPACITY CONNECT

Format: `| ID | Date | Decision | Context | Consequences |`. Append-only — never rewrite history; supersede with a new ADR
(mark the old one "Superseded by ADR-XXX").

| ID | Date | Decision | Context | Consequences |
|---|---|---|---|---|
| ADR-001 | 2026-11-06 | npm workspaces monorepo (`shared`/`server`/`client`) | One repo, shared contracts between FE/BE | Root orchestration scripts; `build:shared` before server/client builds |
| ADR-002 | 2026-11-06 | Argon2id password hashing; dual JWT — access 15m (client-held) + refresh 7d (httpOnly cookie) with rotation | Security mandate (PROJECT_HANDOVER.md) | Refresh flow must be implemented server-side in Phase 3; client interceptor already assumes it |
| ADR-003 | 2026-11-06 | Express 5, ESM, TypeScript strict | Foundation phase | `.js` import extensions in server source; no CommonJS interop (Partially superseded by ADR-008 regarding TS strict requirement) |
| ADR-004 | 2026-11-06 | Zod schemas in `shared`, validated via `validate()` middleware at the API boundary | Single source of truth, injection safety | All API schemas must live in `shared/src/schemas/` |
| ADR-005 | 2026-11-06 | mongodb-memory-server for isolated server tests | No shared test DB; CI uses mongo:7 service for the app, memory-server for suites | Test startup overhead; never point tests at dev/prod Mongo |
| ADR-006 | 2026-11-06 | React 19 + Vite + Tailwind 4 + React Router 7 + TanStack Query 5 | Foundation phase | Client conventions in `docs/architecture/system-patterns.md` |
| ADR-007 | 2026-11-06 | Standardize API feature endpoints under `/api/v1/` prefix with backward-compatible `/api/health` fallback | Client `VITE_API_URL` defaults to `/api/v1`; server served `/api/health` | Primary health route at `GET /api/v1/health`; `GET /api/health` stays as alias without redirect |
| ADR-008 | 2026-11-06 | Standardize monorepo on native JavaScript (ES6+ ESM & JSX) across shared, server, and client | Simplifies toolchain, native runtime execution | TypeScript compiler and `@types/*` packages removed per workspace; Zod runtime validation preserved |
| ADR-009 | 2026-11-16 | Phase 3 Authentication, Session Management, and Role-Based Access Control Architecture | Robust security architecture, token rotation, and RBAC | Argon2id, in-memory access tokens, RefreshSession collection with MongoDB transactions, Web Locks cross-tab sync, Origin validation, trainer approval flow, masked CLI admin seed |

### ADR-007: API Route Versioning and Endpoint Conventions
- **Date:** 2026-11-06
- **Status:** Approved
- **Decision:** All application API feature endpoints will be prefixed under `/api/v1/` (e.g., `/api/v1/auth`, `/api/v1/users`).
- **Context:** `client/src/lib/api-client.js` configures `baseURL` as `VITE_API_URL || '/api/v1'`. The server foundation previously served `GET /api/health` directly without versioning.
- **Consequences:**
  1. The server will expose health check status natively at `GET /api/v1/health`.
  2. For backward compatibility with existing monitors and health scripts, `GET /api/health` will remain active and return the identical JSON response payload without redirection.
  3. All future feature routes (Phase 3+) will mount onto Express under `/api/v1/`.

### ADR-008: JavaScript-Only Architecture Standard across Monorepo
- **Date:** 2026-11-06
- **Status:** Approved (Partially supersedes ADR-003)
- **Decision:** Standardize the entire MERN monorepo (`shared`, `server`, `client`) on native JavaScript (ES6+ ESM & JSX).
- **Context:** Simplifying the toolchain and edit-run cycle. All runtime frameworks (Express 5, React 19, Vitest, Mongoose, Zod) natively support ES Modules and standard JS/JSX execution.
- **Consequences:**
  1. TypeScript compiler (`tsc`), type-definition packages (`@types/*`), and TypeScript configs (`tsconfig*.json`) will be systematically removed per phase.
  2. Zod schemas in `shared/` remain the single source of truth for runtime validation at API boundaries.
  3. Server will execute natively via Node ESM (`node --watch src/server.js`), and Client will build via Vite (`vite build`).
  4. Note: ADR-003 is superseded regarding TypeScript strict mode; Express 5 and ESM choices from ADR-003 remain active.

### ADR-009: Phase 3 Authentication, Session Management, and RBAC Architecture
- **Date:** 2026-11-16
- **Status:** Approved (Extends and refines ADR-002)
- **Decision:** Establish a multi-layer secure authentication and authorization architecture for CAPACITY CONNECT.
- **Context:** Implementing Phase 3 required concrete architectural choices for password hashing, token lifecycle, CSRF mitigation, database transaction semantics, trainer approvals, and initial administrator bootstrap.
- **Consequences:**
  1. **Password Hashing:** Argon2id with explicit parameters (`memoryCost: 19456` [19 MiB], `timeCost: 2`, `parallelism: 1`, `hashLength: 32`). Must be benchmarked on the development environment.
  2. **Access Tokens:** Short-lived JWT access tokens (15-minute expiration) kept strictly in JavaScript runtime memory (closure/state); complete removal of legacy `localStorage` token storage to mitigate XSS exfiltration risks.
  3. **Refresh Tokens & Session Management:**
     - 7-day expiration; delivered via HTTP-only cookie restricted to path `/api/v1/auth`, `sameSite: 'strict'`, `secure` in production.
     - Stored as SHA-256 token hashes in a dedicated `RefreshSession` Mongoose collection (storing `userId`, `tokenHash`, `jti`, `familyId`, `expiresAt`, `revokedAt`, `replacedByJti`, `lastUsedAt`, `userAgent`, `ipAddress`). Raw tokens are never stored.
     - Single-use consumption using MongoDB multi-document transactions. An active session matching `jti`, `tokenHash`, `revokedAt: null`, and `expiresAt > Date.now()` is atomically consumed and its replacement created inside the same transaction.
     - **Critical Security Rule:** No grace period is granted for revoked tokens. Any reuse attempt of a revoked token triggers immediate replay detection, revoking the entire `familyId`. The new refresh cookie is set only upon successful transaction commit.
  4. **Cross-Tab Synchronization:** Web Locks API (`navigator.locks`) paired with `BroadcastChannel` to coordinate token refresh across browser tabs, with a fallback when Web Locks are unavailable. No access or refresh tokens are ever stored in `localStorage` or `sessionStorage`.
  5. **CSRF & Origin Verification:** Strict trusted-Origin validation with Referer-origin fallback when Origin is omitted on cookie-authenticated state-changing endpoints. Reject requests from untrusted or absent origins; reject localhost in production; validate trusted origins at application startup.
  6. **Registration & Approval Lifecycle:**
     - Trainee registration assigns account status `ACTIVE`.
     - Trainer registration assigns account status `PENDING` (cannot log in until approved; rejected or suspended accounts cannot authenticate).
     - Public registration schemas strictly forbid the `ADMIN` role and strip/reject unexpected input via Zod `.strict()`.
     - Dedicated admin endpoints for trainer approval: `GET /api/v1/admin/trainers/pending`, `PATCH /api/v1/admin/trainers/:id/status`.
  7. **Administrator Provisioning:** Controlled CLI provisioning script (`npm run seed:admin`) with masked interactive password prompts, no command-line `--password` arguments, no `--force` overwrite flag, and safe termination if an admin account already exists.
  8. **Session Restoration & Anti-Flicker:** Client initialization executes `/api/v1/auth/refresh` followed by `/api/v1/auth/me`, maintaining an explicit loading state until restoration finishes to prevent UI flickering.
  9. **Replica Set Test Infrastructure:** Server integration test runner standardizes on `MongoMemoryReplSet` to support multi-document transactions out of the box in test environments.

## Last updated
2026-11-16 — ADR-009 recorded and approved for Phase 3 execution.

