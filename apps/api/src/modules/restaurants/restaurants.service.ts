import { Injectable, NotFoundException, ForbiddenException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { retiredValue } from "../prisma/retired-value";
import { CreateRestaurantDto } from "./dto/create-restaurant.dto";
import { UpdateRestaurantDto } from "./dto/update-restaurant.dto";
import { AuthUserContext } from "../auth/types";

@Injectable()
export class RestaurantsService {
  constructor(private readonly prisma: PrismaService) {}

  private async releaseDeletedSlug(slug: string): Promise<void> {
    await this.prisma.restaurant.updateMany({
      where: { slug, deletedAt: { not: null } },
      data: { slug: retiredValue(slug) }
    });
  }

  async create(ctx: AuthUserContext, dto: CreateRestaurantDto) {
    // owners create restaurants for themselves
    const ownerId = ctx.sub;
    await this.releaseDeletedSlug(dto.slug);
    const restaurant = await this.prisma.restaurant.create({
      data: {
        name: dto.name,
        slug: dto.slug,
        timezone: dto.timezone ?? "UTC",
        currency: dto.currency ?? "USD",
        ownerId
      }
    });

    return restaurant;
  }

  async findAll(ctx: AuthUserContext) {
    // SUPER_ADMIN sees all, restaurant owners/staff see their restaurants
    if (ctx.globalRole === "SUPER_ADMIN") {
      return this.prisma.restaurant.findMany({ where: { deletedAt: null } });
    }
    const ids = ctx.restaurantIds ?? [];
    return this.prisma.restaurant.findMany({ where: { id: { in: ids }, deletedAt: null } });
  }

  async findById(ctx: AuthUserContext, id: string) {
    const restaurant = await this.prisma.restaurant.findFirst({ where: { id, deletedAt: null } });
    if (!restaurant) throw new NotFoundException("Restaurant not found");
    if (ctx.globalRole !== "SUPER_ADMIN" && !ctx.restaurantIds.includes(restaurant.id)) {
      throw new ForbiddenException("Access denied");
    }
    return restaurant;
  }

  async update(ctx: AuthUserContext, id: string, dto: UpdateRestaurantDto) {
    await this.findById(ctx, id);
    if (dto.slug) await this.releaseDeletedSlug(dto.slug);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return this.prisma.restaurant.update({ where: { id }, data: { ...dto } as any });
  }

  async remove(ctx: AuthUserContext, id: string) {
    await this.findById(ctx, id);
    return this.prisma.restaurant.update({ where: { id }, data: { deletedAt: new Date() } });
  }
}
