import { Body, Controller, Delete, Get, Param, Post, Put, Req, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Request } from "express";
import { Roles } from "../auth/decorators/roles.decorator";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { TenantGuard } from "../tenant/guards/tenant.guard";
import { InviteStaffDto } from "./dto/invite-staff.dto";
import { AuthUserContext } from "../auth/types";
import { UpdateStaffDto } from "./dto/update-staff.dto";
import { StaffService } from "./staff.service";
import { UserRole } from "@prisma/client";

@ApiTags("staff")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, TenantGuard)
@Controller({ path: "staff", version: "1" })
export class StaffController {
  constructor(private readonly service: StaffService) {}

  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER, UserRole.MANAGER)
  @Post(":restaurantId/invite")
  invite(@Req() req: Request, @Param("restaurantId") restaurantId: string, @Body() dto: InviteStaffDto) {
    return this.service.invite(req.user as AuthUserContext, restaurantId, dto);
  }

  @Get()
  list(@Req() req: Request) {
    return this.service.list(req.user as AuthUserContext);
  }

  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER, UserRole.MANAGER)
  @Get(":id")
  get(@Req() req: Request, @Param("id") id: string) {
    return this.service.findById(req.user as AuthUserContext, id);
  }

  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER)
  @Put(":id")
  update(@Req() req: Request, @Param("id") id: string, @Body() dto: UpdateStaffDto) {
    return this.service.update(req.user as AuthUserContext, id, dto);
  }

  @Roles(UserRole.SUPER_ADMIN)
  @Delete(":id")
  remove(@Req() req: Request, @Param("id") id: string) {
    return this.service.remove(req.user as AuthUserContext, id);
  }
}
