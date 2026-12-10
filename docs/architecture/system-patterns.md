# System Patterns — CAPACITY CONNECT

Implementation conventions extracted from existing, working code (verified at commit `7c3964e`).
Each pattern cites its exemplar file. New code must follow these patterns.

## Server
### 1. App factory
`server/src/app.js` — `createApp()` returns a configured Express app (no side effects);
`server/src/server.js` handles bootstrap (env → Mongo → listen → SIGINT/SIGTERM graceful shutdown).
Tests import `createApp()` directly. **Keep the factory pure; never start a server in tests
unless integration requires it.**

### 2. Middleware order (do not reorder)
`securityHeaders` → `cors` (config in `app.js`; origin from `CORS_ORIGIN`) → body parsers (10mb) →
`cookieParser` → `generalLimiter` (skipped in test) → routes → 404 handler → `errorHandler` (must stay last).

### 3. Validation at the boundary
`server/src/middleware/validate.js` — `validate(zodSchema, source: 'body'|'query'|'params' = 'body')`;
parsed data replaces `req[source]`. Schemas come from `@capacity-connect/shared` — never define
request schemas in route files. Public registration schemas must be `.strict()` to reject unauthorized fields.

### 4. Errors & responses
- Throw `ApiError` (`server/src/utils/ApiError.js`) with HTTP status + machine-readable `code`;
  the central `errorHandler` serializes the error envelope.
- Respond with `ApiResponse.success/created/noContent` (`server/src/utils/ApiResponse.js`).
- Never `res.json()` ad-hoc success payloads outside these helpers (health endpoint is the only
  current inline exception — do not add more).

### 5. Domain module layout (target — first use: auth, Phase 3)
```
server/src/modules/<domain>/
├── <domain>.routes.js      # HTTP only: mount validate(), call controller
├── <domain>.controller.js  # parse → service → ApiResponse; no business logic
├── <domain>.service.js     # business logic, Mongo access, transactions, throws ApiError
└── __tests__/              # colocated tests
```
Mount in `app.js` under `/api/v1/<domain>`. Controllers never touch Mongoose directly; services never touch `req`/`res`.

### 6. Server tests
`server/src/__tests__/` — Vitest + Supertest against `createApp()`; `MongoMemoryReplSet`
(`setup.js`/`helpers.js`) provides an isolated replica-set database per run, supporting multi-document transactions. Add per-module `__tests__` alongside code.

## Shared
- Zod schemas in `shared/src/schemas/`, constants in `shared/src/constants/`; exported via `shared/src/index.js` as `@capacity-connect/shared`.
- Any schema consumed by an API request/response is defined here, once, by both sides.
- Schema test suite colocated in `shared/src/schemas/__tests__/` (e.g. `auth.schemas.test.js`).

## Client
- API access only through `client/src/lib/api-client.js` (axios instance: `withCredentials`,
  in-memory access-token interceptor, 401 → refresh retry, redirect to `/login` on refresh failure).
  Never store access tokens in `localStorage` or `sessionStorage`. Never create ad-hoc axios instances or fetch calls in components.
- Cross-tab coordination: use Web Locks API (`navigator.locks`) with `BroadcastChannel` fallback.
- Reusable UI primitives in `client/src/components/ui/` (`Button.jsx`, `Input.jsx`, `index.js` barrel);
  each component has a colocated `*.test.jsx` (React Testing Library). `cn.js` for class merging.
- Async data via TanStack Query 5; React Router 7 for navigation.

## Last updated
2026-11-16 — Updated for native JavaScript ESM/JSX, ADR-008, ADR-009, and MongoMemoryReplSet.
