import { Injectable, NotFoundException, ForbiddenException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateFloorPlanDto } from "./dto/create-floor-plan.dto";
import { UpdateFloorPlanDto } from "./dto/update-floor-plan.dto";
import { AuthUserContext } from "../auth/types";

@Injectable()
export class FloorsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(ctx: AuthUserContext, dto: CreateFloorPlanDto) {
    // Verify access to restaurant
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id: dto.restaurantId }
    });

    if (!restaurant) throw new NotFoundException("Restaurant not found");

    if (ctx.globalRole !== "SUPER_ADMIN" && restaurant.ownerId !== ctx.sub) {
      throw new ForbiddenException("Access denied");
    }

    return this.prisma.floorPlan.create({
      data: {
        restaurantId: dto.restaurantId,
        branchId: dto.branchId || null,
        name: dto.name,
        description: dto.description || null,
        width: dto.width ?? 800,
        height: dto.height ?? 600,
        background: dto.background || null
      }
    });
  }

  async findAll(ctx: AuthUserContext, restaurantId?: string) {
    // Build where clause based on user role
    const where = restaurantId
      ? { restaurantId }
      : ctx.globalRole === "SUPER_ADMIN"
        ? {}
        : { restaurantId: { in: ctx.restaurantIds ?? [] } };

    if (restaurantId && ctx.globalRole !== "SUPER_ADMIN" && !ctx.restaurantIds?.includes(restaurantId)) {
      throw new ForbiddenException("Access denied");
    }

    return this.prisma.floorPlan.findMany({
      where,
      include: { tables: true },
      orderBy: { createdAt: "desc" }
    });
  }

  async findById(ctx: AuthUserContext, id: string) {
    const floorPlan = await this.prisma.floorPlan.findUnique({
      where: { id },
      include: { tables: true }
    });

    if (!floorPlan) throw new NotFoundException("Floor plan not found");

    if (ctx.globalRole !== "SUPER_ADMIN" && !ctx.restaurantIds?.includes(floorPlan.restaurantId)) {
      throw new ForbiddenException("Access denied");
    }

    return floorPlan;
  }

  async update(ctx: AuthUserContext, id: string, dto: UpdateFloorPlanDto) {
    const floorPlan = await this.findById(ctx, id);

    return this.prisma.floorPlan.update({
      where: { id },
      data: {
        name: dto.name ?? floorPlan.name,
        description: dto.description ?? floorPlan.description,
        width: dto.width ?? floorPlan.width,
        height: dto.height ?? floorPlan.height,
        background: dto.background ?? floorPlan.background
      },
      include: { tables: true }
    });
  }

  async remove(ctx: AuthUserContext, id: string) {
    await this.findById(ctx, id);

    return this.prisma.floorPlan.update({
      where: { id },
      data: { deletedAt: new Date() }
    });
  }
}
