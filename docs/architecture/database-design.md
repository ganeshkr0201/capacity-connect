# Database Design — CAPACITY CONNECT

**Rule:** Every collection is documented here **when its Mongoose model is implemented** (test-first,
per AGENTS.md). Only implemented, tested models or officially approved architectural contracts are recorded.

## Conventions
- Mongoose schemas in `server/src/models/` (e.g. `user.model.js`, `refreshSession.model.js`).
- One file per collection; export a compiled model.
- Indexes: declare cleanly on the schema; avoid duplicate unique-index declarations (do not combine `index: { unique: true }` on field definition with `schema.index({ field: 1 }, { unique: true })`).
- All timestamps: `timestamps: true` (`createdAt`, `updatedAt`).
- Transaction semantics: multi-document operations (such as atomic refresh session consumption and rotation) execute inside explicit Mongoose sessions (`session.startTransaction()`) on replica sets.
- PII & Secrets: no plaintext passwords (Argon2id hashes only); no plaintext refresh tokens (SHA-256 hashes only); no PII in logs.

## Collections Designed for Phase 3 (ADR-009)

### 1. `users` (Planned - Phase 3)
- **Model file:** `server/src/models/user.model.js`
- **Fields:**
  - `email`: String (lowercase, trimmed, unique index)
  - `passwordHash`: String (Argon2id hash, `select: false` by default)
  - `role`: String enum (`['trainee', 'trainer', 'admin']`)
  - `status`: String enum (`['active', 'pending', 'rejected', 'suspended']`)
  - `name`: String (trimmed)
  - `profile`: Object (organization, bio, etc.)
  - `approvedBy`: ObjectId ref to User (optional)
  - `approvedAt`: Date (optional)
  - `rejectionReason`: String (optional)
- **Indexes:**
  - `{ email: 1 }` (unique, lowercase)
  - `{ role: 1, status: 1 }` (for admin filtering of pending trainers)

### 2. `refreshsessions` (Planned - Phase 3)
- **Model file:** `server/src/models/refreshSession.model.js`
- **Fields:**
  - `userId`: ObjectId ref to User (required, index)
  - `tokenHash`: String (SHA-256 hash of refresh token, required)
  - `jti`: String (UUIDv4 JWT ID, unique index)
  - `familyId`: String (UUIDv4 session family ID, index)
  - `expiresAt`: Date (required, TTL index)
  - `revokedAt`: Date (null if active, timestamp when consumed or revoked)
  - `replacedByJti`: String (jti of replacement token upon rotation)
  - `lastUsedAt`: Date (timestamp of rotation or verification)
  - `userAgent`: String (optional)
  - `ipAddress`: String (optional)
- **Indexes:**
  - `{ jti: 1 }` (unique)
  - `{ familyId: 1 }` (for family-wide revocation on replay detection)
  - `{ userId: 1, revokedAt: 1 }` (for active session lookups and user logout-all)
  - `{ expiresAt: 1 }` (TTL index for automated cleanup)

## Collections Implemented
| Collection | Model file | Indexes | Status |
|---|---|---|---|
| — | — | — | None implemented yet (to be implemented in Task 2+ via TDD) |

## Last updated
2026-11-16 — Updated for native JavaScript ESM, ADR-009 User and RefreshSession models, and transaction support.
