import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { retiredValue } from "../prisma/retired-value";
import { AuthUserContext } from "../auth/types";
import { CreateMenuCategoryDto } from "./dto/create-menu-category.dto";
import { UpdateMenuCategoryDto } from "./dto/update-menu-category.dto";
import { CreateMenuItemDto } from "./dto/create-menu-item.dto";
import { UpdateMenuItemDto } from "./dto/update-menu-item.dto";
import { CreateMenuModifierDto } from "./dto/create-menu-modifier.dto";
import { UpdateMenuModifierDto } from "./dto/update-menu-modifier.dto";

@Injectable()
export class MenuService {
  constructor(private readonly prisma: PrismaService) {}

  private async ensureRestaurantAccess(ctx: AuthUserContext, restaurantId: string): Promise<void> {
    if (ctx.globalRole === "SUPER_ADMIN") {
      return;
    }
    if (!ctx.restaurantIds.includes(restaurantId)) {
      throw new ForbiddenException("Access denied to restaurant");
    }
  }

  private async ensureBranchBelongsToRestaurant(restaurantId: string, branchId?: string | null): Promise<void> {
    if (!branchId) {
      return;
    }
    const branch = await this.prisma.branch.findFirst({ where: { id: branchId, restaurantId, deletedAt: null } });
    if (!branch) {
      throw new NotFoundException("Branch not found for restaurant");
    }
  }

