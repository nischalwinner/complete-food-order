import { ForbiddenException } from "@nestjs/common";
import { AuthUserContext } from "../auth/types";

export function assertRestaurantAccess(ctx: AuthUserContext, restaurantId: string): void {
  if (ctx.globalRole !== "SUPER_ADMIN" && !ctx.restaurantIds.includes(restaurantId)) {
    throw new ForbiddenException("Access denied to restaurant");
  }
}

export function webUrl(): string {
  return (process.env.WEB_URL || "http://localhost:3000").replace(/\/+$/, "");
}
