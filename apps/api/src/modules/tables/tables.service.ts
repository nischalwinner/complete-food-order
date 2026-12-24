import { Injectable, NotFoundException, ForbiddenException } from "@nestjs/common";
import { TableStatus } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { retiredValue } from "../prisma/retired-value";
import { CreateTableDto } from "./dto/create-table.dto";
import { UpdateTableDto } from "./dto/update-table.dto";
import { AuthUserContext } from "../auth/types";

@Injectable()
export class TablesService {
  constructor(private readonly prisma: PrismaService) {}

  private async ensurePlacementBelongsToRestaurant(
    restaurantId: string,
    branchId?: string | null,
    floorPlanId?: string | null
  ): Promise<void> {
    if (branchId) {
      const branch = await this.prisma.branch.findFirst({ where: { id: branchId, restaurantId, deletedAt: null } });
      if (!branch) throw new NotFoundException("Branch not found for restaurant");
    }
    if (floorPlanId) {
      const floorPlan = await this.prisma.floorPlan.findFirst({
        where: { id: floorPlanId, restaurantId, deletedAt: null }
      });
      if (!floorPlan) throw new NotFoundException("Floor plan not found for restaurant");
    }
  }

  private async releaseDeletedNumber(restaurantId: string, tableNumber: string): Promise<void> {
    await this.prisma.restaurantTable.updateMany({
      where: { restaurantId, tableNumber, deletedAt: { not: null } },
      data: { tableNumber: retiredValue(tableNumber) }
    });
  }

  async create(ctx: AuthUserContext, dto: CreateTableDto) {
    // Verify access to restaurant
    const restaurant = await this.prisma.restaurant.findFirst({
      where: { id: dto.restaurantId, deletedAt: null }
    });

    if (!restaurant) throw new NotFoundException("Restaurant not found");

    if (ctx.globalRole !== "SUPER_ADMIN" && !ctx.restaurantIds.includes(restaurant.id)) {
      throw new ForbiddenException("Access denied");
    }

    await this.ensurePlacementBelongsToRestaurant(dto.restaurantId, dto.branchId, dto.floorPlanId);

    await this.releaseDeletedNumber(dto.restaurantId, dto.tableNumber);

    return this.prisma.restaurantTable.create({
      data: {
        restaurantId: dto.restaurantId,
        branchId: dto.branchId || null,
        floorPlanId: dto.floorPlanId || null,
        tableNumber: dto.tableNumber,
        name: dto.name || null,
        capacity: dto.capacity ?? 2,
        shape: dto.shape ?? "RECTANGLE",
        width: dto.width ?? 80,
        height: dto.height ?? 80,
        x: dto.x ?? 0,
        y: dto.y ?? 0,
        rotation: dto.rotation ?? 0,
        status: dto.status ?? TableStatus.AVAILABLE
      }
    });
  }

  async findAll(ctx: AuthUserContext, restaurantId?: string) {
    // Build where clause based on user role
    const scope = restaurantId
      ? { restaurantId }
      : ctx.globalRole === "SUPER_ADMIN"
        ? {}
        : { restaurantId: { in: ctx.restaurantIds ?? [] } };
    const where = { ...scope, deletedAt: null, restaurant: { deletedAt: null } };

    if (restaurantId && ctx.globalRole !== "SUPER_ADMIN" && !ctx.restaurantIds?.includes(restaurantId)) {
      throw new ForbiddenException("Access denied");
    }

    return this.prisma.restaurantTable.findMany({
      where,
      orderBy: { createdAt: "desc" }
    });
  }

  async findById(ctx: AuthUserContext, id: string) {
    const table = await this.prisma.restaurantTable.findFirst({
      where: { id, deletedAt: null, restaurant: { deletedAt: null } }
    });

    if (!table) throw new NotFoundException("Table not found");

    if (ctx.globalRole !== "SUPER_ADMIN" && !ctx.restaurantIds?.includes(table.restaurantId)) {
      throw new ForbiddenException("Access denied");
    }

    return table;
  }

  async update(ctx: AuthUserContext, id: string, dto: UpdateTableDto) {
    const table = await this.findById(ctx, id);
    await this.ensurePlacementBelongsToRestaurant(table.restaurantId, dto.branchId, dto.floorPlanId);

    if (dto.tableNumber) await this.releaseDeletedNumber(table.restaurantId, dto.tableNumber);

    const data = {
      tableNumber: dto.tableNumber ?? table.tableNumber,
      name: dto.name !== undefined ? dto.name : table.name,
      capacity: dto.capacity ?? table.capacity,
      shape: dto.shape ?? table.shape,
      width: dto.width ?? table.width,
      height: dto.height ?? table.height,
      x: dto.x ?? table.x,
      y: dto.y ?? table.y,
      rotation: dto.rotation ?? table.rotation,
      status: dto.status ?? table.status,
      branchId: dto.branchId !== undefined ? dto.branchId : table.branchId,
      floorPlanId: dto.floorPlanId !== undefined ? dto.floorPlanId : table.floorPlanId
    };

    return this.prisma.restaurantTable.update({
      where: { id },
      data
    });
  }

  async remove(ctx: AuthUserContext, id: string) {
    await this.findById(ctx, id);

    return this.prisma.restaurantTable.update({
      where: { id },
      data: { deletedAt: new Date() }
    });
  }

  async updateStatus(ctx: AuthUserContext, id: string, status: TableStatus) {
    await this.findById(ctx, id);

    return this.prisma.restaurantTable.update({
      where: { id },
      data: { status }
    });
  }
}
