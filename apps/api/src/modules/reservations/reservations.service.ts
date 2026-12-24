import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { BookingCardStatus, Prisma, Reservation, ReservationStatus, TableStatus } from "@prisma/client";
import { releaseTable } from "../common/tables";
import { EmailsService } from "../emails/emails.service";
import { PrismaService } from "../prisma/prisma.service";
import { AuthUserContext } from "../auth/types";
import { CreateFloorPlanDto } from "./dto/create-floor-plan.dto";
import { CreateReservationDto } from "./dto/create-reservation.dto";
import { CreateTableDto } from "./dto/create-table.dto";
import { UpdateReservationDto } from "./dto/update-reservation.dto";
import { bookingAlertEmail, guestBookingEmail } from "./reservation-emails";

const ACTIVE_STATUSES: ReservationStatus[] = [
  ReservationStatus.PENDING,
  ReservationStatus.CONFIRMED,
  ReservationStatus.SEATED
];

type NewReservation = Prisma.ReservationUncheckedCreateInput & {
  reservationDate: Date;
  durationMinutes: number;
  status: ReservationStatus;
};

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
  constructor(
    private readonly prisma: PrismaService,
    private readonly emails: EmailsService
  ) {}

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

  private async ensureTableIsBookable(restaurantId: string, tableId: string, branchId?: string | null): Promise<void> {
    const table = await this.prisma.restaurantTable.findFirst({ where: { id: tableId, restaurantId, deletedAt: null } });
    if (!table) throw new NotFoundException("Table not found");
    if (branchId && table.branchId !== branchId) {
      throw new ConflictException("Table does not belong to the selected branch");
    }
  }

  // Serialises bookings for one table so two simultaneous requests cannot both see it as free.
  private async lockTable(tx: Prisma.TransactionClient, tableId: string): Promise<void> {
    await tx.$queryRaw`SELECT id FROM RestaurantTable WHERE id = ${tableId} FOR UPDATE`;
  }

  private async ensureTableIsFree(
    tx: Prisma.TransactionClient,
    tableId: string,
    start: Date,
    durationMinutes: number,
    ignoreReservationId?: string
  ): Promise<void> {
    const end = new Date(start.getTime() + durationMinutes * 60000);
    const candidates = await tx.reservation.findMany({
      where: {
        tableId,
        deletedAt: null,
        status: { in: ACTIVE_STATUSES },
        reservationDate: { lt: end },
        ...(ignoreReservationId ? { id: { not: ignoreReservationId } } : {})
      }
    });
    if (candidates.some((other) => reservationOverlaps(start, end, other.reservationDate, other.durationMinutes))) {
      throw new ConflictException("The selected table is already reserved during that time");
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

  async listReservations(ctx: AuthUserContext, filters: { branchId?: string; restaurantId?: string; from?: string; to?: string }) {
    const { branchId, restaurantId, from, to } = filters;
    if (restaurantId) await this.ensureRestaurantAccess(ctx, restaurantId);
    const range = { ...(from ? { gte: new Date(from) } : {}), ...(to ? { lt: new Date(to) } : {}) };
    if (Object.values(range).some((date) => Number.isNaN(date.getTime()))) throw new BadRequestException("Invalid date");
    const restaurants = ctx.globalRole === "SUPER_ADMIN" ? [] : ctx.restaurantIds;
    const where = {
      deletedAt: null,
      ...(branchId ? { branchId } : {}),
      ...(from || to ? { reservationDate: range } : {}),
      ...(restaurantId ? { restaurantId } : ctx.globalRole === "SUPER_ADMIN" ? {} : { restaurantId: { in: restaurants } })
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
      await this.ensureTableIsBookable(dto.restaurantId, dto.tableId, dto.branchId);
    }

    return this.insertReservation(
      {
        restaurantId: dto.restaurantId,
        branchId: dto.branchId ?? null,
        tableId: dto.tableId ?? null,
        customerName: dto.customerName,
        customerEmail: dto.customerEmail ?? null,
        customerPhone: dto.customerPhone ?? null,
        partySize: dto.partySize,
        reservationDate: new Date(dto.reservationTime),
        durationMinutes: dto.durationMinutes ?? 90,
        status: dto.status ?? ReservationStatus.PENDING,
        notes: dto.notes ?? null
      },
      { alertRestaurant: false }
    );
  }

  /** Saves a booking whose restaurant, branch and table have already been checked. */
  async insertReservation(data: NewReservation, options: { alertRestaurant: boolean; notify?: boolean } = { alertRestaurant: true }) {
    const reservation = await this.prisma.$transaction(async (tx) => {
      if (data.tableId && ACTIVE_STATUSES.includes(data.status)) {
        await this.lockTable(tx, data.tableId);
        await this.ensureTableIsFree(tx, data.tableId, data.reservationDate, data.durationMinutes);
      }
      const seated = data.status === ReservationStatus.SEATED;
      if (seated) await this.occupyTable(tx, data.tableId);
      return tx.reservation.create({
        data: { ...data, ...(seated ? { seatedAt: new Date() } : {}) },
        include: { branch: true, table: true }
      });
    });
    if (options.notify !== false) await this.sendEmails(reservation, options.alertRestaurant);
    return reservation;
  }

  private async occupyTable(tx: Prisma.TransactionClient, tableId: string | null | undefined): Promise<void> {
    if (!tableId) throw new BadRequestException("Choose a table before seating guests.");
    await tx.restaurantTable.update({ where: { id: tableId }, data: { status: TableStatus.OCCUPIED } });
  }

  async sendEmails(reservation: Reservation, alertRestaurant: boolean): Promise<void> {
    const restaurant = await this.prisma.restaurant.findUnique({ where: { id: reservation.restaurantId } });
    if (!restaurant) return;
    const email = guestBookingEmail(reservation, restaurant);
    if (email) this.emails.notify({ restaurantId: restaurant.id, to: reservation.customerEmail, ...email });
    if (alertRestaurant) {
      this.emails.notify({ restaurantId: restaurant.id, to: restaurant.email, ...bookingAlertEmail(reservation, restaurant) });
    }
  }

  async getReservation(id: string, ctx: AuthUserContext) {
    const reservation = await this.prisma.reservation.findFirst({ where: { id, deletedAt: null } });
    if (!reservation) throw new NotFoundException("Reservation not found");
    await this.ensureRestaurantAccess(ctx, reservation.restaurantId);
    return reservation;
  }

  async updateReservation(id: string, dto: UpdateReservationDto, ctx: AuthUserContext) {
    const reservation = await this.getReservation(id, ctx);
    if (dto.branchId) {
      await this.ensureBranchBelongsToRestaurant(reservation.restaurantId, dto.branchId);
    }
    if (dto.tableId !== undefined || dto.branchId !== undefined) {
      const tableId = dto.tableId !== undefined ? dto.tableId : reservation.tableId;
      const branchId = dto.branchId !== undefined ? dto.branchId : reservation.branchId;
      if (tableId) {
        await this.ensureTableIsBookable(reservation.restaurantId, tableId, branchId);
      }
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      // Lock before the first plain read so the reads below see any booking that committed while we waited.
      const [locked] = await tx.$queryRaw<Array<{ tableId: string | null }>>`
        SELECT tableId FROM Reservation WHERE id = ${id} AND deletedAt IS NULL FOR UPDATE`;
      if (!locked) throw new NotFoundException("Reservation not found");
      const tableId = dto.tableId !== undefined ? dto.tableId : locked.tableId;
      if (tableId) {
        await this.lockTable(tx, tableId);
      }

      const current = await tx.reservation.findUniqueOrThrow({ where: { id } });
      const reservationDate = dto.reservationTime ? new Date(dto.reservationTime) : current.reservationDate;
      const durationMinutes = dto.durationMinutes ?? current.durationMinutes;
      const status = dto.status ?? current.status;

      // Only a change that claims a new slot needs checking; confirming or cancelling does not.
      const claimsSlot =
        tableId !== current.tableId ||
        reservationDate.getTime() !== current.reservationDate.getTime() ||
        durationMinutes !== current.durationMinutes ||
        !ACTIVE_STATUSES.includes(current.status);
      if (tableId && ACTIVE_STATUSES.includes(status) && claimsSlot) {
        await this.ensureTableIsFree(tx, tableId, reservationDate, durationMinutes, id);
      }

      const seated = status === ReservationStatus.SEATED;
      if (seated) await this.occupyTable(tx, tableId);
      const cancelled = status === ReservationStatus.CANCELLED;

      const saved = await tx.reservation.update({
        where: { id },
        data: {
          ...(seated && !current.seatedAt ? { seatedAt: new Date() } : {}),
          cancelledAt: cancelled ? current.cancelledAt ?? new Date() : null,
          // Once staff decide on a booking it no longer expires while waiting for a card.
          ...(status !== current.status ? { holdUntil: null } : {}),
          ...(dto.branchId !== undefined ? { branchId: dto.branchId ?? null } : {}),
          ...(dto.partySize !== undefined ? { partySize: dto.partySize } : {}),
          // A smaller group owes less. A bigger one still owes only what the guest agreed to.
          ...(dto.partySize !== undefined && dto.partySize < current.partySize && current.feeTotal !== null && current.cardStatus !== BookingCardStatus.CHARGED
            ? { feeTotal: Math.round((current.feeTotal * dto.partySize) / current.partySize) }
            : {}),
          ...(dto.notes !== undefined ? { notes: dto.notes ?? null } : {}),
          tableId: tableId ?? null,
          reservationDate,
          durationMinutes,
          status,
          ...(dto.customerName ? { customerName: dto.customerName } : {}),
          ...(dto.customerEmail !== undefined ? { customerEmail: dto.customerEmail } : {}),
          ...(dto.customerPhone !== undefined ? { customerPhone: dto.customerPhone } : {})
        },
        include: { branch: true, table: true }
      });
      const leftTable = current.status === ReservationStatus.SEATED && (!seated || tableId !== current.tableId);
      if (leftTable && current.tableId) await releaseTable(tx, current.tableId);
      return saved;
    });
    const moved = updated.reservationDate.getTime() !== reservation.reservationDate.getTime();
    if (updated.status !== reservation.status || (moved && updated.status === ReservationStatus.CONFIRMED)) {
      await this.sendEmails(updated, false);
    }
    return updated;
  }

  async deleteReservation(id: string, ctx: AuthUserContext) {
    const reservation = await this.prisma.reservation.findFirst({ where: { id, deletedAt: null } });
    if (!reservation) throw new NotFoundException("Reservation not found");
    await this.ensureRestaurantAccess(ctx, reservation.restaurantId);
    return this.prisma.reservation.update({ where: { id }, data: { deletedAt: new Date() } });
  }
}
