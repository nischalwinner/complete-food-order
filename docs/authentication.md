# Authentication

JWT access and refresh token flow is implemented in the API `auth` module.

- Access token: bearer token for protected endpoints
- Refresh token: rotation implemented through `RefreshToken` table
- Password hashing: Argon2
- Role checks: `Roles` decorator + `RolesGuard`
- Tenant checks: `RequireTenantScope` decorator + `TenantGuard`
