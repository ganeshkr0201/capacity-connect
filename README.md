# CAPACITY CONNECT

> Digital Capacity Building & Competency-Based Learning Management Portal  
> **Problem Statement:** SIH26075 | **Theme:** Smart Education

---

## 1. Project Overview

**Capacity Connect** is a centralized, secure, and responsive digital capacity-building and competency-based learning management platform designed for organizational training, competency development, and skill-gap mitigation.

### Current Implementation Status
The project has completed its **foundation architecture and JavaScript standardization** (Phases 1 & 2):
- **Monorepo Foundation:** Express 5 backend with dual health check endpoints (`/api/v1/health` and `/api/health`), Helmet security headers, rate limiting, centralized error handling, and React 19 client shell with TanStack Query and UI primitives.
- **Contract & Validation Layer:** Shared Zod validation schemas (authentication, courses, user profiles) and shared JavaScript constants for roles and statuses.
- **Test Harness:** 39 automated tests (9 shared schemas, 15 server endpoints/errors, 15 client UI components) passing with in-memory MongoDB and Vitest.

Features such as active user authentication, role-based authorization, course management, multimedia resource storage, automated assessments, competency-gap analysis, and AI recommendations are architectural specifications planned for subsequent roadmap phases.

---

## 2. Technical Stack

The monorepo is built on native modern **JavaScript (ES6+ ESM and React 19 JSX)**:

| Layer | Package / Technology | Version | Description |
|---|---|---|---|
| **Frontend** | React | `^19.1.0` | React 19 UI component framework |
| | React DOM | `^19.1.0` | React DOM renderer |
| | Vite | `^6.3.0` | Modern frontend build tooling and dev server |
| | Tailwind CSS | `^4.1.0` | Utility-first CSS styling (with `@tailwindcss/vite`) |
| | React Router | `^7.5.0` | Declarative client-side routing |
| | TanStack Query | `^5.75.0` | Server-state management and query caching |
| | Axios | `^1.7.0` | HTTP client with token refresh interceptor |
| | React Hook Form | `^7.54.0` | Form state management |
| | Zod | `^3.24.0` | Client and shared schema validation |
| **Backend** | Express | `^5.1.0` | Express 5 RESTful HTTP application framework |
| | Mongoose | `^8.12.0` | MongoDB object modeling and document schemas |
| | Argon2 | `^0.41.0` | Argon2id password hashing (installed dependency for planned Phase 3 authentication) |
| | jsonwebtoken | `^9.0.2` | JWT access and refresh token signing (installed dependency for planned Phase 3 authentication) |
| | Helmet | `^8.1.0` | HTTP security headers configuration |
| | CORS | `^2.8.5` | Origin-restricted Cross-Origin Resource Sharing |
| | express-rate-limit | `^7.5.0` | IP-based request rate limiting |
| | Winston | `^3.17.0` | Structured JSON logging |
| | Multer | `^1.4.5-lts.1` | Multipart form data and file upload handler (installed dependency for planned Phase 4 file uploads) |
| **Testing** | Vitest | `^3.0.0` | Monorepo test runner across all workspaces |
| | Supertest | `^7.1.0` | HTTP assertion library for Express API testing |
| | React Testing Library | `^16.3.0` | React component testing utilities |
| | mongodb-memory-server | `^10.4.0` | Isolated in-memory MongoDB instance for testing |
| **Monorepo** | npm workspaces | — | Multi-package workspace (`shared`, `server`, `client`) |
| **CI/CD** | GitHub Actions | — | Automated build and test pipeline (no lint step) |

---

## 3. Monorepo Architecture

```text
capacity-connect/
├── client/              # React 19 frontend application
│   ├── src/             # Components, hooks, lib (api-client), styles
│   ├── vite.config.js   # Vite build configuration with @ and @shared aliases
│   └── vitest.config.js # Client component test configuration (jsdom)
├── server/              # Express 5 backend API
│   ├── src/             # Express app, config, middleware, utils
│   └── vitest.config.js # Server integration test configuration (Node.js)
├── shared/              # Shared business logic and contracts
│   ├── src/constants/   # Roles and status definitions (shared JavaScript constants)
│   ├── src/schemas/     # Zod runtime validation schemas
│   └── src/types/       # JSDoc type definitions
├── docs/                # Architecture, API contracts, security & test docs
├── .github/workflows/   # CI workflow pipeline
└── docker-compose.yml   # Local development MongoDB service
```

---

## 4. Getting Started

### Prerequisites
- **Node.js**: `≥ 20.0.0`
- **npm**: `≥ 10.0.0`
- **MongoDB**: `7.0+` (local instance or via Docker)

### Installation & Environment Setup

