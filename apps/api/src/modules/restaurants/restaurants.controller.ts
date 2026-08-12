import { Body, Controller, Delete, Get, Param, Post, Put, Req, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Request } from "express";
import { Roles } from "../auth/decorators/roles.decorator";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { TenantGuard } from "../tenant/guards/tenant.guard";
import { RequireTenantScope } from "../tenant/decorators/tenant-scope.decorator";
import { CreateRestaurantDto } from "./dto/create-restaurant.dto";
import { UpdateRestaurantDto } from "./dto/update-restaurant.dto";
import { RestaurantsService } from "./restaurants.service";
import { UserRole } from "@prisma/client";
import { AuthUserContext } from "../auth/types";

@ApiTags("restaurants")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, TenantGuard)
@Controller({ path: "restaurants", version: "1" })
export class RestaurantsController {
  constructor(private readonly service: RestaurantsService) {}

  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER)
  @Post()
  create(@Req() req: Request, @Body() dto: CreateRestaurantDto) {
    // req.user is AuthUserContext provided by JwtStrategy
    return this.service.create(req.user as AuthUserContext, dto);
  }

  @Get()
  list(@Req() req: Request) {
    return this.service.findAll(req.user as AuthUserContext);
  }

  @RequireTenantScope("restaurant")
  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER, UserRole.MANAGER)
  @Get(":restaurantId")
  get(@Req() req: Request, @Param("restaurantId") id: string) {
    return this.service.findById(req.user as AuthUserContext, id);
  }

  @RequireTenantScope("restaurant")
  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER)
  @Put(":restaurantId")
  update(@Req() req: Request, @Param("restaurantId") id: string, @Body() dto: UpdateRestaurantDto) {
    return this.service.update(req.user as AuthUserContext, id, dto);
  }

  @RequireTenantScope("restaurant")
  @Roles(UserRole.SUPER_ADMIN)
  @Delete(":restaurantId")
  remove(@Req() req: Request, @Param("restaurantId") id: string) {
    return this.service.remove(req.user as AuthUserContext, id);
  }
}
