Production checklist — Restaurant Platform

1) Database
- Ensure MySQL is running and a database named `restaurant` exists.
- (Recommended) Create a dedicated DB user and grant privileges:

  -- Run in MySQL client as root:
  CREATE DATABASE IF NOT EXISTS restaurant;
  CREATE USER IF NOT EXISTS 'restaurant_user'@'127.0.0.1' IDENTIFIED BY 'change_me';
  GRANT ALL PRIVILEGES ON restaurant.* TO 'restaurant_user'@'127.0.0.1';
  FLUSH PRIVILEGES;

2) Environment
- Set `DATABASE_URL` in repository root `.env` (or your host env):

  DATABASE_URL="mysql://restaurant_user:change_me@127.0.0.1:3306/restaurant"

3) Apply migrations & seed (from repo root)

```bash
pnpm --filter @restaurant-platform/database prisma:generate
pnpm --filter @restaurant-platform/database prisma:migrate
pnpm --filter @restaurant-platform/database prisma:seed
```

4) Build and run (production)

```bash
pnpm --filter @restaurant-platform/api build
pnpm --filter @restaurant-platform/dashboard build
pnpm --filter @restaurant-platform/api start
pnpm --filter @restaurant-platform/dashboard start
```

5) Health checks

API: GET http://127.0.0.1:4000/api/v1/health  → { status: "ok", database: "connected" }
Dashboard: GET http://127.0.0.1:3000/ → landing page

6) Notes
- I created a legacy placeholder migration file to preserve migration history; a proper MySQL migration was generated (`20260812220629_init`).
- Use a non-root DB user for production and rotate credentials after setup.

7) Process manager (pm2)

- Example: use the included `ecosystem.config.js` to run both services under pm2.

  ```bash
  # Install pm2 globally if not present
  npm install -g pm2

  # Start both apps
  pm2 start ecosystem.config.js

  # View status
  pm2 status

  # Stop / restart
  pm2 stop ecosystem.config.js
  pm2 restart ecosystem.config.js
  ```

8) Archive note

- The original Postgres-specific migration was archived to `packages/database/prisma/migrations/legacy_20260811212128_init.sql` for reference.

