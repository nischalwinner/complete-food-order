import { Body, Controller, Delete, Get, Param, Post, Put, Query, Req, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Request } from "express";
import { Roles } from "../auth/decorators/roles.decorator";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { TenantGuard } from "../tenant/guards/tenant.guard";
import { RequireTenantScope } from "../tenant/decorators/tenant-scope.decorator";
import { CreateFloorPlanDto } from "./dto/create-floor-plan.dto";
import { UpdateFloorPlanDto } from "./dto/update-floor-plan.dto";
import { FloorsService } from "./floors.service";
import { UserRole } from "@prisma/client";
import { AuthUserContext } from "../auth/types";

@ApiTags("floors")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, TenantGuard)
@Controller({ path: "floors", version: "1" })
export class FloorsController {
  constructor(private readonly service: FloorsService) {}

  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER, UserRole.MANAGER)
  @Post()
  create(@Req() req: Request, @Body() dto: CreateFloorPlanDto) {
    return this.service.create(req.user as AuthUserContext, dto);
  }

  @Get()
  list(@Req() req: Request, @Query("restaurantId") restaurantId?: string) {
    return this.service.findAll(req.user as AuthUserContext, restaurantId);
  }

  @RequireTenantScope("restaurant")
  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER, UserRole.MANAGER)
  @Get(":floorPlanId")
  get(@Req() req: Request, @Param("floorPlanId") id: string) {
    return this.service.findById(req.user as AuthUserContext, id);
  }

  @RequireTenantScope("restaurant")
  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER, UserRole.MANAGER)
  @Put(":floorPlanId")
  update(@Req() req: Request, @Param("floorPlanId") id: string, @Body() dto: UpdateFloorPlanDto) {
    return this.service.update(req.user as AuthUserContext, id, dto);
  }

  @RequireTenantScope("restaurant")
  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER)
  @Delete(":floorPlanId")
  remove(@Req() req: Request, @Param("floorPlanId") id: string) {
    return this.service.remove(req.user as AuthUserContext, id);
  }
}
