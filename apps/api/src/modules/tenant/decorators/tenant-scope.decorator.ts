import { SetMetadata } from "@nestjs/common";

export type TenantScope = "restaurant" | "branch";

export const TENANT_SCOPE_KEY = "tenant_scope";
export const RequireTenantScope = (scope: TenantScope) => SetMetadata(TENANT_SCOPE_KEY, scope);
