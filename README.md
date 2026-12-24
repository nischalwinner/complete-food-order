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

## Load a restaurant's menu

```bash
# Replaces the menu of the restaurant with this slug by the Taco Paco menu
pnpm --filter @restaurant-platform/database menu:taco-paco demo-restaurant
```

The staff workspace is at `/dashboard`. Guests order at `/r/<slug>` and book at `/r/<slug>/book`.

## Put ordering and booking on a website

Copy the code from Settings, "Add to your website". It loads `/widget.js`, which adds the buttons and opens the guest pages in a popup. See it at `/r/<slug>/widget-preview`. The dashboard and API must be hosted at public HTTPS addresses for it to work on a live site.

## Cards for bigger groups

In Settings, "Ask bigger groups for a card" makes online groups over a set size save a card on Stripe's page before the table is booked. Unfinished bookings release the table after about 35 minutes. Nothing is charged automatically: after a no-show or a late cancellation, a manager can charge the fee from the booking.

This needs `STRIPE_SECRET_KEY`. Without it, no card is asked for and no fee applies. Point a Stripe webhook for `checkout.session.completed` at `<api>/api/v1/stripe/webhook` and set `STRIPE_WEBHOOK_SECRET`, so a card or payment is recorded even if the guest closes the page.

## Quality checks

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

## Notes / Remaining large tasks

- Payments: cash and card-machine payments are recorded by staff; online card payments need the `STRIPE_*` values in `.env`. Direct card-terminal integration is not built.
- Emails need the `SMTP_*` values in `.env`. Until then they are saved but not delivered.
- Realtime: WebSocket event contracts and server (planned Stage 6).
- CI/CD: production containerization, cloud pipelines, and test gates.
- Tests: add unit, integration, and e2e tests and wire into CI.
- Observability & security: logging, metrics, alerts, secrets management, rate limiting.

I moved the dashboard's operational homepage to `/dashboard` and added a marketing landing page at `/` in the dashboard app.
