import { Body, Controller, Delete, Get, Param, Post, Put, Query, Req, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Request } from "express";
import { Roles } from "../auth/decorators/roles.decorator";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { TenantGuard } from "../tenant/guards/tenant.guard";
import { RequireTenantScope } from "../tenant/decorators/tenant-scope.decorator";
import { CreateTableDto } from "./dto/create-table.dto";
import { UpdateTableDto } from "./dto/update-table.dto";
import { UpdateTableStatusDto } from "./dto/update-table-status.dto";
import { TablesService } from "./tables.service";
import { UserRole } from "@prisma/client";
import { AuthUserContext } from "../auth/types";

@ApiTags("tables")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, TenantGuard)
@Controller({ path: "tables", version: "1" })
export class TablesController {
  constructor(private readonly service: TablesService) {}

  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER, UserRole.MANAGER, UserRole.FOH, UserRole.KITCHEN)
  @Post()
  create(@Req() req: Request, @Body() dto: CreateTableDto) {
    return this.service.create(req.user as AuthUserContext, dto);
  }

  @Get()
  list(@Req() req: Request, @Query("restaurantId") restaurantId?: string) {
    return this.service.findAll(req.user as AuthUserContext, restaurantId);
  }

  @RequireTenantScope("restaurant")
  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER, UserRole.MANAGER, UserRole.FOH, UserRole.KITCHEN)
  @Get(":tableId")
  get(@Req() req: Request, @Param("tableId") id: string) {
    return this.service.findById(req.user as AuthUserContext, id);
  }

  @RequireTenantScope("restaurant")
  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER, UserRole.MANAGER, UserRole.FOH, UserRole.KITCHEN)
  @Put(":tableId")
  update(@Req() req: Request, @Param("tableId") id: string, @Body() dto: UpdateTableDto) {
    return this.service.update(req.user as AuthUserContext, id, dto);
  }

  @RequireTenantScope("restaurant")
  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER, UserRole.MANAGER)
  @Delete(":tableId")
  remove(@Req() req: Request, @Param("tableId") id: string) {
    return this.service.remove(req.user as AuthUserContext, id);
  }

  @RequireTenantScope("restaurant")
  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER, UserRole.MANAGER, UserRole.FOH, UserRole.KITCHEN)
  @Put(":tableId/status")
  updateStatus(
    @Req() req: Request,
    @Param("tableId") id: string,
    @Body() body: UpdateTableStatusDto
  ) {
    return this.service.updateStatus(req.user as AuthUserContext, id, body.status);
  }
}