  private slugify(value: string): string {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  private async releaseDeletedCategorySlug(restaurantId: string, slug: string): Promise<void> {
    await this.prisma.menuCategory.updateMany({
      where: { restaurantId, slug, deletedAt: { not: null } },
      data: { slug: retiredValue(slug) }
    });
  }

  private async releaseDeletedItemSlug(restaurantId: string, slug: string): Promise<void> {
    await this.prisma.menuItem.updateMany({
      where: { restaurantId, slug, deletedAt: { not: null } },
      data: { slug: retiredValue(slug) }
    });
  }

  private async releaseDeletedModifierSlug(restaurantId: string, slug: string): Promise<void> {
    await this.prisma.menuModifier.updateMany({
      where: { restaurantId, slug, deletedAt: { not: null } },
      data: { slug: retiredValue(slug) }
    });
  }

  async createCategory(ctx: AuthUserContext, restaurantId: string, dto: CreateMenuCategoryDto) {
    await this.ensureRestaurantAccess(ctx, restaurantId);
    await this.ensureBranchBelongsToRestaurant(restaurantId, dto.branchId);

    const slug = dto.slug ?? this.slugify(dto.name);
    await this.releaseDeletedCategorySlug(restaurantId, slug);
    return this.prisma.menuCategory.create({
      data: {
        restaurantId,
        branchId: dto.branchId ?? null,
        name: dto.name,
        slug,
        description: dto.description ?? null,
        sortOrder: dto.sortOrder ?? 0,
        isActive: dto.isActive ?? true
      }
    });
  }

  async findCategories(ctx: AuthUserContext, restaurantId: string) {
    await this.ensureRestaurantAccess(ctx, restaurantId);
    return this.prisma.menuCategory.findMany({
      where: { restaurantId, deletedAt: null },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }]
    });
  }

  async findCategoryById(ctx: AuthUserContext, restaurantId: string, id: string) {
    await this.ensureRestaurantAccess(ctx, restaurantId);
    const category = await this.prisma.menuCategory.findFirst({ where: { id, restaurantId, deletedAt: null } });
    if (!category) {
      throw new NotFoundException("Menu category not found");
    }
    return category;
  }

  async updateCategory(ctx: AuthUserContext, restaurantId: string, id: string, dto: UpdateMenuCategoryDto) {
    await this.ensureRestaurantAccess(ctx, restaurantId);
    await this.findCategoryById(ctx, restaurantId, id);
    if (dto.branchId) {
      await this.ensureBranchBelongsToRestaurant(restaurantId, dto.branchId);
    }
    if (dto.slug) await this.releaseDeletedCategorySlug(restaurantId, dto.slug);
    return this.prisma.menuCategory.update({
      where: { id },
      data: {
        ...(dto.name ? { name: dto.name } : {}),
        ...(dto.slug ? { slug: dto.slug } : {}),
        ...(dto.description !== undefined ? { description: dto.description ?? null } : {}),
        ...(dto.branchId !== undefined ? { branchId: dto.branchId ?? null } : {}),
        ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {})
      }
    });
  }

  async removeCategory(ctx: AuthUserContext, restaurantId: string, id: string) {
    await this.ensureRestaurantAccess(ctx, restaurantId);
    await this.findCategoryById(ctx, restaurantId, id);
    return this.prisma.menuCategory.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  async createItem(ctx: AuthUserContext, restaurantId: string, dto: CreateMenuItemDto) {
    await this.ensureRestaurantAccess(ctx, restaurantId);
    await this.ensureBranchBelongsToRestaurant(restaurantId, dto.branchId);

    const category = await this.prisma.menuCategory.findFirst({ where: { id: dto.categoryId, restaurantId, deletedAt: null } });
    if (!category) {
      throw new NotFoundException("Menu category not found");
    }

    const slug = dto.slug ?? this.slugify(dto.name);
    await this.releaseDeletedItemSlug(restaurantId, slug);
    const item = await this.prisma.menuItem.create({
      data: {
        restaurantId,
        branchId: dto.branchId ?? null,
        categoryId: dto.categoryId,
        name: dto.name,
        slug,
        description: dto.description ?? null,
        price: dto.price,
        cost: dto.cost ?? null,
        sku: dto.sku ?? null,
        imageUrl: dto.imageUrl ?? null,
        isActive: dto.isActive ?? true,
        isFeatured: dto.isFeatured ?? false,
        availableOnline: dto.availableOnline ?? true,
        sortOrder: dto.sortOrder ?? 0,
        allergens: dto.allergens ?? [],
        tags: dto.tags ?? []
      },
      include: { modifiers: { include: { modifier: true } } }
    });

    if (dto.modifierIds?.length) {
      await this.prisma.menuItemModifier.createMany({
        data: dto.modifierIds.map((modifierId) => ({ menuItemId: item.id, modifierId }))
      });
    }

    return this.prisma.menuItem.findUniqueOrThrow({ where: { id: item.id }, include: { modifiers: { include: { modifier: true } } } });
  }

  async findItems(ctx: AuthUserContext, restaurantId: string) {
    await this.ensureRestaurantAccess(ctx, restaurantId);
    return this.prisma.menuItem.findMany({
      where: { restaurantId, deletedAt: null },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      include: { modifiers: { include: { modifier: true } } }
    });
  }

  async findItemById(ctx: AuthUserContext, restaurantId: string, id: string) {
    await this.ensureRestaurantAccess(ctx, restaurantId);
    const item = await this.prisma.menuItem.findFirst({ where: { id, restaurantId, deletedAt: null }, include: { modifiers: { include: { modifier: true } } } });
    if (!item) {
      throw new NotFoundException("Menu item not found");
    }
    return item;
  }

  async updateItem(ctx: AuthUserContext, restaurantId: string, id: string, dto: UpdateMenuItemDto) {
    await this.ensureRestaurantAccess(ctx, restaurantId);
    await this.findItemById(ctx, restaurantId, id);
    if (dto.branchId) {
      await this.ensureBranchBelongsToRestaurant(restaurantId, dto.branchId);
    }
    if (dto.categoryId) {
      const category = await this.prisma.menuCategory.findFirst({ where: { id: dto.categoryId, restaurantId, deletedAt: null } });
      if (!category) {
        throw new NotFoundException("Menu category not found");
      }
    }

    if (dto.slug) await this.releaseDeletedItemSlug(restaurantId, dto.slug);
    await this.prisma.menuItem.update({
      where: { id },
      data: {
        ...(dto.name ? { name: dto.name } : {}),
        ...(dto.slug ? { slug: dto.slug } : {}),
        ...(dto.description !== undefined ? { description: dto.description ?? null } : {}),
        ...(dto.categoryId ? { categoryId: dto.categoryId } : {}),
        ...(dto.branchId !== undefined ? { branchId: dto.branchId ?? null } : {}),
        ...(dto.price !== undefined ? { price: dto.price } : {}),
        ...(dto.cost !== undefined ? { cost: dto.cost ?? null } : {}),
        ...(dto.sku !== undefined ? { sku: dto.sku ?? null } : {}),
        ...(dto.imageUrl !== undefined ? { imageUrl: dto.imageUrl ?? null } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        ...(dto.availableOnline !== undefined ? { availableOnline: dto.availableOnline } : {}),
        ...(dto.isFeatured !== undefined ? { isFeatured: dto.isFeatured } : {}),
        ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
        ...(dto.allergens !== undefined ? { allergens: dto.allergens } : {}),
        ...(dto.tags !== undefined ? { tags: dto.tags } : {})
      },
      include: { modifiers: { include: { modifier: true } } }
    });

    if (dto.modifierIds !== undefined) {
      await this.prisma.menuItemModifier.deleteMany({ where: { menuItemId: id } });
      if (dto.modifierIds.length) {
        await this.prisma.menuItemModifier.createMany({ data: dto.modifierIds.map((modifierId) => ({ menuItemId: id, modifierId })) });
      }
    }

    return this.prisma.menuItem.findUniqueOrThrow({ where: { id }, include: { modifiers: { include: { modifier: true } } } });
  }

  async removeItem(ctx: AuthUserContext, restaurantId: string, id: string) {
    await this.ensureRestaurantAccess(ctx, restaurantId);
    await this.findItemById(ctx, restaurantId, id);
    return this.prisma.menuItem.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  async createModifier(ctx: AuthUserContext, restaurantId: string, dto: CreateMenuModifierDto) {
    await this.ensureRestaurantAccess(ctx, restaurantId);
    await this.ensureBranchBelongsToRestaurant(restaurantId, dto.branchId);

    const slug = dto.slug ?? this.slugify(dto.name);
    await this.releaseDeletedModifierSlug(restaurantId, slug);
    return this.prisma.menuModifier.create({
      data: {
        restaurantId,
        branchId: dto.branchId ?? null,
        name: dto.name,
        slug,
        description: dto.description ?? null,
        price: dto.price ?? 0,
        isRequired: dto.isRequired ?? false,
        minSelections: dto.minSelections ?? 0,
        maxSelections: dto.maxSelections ?? 1,
        isActive: dto.isActive ?? true,
        sortOrder: dto.sortOrder ?? 0
      }
    });
  }

  async findModifiers(ctx: AuthUserContext, restaurantId: string) {
    await this.ensureRestaurantAccess(ctx, restaurantId);
    return this.prisma.menuModifier.findMany({
      where: { restaurantId, deletedAt: null },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }]
    });
  }

  async findModifierById(ctx: AuthUserContext, restaurantId: string, id: string) {
    await this.ensureRestaurantAccess(ctx, restaurantId);
    const modifier = await this.prisma.menuModifier.findFirst({ where: { id, restaurantId, deletedAt: null } });
    if (!modifier) {
      throw new NotFoundException("Menu modifier not found");
    }
    return modifier;
  }

  async updateModifier(ctx: AuthUserContext, restaurantId: string, id: string, dto: UpdateMenuModifierDto) {
    await this.ensureRestaurantAccess(ctx, restaurantId);
    await this.findModifierById(ctx, restaurantId, id);
    if (dto.branchId) {
      await this.ensureBranchBelongsToRestaurant(restaurantId, dto.branchId);
    }
    if (dto.slug) await this.releaseDeletedModifierSlug(restaurantId, dto.slug);
    return this.prisma.menuModifier.update({
      where: { id },
      data: {
        ...(dto.name ? { name: dto.name } : {}),
        ...(dto.slug ? { slug: dto.slug } : {}),
        ...(dto.description !== undefined ? { description: dto.description ?? null } : {}),
        ...(dto.branchId !== undefined ? { branchId: dto.branchId ?? null } : {}),
        ...(dto.price !== undefined ? { price: dto.price } : {}),
        ...(dto.isRequired !== undefined ? { isRequired: dto.isRequired } : {}),
        ...(dto.minSelections !== undefined ? { minSelections: dto.minSelections } : {}),
        ...(dto.maxSelections !== undefined ? { maxSelections: dto.maxSelections } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {})
      }
    });
  }

  async removeModifier(ctx: AuthUserContext, restaurantId: string, id: string) {
    await this.ensureRestaurantAccess(ctx, restaurantId);
    await this.findModifierById(ctx, restaurantId, id);
    return this.prisma.menuModifier.update({ where: { id }, data: { deletedAt: new Date() } });
  }
}
