FROM node:20-alpine AS base
WORKDIR /app
COPY . .
RUN corepack enable && pnpm install --frozen-lockfile
RUN pnpm --filter @restaurant-platform/api build
CMD ["pnpm", "--filter", "@restaurant-platform/api", "start"]
