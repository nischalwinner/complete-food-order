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

## Run applications

```bash
pnpm --filter @restaurant-platform/api dev
pnpm --filter @restaurant-platform/dashboard dev
pnpm --filter @restaurant-platform/mobile dev
```

## Quality checks

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```
