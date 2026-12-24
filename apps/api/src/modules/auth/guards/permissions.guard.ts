import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { PERMISSIONS_KEY } from "../decorators/require-permissions.decorator";
import { AuthUserContext } from "../types";

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass()
    ]);

    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{ user: AuthUserContext }>();
    const userPermissions = request.user?.permissions ?? [];

    if (request.user?.globalRole === "SUPER_ADMIN" || request.user?.globalRole === "RESTAURANT_OWNER") {
      return true;
    }

    if (request.user?.globalRole === "MANAGER") {
      return requiredPermissions.every((permission) => permission.startsWith("reservations.") || permission.startsWith("tables.") || permission.startsWith("floor_plans."));
    }

    if (request.user?.globalRole === "FOH") {
      return requiredPermissions.every(
        (permission) =>
          permission.endsWith(".read") || permission === "reservations.create" || permission === "reservations.update"
      );
    }

    return requiredPermissions.every((permission) => userPermissions.includes(permission));
  }
}