1. **Clone the authoritative repository:**
   ```bash
   git clone https://github.com/ganeshkr0201/capacity-connect.git
   cd capacity-connect
   ```

2. **Install monorepo dependencies:**
   ```bash
   npm install
   ```

3. **Supply Environment Variables:**
   The backend environment manager (`server/src/config/environment.js`) validates `process.env` directly using Zod and does not use an automatic `dotenv` loader. Copying `.env.example` provides a reference template:
   ```bash
   cp .env.example server/.env
   ```
   **Important:** Copying `.env.example` alone does not supply variables to the process. You must provide required environment variables to the Node.js process at runtime (e.g. using Node 20's `--env-file=server/.env`, shell exports, or container environment definitions):
   - `NODE_ENV`: `development` | `production` | `test`
   - `PORT`: Server port (default: `5001`)
   - `MONGODB_URI`: MongoDB connection string (e.g., `mongodb://localhost:27017/capacity-connect` or Atlas SRV URI)
   - `JWT_ACCESS_SECRET`: Secret key for access tokens (≥32 characters)
   - `JWT_REFRESH_SECRET`: Secret key for refresh tokens (≥32 characters)
   - `CORS_ORIGIN`: Allowed client origin (default: `http://localhost:5173`)

4. **Start local database (optional Docker service):**
   ```bash
   docker compose up -d
   ```

5. **Start development servers:**
   ```bash
   npm run dev
   ```
   - Server runs at: `http://localhost:5001` (`http://localhost:5001/api/v1/health`)
   - Client runs at: `http://localhost:5173`

---

## 5. Available Scripts

All scripts are executed from the repository root using npm workspaces:

| Command | Action |
|---|---|
| `npm run dev` | Concurrently runs `server` (`node --env-file=.env --watch`) and `client` (`vite`) development servers |
| `npm run dev:server` | Starts backend server in watch mode with native env loading (`node --env-file=.env --watch src/server.js`) |
| `npm run dev:client` | Starts client development server via Vite (`vite`) |
| `npm run build` | Builds the client production bundle via Vite (`npm run build --workspace=client`) |
| `npm run build:client` | Builds the client production bundle via Vite (`vite build`) |
| `npm run build:server` | Prints `"No build required for server"` (Node.js executes ES modules directly) |
| `npm run build:shared` | Prints `"No build required for shared"` (pure ES modules exported directly) |
| `npm test` | Runs the full test suite sequentially across `shared`, `server`, and `client` (39 tests) |
| `npm run test:shared` | Runs Zod schema validation tests in `shared` (9 tests) |
| `npm run test:server` | Runs Express API and unit tests in `server` with in-memory replica set (15 tests) |
| `npm run test:client` | Runs React component tests in `client` using jsdom (15 tests) |
| `npm run test:coverage` | Generates v8 coverage reports across `server` and `client` |
| `npm run lint` | *Note:* References `eslint src/`, but ESLint is not currently installed as a workspace dependency (tracked technical debt). This command is not functional until ESLint is configured. |
| `npm run clean` | Deletes `node_modules` across workspaces, `server/dist`, and `client/dist` |

---

## 6. Deployment

### Build & Output
- **Build command:** `npm run build` (runs `vite build` inside `client/`)
- **Output directory:** `client/dist`
- **Backend start command:** `npm run start --workspace=server` (`node src/server.js`)

### Required Environment Variables
- **Client (`client/.env` / build-time `VITE_*`):**
  - `VITE_API_URL` — API base path (recommended: `/api/v1` when served behind the same origin/reverse proxy)
  - `VITE_APP_NAME`, `VITE_APP_SHORT_NAME`, `VITE_APP_TAGLINE`, `VITE_SUPPORT_EMAIL`, `VITE_GITHUB_URL` — optional public branding metadata (see `client/.env.example`)
- **Server (`server/.env` / runtime):**
  - `NODE_ENV=production`
  - `PORT` (e.g. `5001`)
  - `MONGODB_URI` — MongoDB Atlas SRV URI or replica set URI (transactions require a replica set)
  - `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET` — distinct random secrets (minimum 32 characters)
  - `CORS_ORIGIN` — exact production origin(s), e.g. `https://portal.example.com` (`localhost` and `127.0.0.1` are rejected in production by `environment.js` and `verifyOrigin.js`)

### Cookie & Same-Origin Proxy Requirement
The refresh token cookie (`refreshToken`) is set by `server/src/services/token.service.js` with:
- `httpOnly: true`
- `secure: true` (when `NODE_ENV=production`)
- `sameSite: 'strict'`
- `path: '/api/v1/auth'`
- No `domain` attribute (host-only cookie)

Because `sameSite: 'strict'` is enforced, **the frontend (`client/dist`) and backend API (`/api/v1/*`) must share the same origin or be served behind a single reverse proxy** (so `/api` and `/socket.io` proxy to the Express/Socket.IO server and all other paths serve `client/dist`).

### WebSocket / Real-Time Live Chat (Render / Vercel / Nginx)
- **Nginx:** Proxy `/socket.io/` with `Upgrade` and `Connection "upgrade"` headers to port `5001` so Socket.IO WebSockets upgrade cleanly.
- **Render + Vercel:** If hosting the backend on Render (supports WebSockets natively) and the frontend on Vercel, either route `/api/*` and `/socket.io/*` through a single reverse proxy/custom domain or set `CORS_ORIGIN` on the backend to your exact frontend origin and `VITE_API_URL` on the frontend to your backend `/api/v1` URL (note: `sameSite: 'strict'` refresh cookies require same-site/reverse-proxy alignment).
- **Livestream Embeds:** Only **Unlisted** (or Public) YouTube livestreams/videos can be embedded in-portal via `<iframe>`; **Private** YouTube streams cannot be embedded for trainees. Google Meet links open externally via `target="_blank" rel="noopener noreferrer"`.

### SPA Fallback Rewrite Rules (React Router)
**Nginx:**
```nginx
location /api/ {
  proxy_pass http://127.0.0.1:5001;
  proxy_set_header Host $host;
  proxy_set_header Origin $http_origin;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  proxy_set_header X-Forwarded-Proto $scheme;
}

location / {
  root /var/www/capacity-connect/client/dist;
  try_files $uri $uri/ /index.html;
}
```

**Netlify (`_redirects` in `client/public/_redirects`):**
```text
/api/*  https://your-api-proxy.example.com/api/:splat  200
/*      /index.html                                   200
```

**Vercel (`vercel.json`):**
```json
{
  "rewrites": [
    { "source": "/api/(.*)", "destination": "https://your-api-proxy.example.com/api/$1" },
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

---

## 7. Continuous Integration (CI/CD)

The GitHub Actions workflow (`.github/workflows/ci.yml`) runs on pushes and pull requests to `main` and `master`:
1. Checks out repository and provisions Node.js 20 with npm cache.
2. Spawns an ephemeral `mongo:7` container service on port 27017.
3. Installs dependencies via `npm ci`.
4. Executes `npm run build:shared`.
5. Executes `npm run lint`.
6. Runs server test suite (`npm run test:server`) connected to the MongoDB service.
7. Runs client test suite (`npm run test:client`).
8. Executes server and client build commands (`npm run build:server`, `npm run build:client`).

---

## 7. User Roles & Planned Access Model

| Role | Planned Scope & Permissions |
|---|---|
| **Trainee** | Profile management, course discovery & enrollment, multimedia learning access, assessment submissions, explainable competency-gap feedback |
| **Trainer** | Course and syllabus authoring, multimedia resource uploads, question bank management, learner progress tracking and assessment grading |
| **Admin** | User registration approval, role assignment, platform configuration, audit logging, system-wide analytics |

---

## 8. Project Roadmap

- [x] **Phase 1: Architecture Planning & Domain Contracts** (Approved & Completed)
- [x] **Phase 2: Monorepo Foundation & Dual Health Check Endpoints** (Express 5, React 19, MongoDB Memory Server, Vitest)
- [x] **JavaScript Standardization Migration** (100% native ESM, 39/39 passing tests, zero TypeScript tooling)
- [x] **Phase 3: Authentication & Role-Based Access Control** (JWT token issuance, Argon2id hashing, refresh cookie rotation, user registration approvals, Resend OTP & password reset)
- [x] **Phase 4: Course Management & Resource Repository** (Curriculum schemas, multimedia uploads with Multer, enrollment models, Range video streaming, recorded lectures & comments)
- [x] **Phase 5: Competency Assessments & Gap Analysis Engine** (Assessment scoring, multi-question builder, explainable competency recommendations)
- [x] **Phase 6: Live Portal & Real-Time Chat** (Unlisted YouTube `<iframe>` livestreaming, Google Meet external launch, Socket.IO live chat)
- [x] **Phase 7: Quality, ESLint & Deployment Readiness** (Workspace ESLint 9, CI lint step, Vercel SPA config, 288/288 automated tests)

---

## 9. Authoritative Repository

- **Authoritative Repository**: [https://github.com/ganeshkr0201/capacity-connect](https://github.com/ganeshkr0201/capacity-connect)
- **Integration Branch**: `main`
- **Contribution Policy**: Pushes must be made exclusively to the `github` remote (`https://github.com/ganeshkr0201/capacity-connect.git`). The local `origin` fork remote must remain untouched.

---

## 10. License

This project is licensed under the [MIT License](LICENSE).
