import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { ReservationStatus, WaitlistStatus } from "@prisma/client";
import { AuthUserContext } from "../auth/types";
import { assertRestaurantAccess } from "../common/access";
import { EmailsService } from "../emails/emails.service";
import { PrismaService } from "../prisma/prisma.service";
import { ReservationsService } from "../reservations/reservations.service";
import { AddToWaitlistDto, SeatFromWaitlistDto } from "./waitlist.dto";

const ACTIVE: WaitlistStatus[] = [WaitlistStatus.WAITING, WaitlistStatus.NOTIFIED];

@Injectable()
export class WaitlistService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reservations: ReservationsService,
    private readonly emails: EmailsService
  ) {}

  list(ctx: AuthUserContext, restaurantId: string) {
    assertRestaurantAccess(ctx, restaurantId);
    return this.prisma.waitlistEntry.findMany({
      where: { restaurantId, status: { in: ACTIVE } },
      orderBy: { createdAt: "asc" }
    });
  }

  add(ctx: AuthUserContext, dto: AddToWaitlistDto) {
    assertRestaurantAccess(ctx, dto.restaurantId);
    return this.prisma.waitlistEntry.create({ data: dto });
  }

  async notify(ctx: AuthUserContext, id: string) {
    const entry = await this.find(ctx, id);
    const restaurant = await this.prisma.restaurant.findUniqueOrThrow({ where: { id: entry.restaurantId } });
    this.emails.notify({
      restaurantId: restaurant.id,
      to: entry.customerEmail,
      kind: "TABLE_READY",
      subject: `Your table at ${restaurant.name} is ready`,
      body: `Hi ${entry.customerName},\n\nYour table for ${entry.partySize} is ready. Please come to the front desk.`
    });
    return this.prisma.waitlistEntry.update({ where: { id }, data: { status: WaitlistStatus.NOTIFIED } });
  }

  async leave(ctx: AuthUserContext, id: string) {
    await this.find(ctx, id);
    return this.prisma.waitlistEntry.update({ where: { id }, data: { status: WaitlistStatus.LEFT } });
  }

  async seat(ctx: AuthUserContext, id: string, dto: SeatFromWaitlistDto) {
    const entry = await this.find(ctx, id);
    // Claim the entry first so two hosts can't seat the same party twice.
    const claimed = await this.prisma.waitlistEntry.updateMany({
      where: { id, status: { in: ACTIVE } },
      data: { status: WaitlistStatus.SEATED }
    });
    if (claimed.count === 0) throw new ConflictException("This party is no longer waiting.");
    try {
      return await this.reservations.createReservation(
        {
          restaurantId: entry.restaurantId,
          tableId: dto.tableId,
          customerName: entry.customerName,
          partySize: entry.partySize,
          reservationTime: new Date().toISOString(),
          durationMinutes: dto.durationMinutes ?? 90,
          status: ReservationStatus.SEATED,
          ...(entry.customerPhone ? { customerPhone: entry.customerPhone } : {}),
          ...(entry.customerEmail ? { customerEmail: entry.customerEmail } : {}),
          ...(entry.notes ? { notes: entry.notes } : {})
        },
        ctx
      );
    } catch (error) {
      await this.prisma.waitlistEntry.update({ where: { id }, data: { status: entry.status } });
      throw error;
    }
  }

  private async find(ctx: AuthUserContext, id: string) {
    const entry = await this.prisma.waitlistEntry.findUnique({ where: { id } });
    if (!entry) throw new NotFoundException("Waitlist entry not found");
    assertRestaurantAccess(ctx, entry.restaurantId);
    if (!ACTIVE.includes(entry.status)) throw new ConflictException("This party is no longer waiting.");
    return entry;
  }
}
