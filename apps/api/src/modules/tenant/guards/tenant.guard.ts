import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { UserRole } from "@prisma/client";
import { AuthUserContext } from "../../auth/types";
import { TENANT_SCOPE_KEY, TenantScope } from "../decorators/tenant-scope.decorator";

@Injectable()
export class TenantGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const scope = this.reflector.getAllAndOverride<TenantScope>(TENANT_SCOPE_KEY, [
      context.getHandler(),
      context.getClass()
    ]);
    if (!scope) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{
      user: AuthUserContext;
      params: Record<string, string>;
      query: Record<string, string>;
      headers: Record<string, string>;
    }>();

    const user = request.user;
    if (user.globalRole === UserRole.SUPER_ADMIN) {
      return true;
    }

    if (scope === "restaurant") {
      const restaurantId = request.params.restaurantId ?? request.query.restaurantId;
      if (!restaurantId || !user.restaurantIds.includes(restaurantId)) {
        throw new ForbiddenException("Access to restaurant is denied.");
      }
    }

    if (scope === "branch") {
      const branchId = request.params.branchId ?? request.query.branchId;
      if (!branchId || !user.branchIds.includes(branchId)) {
        throw new ForbiddenException("Access to branch is denied.");
      }
    }

    return true;
  }
}
