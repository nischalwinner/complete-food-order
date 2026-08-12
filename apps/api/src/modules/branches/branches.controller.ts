import { Body, Controller, Delete, Get, Param, Post, Put, Req, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Request } from "express";
import { Roles } from "../auth/decorators/roles.decorator";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { TenantGuard } from "../tenant/guards/tenant.guard";
import { RequireTenantScope } from "../tenant/decorators/tenant-scope.decorator";
import { CreateBranchDto } from "./dto/create-branch.dto";
import { UpdateBranchDto } from "./dto/update-branch.dto";
import { BranchesService } from "./branches.service";
import { UserRole } from "@prisma/client";
import { AuthUserContext } from "../auth/types";

@ApiTags("branches")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, TenantGuard)
@Controller({ path: "branches", version: "1" })
export class BranchesController {
  constructor(private readonly service: BranchesService) {}

  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER, UserRole.MANAGER)
  @Post(":restaurantId")
  create(@Req() req: Request, @Param("restaurantId") restaurantId: string, @Body() dto: CreateBranchDto) {
    return this.service.create(req.user as AuthUserContext, restaurantId, dto);
  }

  @Get()
  list(@Req() req: Request) {
    return this.service.findAll(req.user as AuthUserContext);
  }

  @RequireTenantScope("branch")
  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER, UserRole.MANAGER)
  @Get(":branchId")
  get(@Req() req: Request, @Param("branchId") id: string) {
    return this.service.findById(req.user as AuthUserContext, id);
  }

  @RequireTenantScope("branch")
  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER)
  @Put(":branchId")
  update(@Req() req: Request, @Param("branchId") id: string, @Body() dto: UpdateBranchDto) {
    return this.service.update(req.user as AuthUserContext, id, dto);
  }

  @RequireTenantScope("branch")
  @Roles(UserRole.SUPER_ADMIN)
  @Delete(":branchId")
  remove(@Req() req: Request, @Param("branchId") id: string) {
    return this.service.remove(req.user as AuthUserContext, id);
  }
}
