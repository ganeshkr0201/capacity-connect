# Capacity Connect

Digital Capacity Building & Competency-Based Learning Management Portal (SIH26075).

A MERN monorepo:

- `shared/` — shared contracts, constants, and schemas
- `server/` — Express + MongoDB API
- `client/` — React (Vite) frontend (added in a later stage)

## Getting started

```bash
npm install
docker compose up -d        # local MongoDB replica set + Redis
cp .env.example server/.env  # then edit values
npm run dev:server
```

Health check: `GET http://localhost:5001/api/v1/health`
