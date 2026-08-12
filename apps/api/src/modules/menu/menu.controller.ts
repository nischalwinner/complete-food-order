import { Body, Controller, Delete, Get, Param, Post, Put, Req, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Request } from "express";
import { Roles } from "../auth/decorators/roles.decorator";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { AuthUserContext } from "../auth/types";
import { TenantGuard } from "../tenant/guards/tenant.guard";
import { RequireTenantScope } from "../tenant/decorators/tenant-scope.decorator";
import { CreateMenuCategoryDto } from "./dto/create-menu-category.dto";
import { CreateMenuItemDto } from "./dto/create-menu-item.dto";
import { CreateMenuModifierDto } from "./dto/create-menu-modifier.dto";
import { UpdateMenuCategoryDto } from "./dto/update-menu-category.dto";
import { UpdateMenuItemDto } from "./dto/update-menu-item.dto";
import { UpdateMenuModifierDto } from "./dto/update-menu-modifier.dto";
import { MenuService } from "./menu.service";
import { UserRole } from "@prisma/client";

@ApiTags("menu")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, TenantGuard)
@Controller({ path: "menu", version: "1" })
export class MenuController {
  constructor(private readonly service: MenuService) {}

  @RequireTenantScope("restaurant")
  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER, UserRole.MANAGER)
  @Post("categories/:restaurantId")
  createCategory(@Req() req: Request, @Param("restaurantId") restaurantId: string, @Body() dto: CreateMenuCategoryDto) {
    return this.service.createCategory(req.user as AuthUserContext, restaurantId, dto);
  }

  @RequireTenantScope("restaurant")
  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER, UserRole.MANAGER, UserRole.FOH, UserRole.KITCHEN)
  @Get("categories/:restaurantId")
  listCategories(@Req() req: Request, @Param("restaurantId") restaurantId: string) {
    return this.service.findCategories(req.user as AuthUserContext, restaurantId);
  }

  @RequireTenantScope("restaurant")
  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER, UserRole.MANAGER, UserRole.FOH, UserRole.KITCHEN)
  @Get("categories/:restaurantId/:categoryId")
  getCategory(@Req() req: Request, @Param("restaurantId") restaurantId: string, @Param("categoryId") categoryId: string) {
    return this.service.findCategoryById(req.user as AuthUserContext, restaurantId, categoryId);
  }

  @RequireTenantScope("restaurant")
  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER, UserRole.MANAGER)
  @Put("categories/:restaurantId/:categoryId")
  updateCategory(@Req() req: Request, @Param("restaurantId") restaurantId: string, @Param("categoryId") categoryId: string, @Body() dto: UpdateMenuCategoryDto) {
    return this.service.updateCategory(req.user as AuthUserContext, restaurantId, categoryId, dto);
  }

  @RequireTenantScope("restaurant")
  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER)
  @Delete("categories/:restaurantId/:categoryId")
  removeCategory(@Req() req: Request, @Param("restaurantId") restaurantId: string, @Param("categoryId") categoryId: string) {
    return this.service.removeCategory(req.user as AuthUserContext, restaurantId, categoryId);
  }

  @RequireTenantScope("restaurant")
  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER, UserRole.MANAGER)
  @Post("items/:restaurantId")
  createItem(@Req() req: Request, @Param("restaurantId") restaurantId: string, @Body() dto: CreateMenuItemDto) {
    return this.service.createItem(req.user as AuthUserContext, restaurantId, dto);
  }

  @RequireTenantScope("restaurant")
  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER, UserRole.MANAGER, UserRole.FOH, UserRole.KITCHEN)
  @Get("items/:restaurantId")
  listItems(@Req() req: Request, @Param("restaurantId") restaurantId: string) {
    return this.service.findItems(req.user as AuthUserContext, restaurantId);
  }

  @RequireTenantScope("restaurant")
  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER, UserRole.MANAGER, UserRole.FOH, UserRole.KITCHEN)
  @Get("items/:restaurantId/:itemId")
  getItem(@Req() req: Request, @Param("restaurantId") restaurantId: string, @Param("itemId") itemId: string) {
    return this.service.findItemById(req.user as AuthUserContext, restaurantId, itemId);
  }

  @RequireTenantScope("restaurant")
  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER, UserRole.MANAGER)
  @Put("items/:restaurantId/:itemId")
  updateItem(@Req() req: Request, @Param("restaurantId") restaurantId: string, @Param("itemId") itemId: string, @Body() dto: UpdateMenuItemDto) {
    return this.service.updateItem(req.user as AuthUserContext, restaurantId, itemId, dto);
  }

  @RequireTenantScope("restaurant")
  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER)
  @Delete("items/:restaurantId/:itemId")
  removeItem(@Req() req: Request, @Param("restaurantId") restaurantId: string, @Param("itemId") itemId: string) {
    return this.service.removeItem(req.user as AuthUserContext, restaurantId, itemId);
  }

  @RequireTenantScope("restaurant")
  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER, UserRole.MANAGER)
  @Post("modifiers/:restaurantId")
  createModifier(@Req() req: Request, @Param("restaurantId") restaurantId: string, @Body() dto: CreateMenuModifierDto) {
    return this.service.createModifier(req.user as AuthUserContext, restaurantId, dto);
  }

  @RequireTenantScope("restaurant")
  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER, UserRole.MANAGER, UserRole.FOH, UserRole.KITCHEN)
  @Get("modifiers/:restaurantId")
  listModifiers(@Req() req: Request, @Param("restaurantId") restaurantId: string) {
    return this.service.findModifiers(req.user as AuthUserContext, restaurantId);
  }

  @RequireTenantScope("restaurant")
  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER, UserRole.MANAGER, UserRole.FOH, UserRole.KITCHEN)
  @Get("modifiers/:restaurantId/:modifierId")
  getModifier(@Req() req: Request, @Param("restaurantId") restaurantId: string, @Param("modifierId") modifierId: string) {
    return this.service.findModifierById(req.user as AuthUserContext, restaurantId, modifierId);
  }

  @RequireTenantScope("restaurant")
  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER, UserRole.MANAGER)
  @Put("modifiers/:restaurantId/:modifierId")
  updateModifier(@Req() req: Request, @Param("restaurantId") restaurantId: string, @Param("modifierId") modifierId: string, @Body() dto: UpdateMenuModifierDto) {
    return this.service.updateModifier(req.user as AuthUserContext, restaurantId, modifierId, dto);
  }

  @RequireTenantScope("restaurant")
  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER)
  @Delete("modifiers/:restaurantId/:modifierId")
  removeModifier(@Req() req: Request, @Param("restaurantId") restaurantId: string, @Param("modifierId") modifierId: string) {
    return this.service.removeModifier(req.user as AuthUserContext, restaurantId, modifierId);
  }
}
