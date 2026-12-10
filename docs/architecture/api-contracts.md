# API Contracts — CAPACITY CONNECT

**Rule:** The contract for every endpoint is written here **before** implementation (enables
parallel frontend/backend work). Contract changes require an ADR.

## Response Envelope (verified against `server/src/utils/ApiResponse.js` and `app.js`)
- Success: `{ "success": true, "data": T, "meta"?: { page, limit, total, totalPages } }`
- Error: `{ "success": false, "error": { "code": string, "message": string } }`

## Implemented Endpoints
| Method | Path | Auth / Role | Request | Response | Errors |
|---|---|---|---|---|---|
| GET | `/api/v1/health` | public | — | `200 { success: true, data: { status: 'healthy', timestamp, environment } }` | — |
| GET | `/api/health` | public | — | `200 { success: true, data: { status: 'healthy', timestamp, environment } }` (backward-compatible fallback) | — |
| — | any unmatched route | — | — | `404 { success: false, error: { code: 'NOT_FOUND', message: 'The requested resource does not exist' } }` | — |

*(Health is currently defined inline in `server/src/app.js`.)*

## Defined for Phase 3 (ADR-009)
| Method | Path | Auth / Role | Request (Zod schema in `shared/`) | Response | Errors | Status |
|---|---|---|---|---|---|---|
| POST | `/api/v1/auth/register` | Public | `registerSchema.strict()` (`email`, `password`, `name`, `role: 'trainee'\|'trainer'`) | `201 { success: true, data: { id, email, role, status } }` | `400 VALIDATION_ERROR`, `409 CONFLICT` | Designed |
| POST | `/api/v1/auth/login` | Public | `loginSchema.strict()` (`email`, `password`) | `200 { success: true, data: { user: { id, email, role, status }, accessToken } }` + `Set-Cookie: refreshToken` | `400 VALIDATION_ERROR`, `401 UNAUTHORIZED` (invalid creds or pending/rejected status) | Designed |
| POST | `/api/v1/auth/refresh` | Cookie (`refreshToken`) | — (via HTTP-only cookie) | `200 { success: true, data: { accessToken } }` + `Set-Cookie: refreshToken` (rotated) | `401 UNAUTHORIZED` (missing, expired, or revoked token) | Designed |
| POST | `/api/v1/auth/logout` | Cookie (`refreshToken`) | — (via HTTP-only cookie) | `200 { success: true, data: { message: 'Logged out successfully' } }` + Cleared cookie | `200` (idempotent) | Designed |
| POST | `/api/v1/auth/logout-all` | Bearer Access Token | — | `200 { success: true, data: { message: 'All sessions logged out' } }` + Cleared cookie | `401 UNAUTHORIZED` | Designed |
| GET | `/api/v1/auth/me` | Bearer Access Token | — | `200 { success: true, data: { user: { id, email, role, status, name } } }` | `401 UNAUTHORIZED` | Designed |
| GET | `/api/v1/admin/trainers/pending` | Admin | Query params (`page`, `limit`) | `200 { success: true, data: [ { id, email, name, status, createdAt } ], meta }` | `401 UNAUTHORIZED`, `403 FORBIDDEN` | Designed |
| PATCH | `/api/v1/admin/trainers/:id/status` | Admin | `statusUpdateSchema.strict()` (`status: 'active'\|'rejected'`, optional `reason`) | `200 { success: true, data: { id, email, status, approvedAt } }` | `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOT_FOUND` | Designed |

## Resolved Decisions
- **API prefix/versioning (ADR-007):** Primary feature routes are versioned under `/api/v1`. `GET /api/health` remains supported as a backward-compatible alias alongside `GET /api/v1/health`.
- **Phase 3 Auth Contracts (ADR-009):** Refresh token cookies set with `Path=/api/v1/auth`, `SameSite=Strict`, `HttpOnly`, `Secure` (in production). Access tokens sent in response body and held in client memory only.

## Last updated
2026-11-16 — Updated for native JavaScript ESM, ADR-008, and ADR-009 Phase 3 endpoint contracts.
