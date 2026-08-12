import { Controller, Get, Param, Req, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Request } from "express";
import { UserRole } from "@prisma/client";
import { Roles } from "../auth/decorators/roles.decorator";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { RequireTenantScope } from "../tenant/decorators/tenant-scope.decorator";
import { TenantGuard } from "../tenant/guards/tenant.guard";
import { UsersService } from "./users.service";

@ApiTags("users")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, TenantGuard)
@Controller({ path: "users", version: "1" })
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get("me")
  me(@Req() request: Request) {
    return request.user;
  }

  @Roles(UserRole.SUPER_ADMIN)
  @Get(":id")
  byId(@Param("id") id: string) {
    return this.usersService.findById(id);
  }

  @Roles(UserRole.RESTAURANT_OWNER, UserRole.MANAGER)
  @RequireTenantScope("restaurant")
  @Get("restaurant/:restaurantId/preview")
  restaurantPreview(@Req() request: Request) {
    return request.user;
  }
}
