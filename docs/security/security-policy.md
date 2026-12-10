# Security Policy — CAPACITY CONNECT

## Rules (canonical copy in AGENTS.md — do not diverge)
- Authentication and authorization enforced **server-side**; client-supplied roles are never trusted.
- RBAC on every protected route; prevent IDOR and privilege escalation.
- Validate/sanitize all untrusted input at the boundary (Zod, `validate()` middleware). Schemas must be `.strict()`.
- Injection, XSS, CSRF protection; CORS origin-restricted; secure file uploads.
- No secrets in source code or logs; `.env` never read, printed, or committed; secrets only via environment.
- Isolated test databases (`mongodb-memory-server` using `MongoMemoryReplSet` / `MONGODB_TEST_URI`).
- Keep dependencies updated; inspect vulnerabilities before upgrading/downgrading security-relevant packages.

## Secure defaults in place (verified for Phase 3 — ADR-008 & ADR-009)
| Control | Where | Detail |
|---|---|---|
| Security headers | `server/src/middleware/securityHeaders.js` | helmet 8 with strict CSP (`default-src 'self'`, HSTS 1y, `object-src 'none'`, `frame-ancestors 'none'`) |
| CORS | `server/src/app.js` | origin from `CORS_ORIGIN` (default `http://localhost:5173`), `credentials: true`, restricted methods + headers |
| Rate limiting | `server/src/middleware/rateLimiter.js` | `generalLimiter` applied app-wide (skipped in test) |
| Body limits | `server/src/app.js` | JSON/urlencoded capped at 10mb |
| Access token storage | client in-memory | Stored strictly in JavaScript runtime memory (closure/state); `localStorage` usage completely eliminated per ADR-009 |
| Refresh token transport | client `api-client.js` & cookie | httpOnly, secure (production), sameSite: strict cookie scoped to path `/api/v1/auth` |
| CSRF & Origin checks | auth middleware | Strict trusted-Origin verification with Referer fallback on state-changing cookie-authenticated endpoints |
| Refresh security | `RefreshSession` service | SHA-256 token hashing; atomic single-use rotation in MongoDB transaction; no grace period; family revocation on replay |
| Secrets | `.env.example` | documented placeholders only; `server/.env` git-ignored |

## Security agent protocol
1. Authorized environments only: local or staging. **Never** production.
2. Read-only inspection; the security agent **reports findings and stops** — it never auto-fixes.
3. Fixing a finding requires: project-owner approval → primary development agent implements the
   fix + a regression test → finding marked Fixed with the commit reference.

### Scope checklist
Authentication · authorization/RBAC · IDOR · API security · injection · XSS/CSRF ·
file uploads · database access · session/token management · business-logic abuse ·
dependency & secret exposure.

## Finding format (append to `docs/security/security-findings.md`)
- **ID:** `VULN-XXX` (sequential)
- **Severity:** Critical / High / Medium / Low
- **Affected:** file, module, or endpoint
- **Reproduction steps**
- **Evidence** (request/response, code reference, test output)
- **Potential impact**
- **Recommended remediation**
- **Suggested regression test**
- **Status:** Open / Approved / In progress / Fixed (commit) / Accepted risk (owner note)

## Last updated
2026-11-16 — Updated for native JavaScript ESM, ADR-009 in-memory tokens, and atomic session rotation rules.
