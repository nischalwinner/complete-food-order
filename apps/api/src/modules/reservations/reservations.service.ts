import { ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { ReservationStatus, TableStatus } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { AuthUserContext } from "../auth/types";
import { CreateFloorPlanDto } from "./dto/create-floor-plan.dto";
import { CreateReservationDto } from "./dto/create-reservation.dto";
import { CreateTableDto } from "./dto/create-table.dto";

export function reservationOverlaps(
  start: Date,
  end: Date,
  existingStart: Date,
  existingDurationMinutes: number
): boolean {
  const existingEnd = new Date(existingStart.getTime() + existingDurationMinutes * 60000);
  return existingStart < end && existingEnd > start;
}

@Injectable()
export class ReservationsService {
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

  private async ensureFloorPlanBelongsToRestaurant(restaurantId: string, floorPlanId?: string | null, branchId?: string | null): Promise<void> {
    if (!floorPlanId) {
      return;
    }
    const floorPlan = await this.prisma.floorPlan.findFirst({
      where: {
        id: floorPlanId,
        restaurantId,
        deletedAt: null,
        ...(branchId ? { branchId } : {})
      }
    });
    if (!floorPlan) {
      throw new NotFoundException("Floor plan not found");
    }
  }

  async listFloorPlans(ctx: AuthUserContext) {
    const restaurants = ctx.globalRole === "SUPER_ADMIN" ? [] : ctx.restaurantIds;
    if (ctx.globalRole === "SUPER_ADMIN") {
      return this.prisma.floorPlan.findMany({ where: { deletedAt: null }, include: { branch: true } });
    }
    return this.prisma.floorPlan.findMany({
      where: { restaurantId: { in: restaurants }, deletedAt: null },
      include: { branch: true }
    });
  }

  async createFloorPlan(dto: CreateFloorPlanDto, ctx: AuthUserContext) {
    await this.ensureRestaurantAccess(ctx, dto.restaurantId);
    await this.ensureBranchBelongsToRestaurant(dto.restaurantId, dto.branchId);

    return this.prisma.floorPlan.create({
      data: {
        restaurantId: dto.restaurantId,
        branchId: dto.branchId ?? null,
        name: dto.name,
        description: dto.description ?? null,
        width: dto.width ?? 800,
        height: dto.height ?? 600,
        background: dto.background ?? null
      },
      include: { branch: true }
    });
  }

  async getFloorPlan(id: string, ctx: AuthUserContext) {
    const floorPlan = await this.prisma.floorPlan.findFirst({ where: { id, deletedAt: null } });
    if (!floorPlan) throw new NotFoundException("Floor plan not found");
    await this.ensureRestaurantAccess(ctx, floorPlan.restaurantId);
    return floorPlan;
  }

  async updateFloorPlan(id: string, dto: Partial<CreateFloorPlanDto>, ctx: AuthUserContext) {
    const floorPlan = await this.prisma.floorPlan.findFirst({ where: { id, deletedAt: null } });
    if (!floorPlan) throw new NotFoundException("Floor plan not found");
    await this.ensureRestaurantAccess(ctx, floorPlan.restaurantId);
    if (dto.branchId) {
      await this.ensureBranchBelongsToRestaurant(floorPlan.restaurantId, dto.branchId);
    }
    return this.prisma.floorPlan.update({
      where: { id },
      data: {
        ...(dto.name ? { name: dto.name } : {}),
        ...(dto.description !== undefined ? { description: dto.description ?? null } : {}),
        ...(dto.width !== undefined ? { width: dto.width } : {}),
        ...(dto.height !== undefined ? { height: dto.height } : {}),
        ...(dto.background !== undefined ? { background: dto.background ?? null } : {}),
        ...(dto.branchId !== undefined ? { branchId: dto.branchId ?? null } : {})
      },
      include: { branch: true }
    });
  }

  async deleteFloorPlan(id: string, ctx: AuthUserContext) {
    const floorPlan = await this.prisma.floorPlan.findFirst({ where: { id, deletedAt: null } });
    if (!floorPlan) throw new NotFoundException("Floor plan not found");
    await this.ensureRestaurantAccess(ctx, floorPlan.restaurantId);
    return this.prisma.floorPlan.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  async listTables(ctx: AuthUserContext, branchId?: string, floorPlanId?: string) {
    const restaurants = ctx.globalRole === "SUPER_ADMIN" ? [] : ctx.restaurantIds;
    const where = {
      deletedAt: null,
      ...(branchId ? { branchId } : {}),
      ...(floorPlanId ? { floorPlanId } : {}),
      ...(ctx.globalRole === "SUPER_ADMIN" ? {} : { restaurantId: { in: restaurants } })
    };

    return this.prisma.restaurantTable.findMany({
      where,
      include: { floorPlan: true, branch: true }
    });
  }

  async createTable(dto: CreateTableDto, ctx: AuthUserContext) {
    await this.ensureRestaurantAccess(ctx, dto.restaurantId);
    await this.ensureBranchBelongsToRestaurant(dto.restaurantId, dto.branchId);
    await this.ensureFloorPlanBelongsToRestaurant(dto.restaurantId, dto.floorPlanId, dto.branchId);

    return this.prisma.restaurantTable.create({
      data: {
        restaurantId: dto.restaurantId,
        branchId: dto.branchId ?? null,
        floorPlanId: dto.floorPlanId ?? null,
        tableNumber: dto.tableNumber ?? `T-${Date.now()}`,
        name: dto.name,
        capacity: dto.capacity,
        shape: dto.shape ?? "RECTANGLE",
        width: dto.width ?? 80,
        height: dto.height ?? 80,
        x: dto.x ?? 0,
        y: dto.y ?? 0,
        rotation: dto.rotation ?? 0,
        status: dto.status ?? TableStatus.AVAILABLE
      },
      include: { floorPlan: true, branch: true }
    });
  }

  async getTable(id: string, ctx: AuthUserContext) {
    const table = await this.prisma.restaurantTable.findFirst({ where: { id, deletedAt: null } });
    if (!table) throw new NotFoundException("Table not found");
    await this.ensureRestaurantAccess(ctx, table.restaurantId);
    return table;
  }

  async updateTable(id: string, dto: Partial<CreateTableDto>, ctx: AuthUserContext) {
    const table = await this.prisma.restaurantTable.findFirst({ where: { id, deletedAt: null } });
    if (!table) throw new NotFoundException("Table not found");
    await this.ensureRestaurantAccess(ctx, table.restaurantId);
    if (dto.branchId) {
      await this.ensureBranchBelongsToRestaurant(table.restaurantId, dto.branchId);
    }
    if (dto.floorPlanId) {
      await this.ensureFloorPlanBelongsToRestaurant(table.restaurantId, dto.floorPlanId, dto.branchId ?? table.branchId);
    }

    return this.prisma.restaurantTable.update({
      where: { id },
      data: {
        ...(dto.name ? { name: dto.name } : {}),
        ...(dto.tableNumber ? { tableNumber: dto.tableNumber } : {}),
        ...(dto.capacity !== undefined ? { capacity: dto.capacity } : {}),
        ...(dto.shape ? { shape: dto.shape } : {}),
        ...(dto.width !== undefined ? { width: dto.width } : {}),
        ...(dto.height !== undefined ? { height: dto.height } : {}),
        ...(dto.x !== undefined ? { x: dto.x } : {}),
        ...(dto.y !== undefined ? { y: dto.y } : {}),
        ...(dto.rotation !== undefined ? { rotation: dto.rotation } : {}),
        ...(dto.status ? { status: dto.status } : {}),
        ...(dto.branchId !== undefined ? { branchId: dto.branchId ?? null } : {}),
        ...(dto.floorPlanId !== undefined ? { floorPlanId: dto.floorPlanId ?? null } : {})
      },
      include: { floorPlan: true, branch: true }
    });
  }

  async deleteTable(id: string, ctx: AuthUserContext) {
    const table = await this.prisma.restaurantTable.findFirst({ where: { id, deletedAt: null } });
    if (!table) throw new NotFoundException("Table not found");
    await this.ensureRestaurantAccess(ctx, table.restaurantId);
    return this.prisma.restaurantTable.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  async listReservations(ctx: AuthUserContext, branchId?: string) {
    const restaurants = ctx.globalRole === "SUPER_ADMIN" ? [] : ctx.restaurantIds;
    const where = {
      deletedAt: null,
      ...(branchId ? { branchId } : {}),
      ...(ctx.globalRole === "SUPER_ADMIN" ? {} : { restaurantId: { in: restaurants } })
    };

    return this.prisma.reservation.findMany({
      where,
      include: { branch: true, table: true },
      orderBy: { reservationDate: "asc" }
    });
  }

  async createReservation(dto: CreateReservationDto, ctx: AuthUserContext) {
    await this.ensureRestaurantAccess(ctx, dto.restaurantId);
    await this.ensureBranchBelongsToRestaurant(dto.restaurantId, dto.branchId);

    if (dto.tableId) {
      const table = await this.prisma.restaurantTable.findFirst({ where: { id: dto.tableId, restaurantId: dto.restaurantId, deletedAt: null } });
      if (!table) throw new NotFoundException("Table not found");
      if (dto.branchId && table.branchId !== dto.branchId) {
        throw new ConflictException("Table does not belong to the selected branch");
      }
    }

    const reservationDate = new Date(dto.reservationTime);
    const endTime = new Date(reservationDate.getTime() + (dto.durationMinutes ?? 90) * 60000);

    return this.prisma.$transaction(async (tx) => {
      const existingReservations = await tx.reservation.findMany({
        where: {
          restaurantId: dto.restaurantId,
          deletedAt: null,
          status: { in: [ReservationStatus.PENDING, ReservationStatus.CONFIRMED] },
          ...(dto.tableId ? { tableId: dto.tableId } : {}),
          ...(dto.branchId ? { branchId: dto.branchId } : {})
        }
      });

      const hasOverlap = existingReservations.some((existingReservation) => {
        return reservationOverlaps(
          reservationDate,
          endTime,
          existingReservation.reservationDate,
          existingReservation.durationMinutes
        );
      });

      if (hasOverlap) {
        throw new ConflictException("The selected table is already reserved during that time");
      }

      return tx.reservation.create({
        data: {
          restaurantId: dto.restaurantId,
          branchId: dto.branchId ?? null,
          tableId: dto.tableId ?? null,
          customerName: dto.customerName,
          customerEmail: dto.customerEmail ?? null,
          customerPhone: dto.customerPhone ?? null,
          partySize: dto.partySize,
          reservationDate,
          durationMinutes: dto.durationMinutes ?? 90,
          status: dto.status ?? ReservationStatus.PENDING,
          notes: dto.notes ?? null
        },
        include: { branch: true, table: true }
      });
    });
  }

  async getReservation(id: string, ctx: AuthUserContext) {
    const reservation = await this.prisma.reservation.findFirst({ where: { id, deletedAt: null } });
    if (!reservation) throw new NotFoundException("Reservation not found");
    await this.ensureRestaurantAccess(ctx, reservation.restaurantId);
    return reservation;
  }

  async updateReservation(id: string, dto: Partial<CreateReservationDto>, ctx: AuthUserContext) {
    const reservation = await this.prisma.reservation.findFirst({ where: { id, deletedAt: null } });
    if (!reservation) throw new NotFoundException("Reservation not found");
    await this.ensureRestaurantAccess(ctx, reservation.restaurantId);
    if (dto.branchId) {
      await this.ensureBranchBelongsToRestaurant(reservation.restaurantId, dto.branchId);
    }

    return this.prisma.reservation.update({
      where: { id },
      data: {
        ...(dto.branchId !== undefined ? { branchId: dto.branchId ?? null } : {}),
        ...(dto.tableId !== undefined ? { tableId: dto.tableId ?? null } : {}),
        ...(dto.partySize !== undefined ? { partySize: dto.partySize } : {}),
        ...(dto.reservationTime ? { reservationDate: new Date(dto.reservationTime) } : {}),
        ...(dto.durationMinutes !== undefined ? { durationMinutes: dto.durationMinutes } : {}),
        ...(dto.status ? { status: dto.status } : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes ?? null } : {})
      },
      include: { branch: true, table: true }
    });
  }

  async deleteReservation(id: string, ctx: AuthUserContext) {
    const reservation = await this.prisma.reservation.findFirst({ where: { id, deletedAt: null } });
    if (!reservation) throw new NotFoundException("Reservation not found");
    await this.ensureRestaurantAccess(ctx, reservation.restaurantId);
    return this.prisma.reservation.update({ where: { id }, data: { deletedAt: new Date() } });
  }
}
