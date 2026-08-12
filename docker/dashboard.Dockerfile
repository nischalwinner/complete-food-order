FROM node:20-alpine AS base
WORKDIR /app
COPY . .
RUN corepack enable && pnpm install --frozen-lockfile
RUN pnpm --filter @restaurant-platform/dashboard build
CMD ["pnpm", "--filter", "@restaurant-platform/dashboard", "start"]
