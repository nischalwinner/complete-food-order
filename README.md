# Restaurant Platform Monorepo

## Prerequisites

- Node.js 20+
- pnpm 9+
- Docker and Docker Compose

## Setup

```bash
pnpm install
cp .env.example .env
docker compose up -d
pnpm db:generate
pnpm db:migrate
pnpm db:seed
```

Note: This repository now defaults to MySQL for compatibility with cPanel. If you use MySQL, set `DATABASE_URL` to a MySQL connection string before running migrations. Example:

```bash
export DATABASE_URL="mysql://dbuser:DB_PASS@dbhost:3306/dbname"
```

## Run applications

```bash
# API (NestJS)
pnpm --filter @restaurant-platform/api dev

# Dashboard (Next.js) — landing page available at http://localhost:3000
pnpm --filter @restaurant-platform/dashboard dev

# Mobile (Expo)
pnpm --filter @restaurant-platform/mobile dev
```

## Quality checks

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

## Notes / Remaining large tasks

- Payments: Stripe + terminal integration (planned Stage 7).
- Realtime: WebSocket event contracts and server (planned Stage 6).
- CI/CD: production containerization, cloud pipelines, and test gates.
- Tests: add unit, integration, and e2e tests and wire into CI.
- Observability & security: logging, metrics, alerts, secrets management, rate limiting.

I moved the dashboard's operational homepage to `/dashboard` and added a marketing landing page at `/` in the dashboard app.
