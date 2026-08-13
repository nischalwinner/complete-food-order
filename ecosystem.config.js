module.exports = {
  apps: [
    {
      name: 'restaurant-api',
      cwd: 'apps/api',
      script: 'pnpm',
      args: '--filter @restaurant-platform/api start',
      env: {
        NODE_ENV: 'production'
      }
    },
    {
      name: 'restaurant-dashboard',
      cwd: 'apps/dashboard',
      script: 'pnpm',
      args: '--filter @restaurant-platform/dashboard start',
      env: {
        NODE_ENV: 'production'
      }
    }
  ]
};
