# Database

Primary database has been switched to MySQL for broader cPanel compatibility. Prisma models are in `packages/database/prisma/schema.prisma`.

Migration notes:
- Existing SQL migrations in `packages/database/prisma/migrations` were generated for PostgreSQL and have been removed.
- After you provide a MySQL `DATABASE_URL` (see below), recreate migrations and apply them:

  1. Set `DATABASE_URL` to your MySQL connection (example):

	  ```bash
	  DATABASE_URL="mysql://dbuser:DB_PASS@dbhost:3306/dbname"
	  ```

  2. Generate Prisma client and create a new migration:

	  ```bash
	  pnpm --filter @restaurant-platform/database prisma:generate
	  pnpm --filter @restaurant-platform/database prisma:migrate
	  pnpm --filter @restaurant-platform/database prisma:seed
	  ```

Notes:
- PostgreSQL array types (e.g., `TEXT[]`) were converted to `Json` in the Prisma schema (`allergens`, `tags`, and permissions fields). Seed and DTOs use JavaScript arrays which Prisma will store as JSON in MySQL.
- If your cPanel only offers MySQL, this setup is compatible. If you prefer a managed Postgres (Neon/Supabase), revert `provider` in `schema.prisma` to `postgresql` and regenerate migrations.

Current Stage 1 models:
- User
- Restaurant
- Branch
- RestaurantStaff
- RefreshToken
- AuditLog
