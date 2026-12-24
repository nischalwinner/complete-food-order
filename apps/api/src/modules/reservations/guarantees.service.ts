import { ConflictException, HttpException, HttpStatus, Injectable, Logger, NotFoundException, OnModuleDestroy, OnModuleInit, ServiceUnavailableException } from "@nestjs/common";
import { BookingCardStatus, Reservation, ReservationStatus, Restaurant } from "@prisma/client";
import { randomUUID } from "crypto";
import { EmailsService } from "../emails/emails.service";
import { PaymentAccountsService } from "../orders/payment-accounts.service";
import { isCardRefusal, StripeGateway } from "../orders/stripe.gateway";
import { PrismaService } from "../prisma/prisma.service";
import { bookingUrl, cardRequestEmail, feeChargedEmail, feeTerms, guestCancelledAlertEmail } from "./reservation-emails";
import { ReservationsService } from "./reservations.service";

const MINUTE = 60_000;
/** Stripe needs card pages to stay open for at least 30 minutes. */
const CARD_PAGE_MINUTES = 31;
/** A little longer than the card page, so a card saved at the last moment still counts. */
const HOLD_MINUTES = 35;
const LINK_HOURS = 23;
const SWEEP_MS = MINUTE;

const OPEN_STATUSES: ReservationStatus[] = [ReservationStatus.PENDING, ReservationStatus.CONFIRMED];

type FeeFacts = Pick<Reservation, "status" | "reservationDate" | "cancelledAt" | "feeNoticeHours">;

/** Whether cancelling at this moment is too late to be free. */
export function isLate(reservationDate: Date, noticeHours: number, at: Date): boolean {
  return at.getTime() > reservationDate.getTime() - noticeHours * 60 * MINUTE;
}

export function feeApplies({ status, reservationDate, cancelledAt, feeNoticeHours }: FeeFacts, now = new Date()): boolean {
  if (status === ReservationStatus.NO_SHOW) return reservationDate <= now;
  return status === ReservationStatus.CANCELLED && cancelledAt !== null && feeNoticeHours !== null && isLate(reservationDate, feeNoticeHours, cancelledAt);
}

/** Cards that guarantee larger bookings, and the fee for missing one. */
@Injectable()
export class GuaranteesService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(GuaranteesService.name);
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly stripe: StripeGateway,
    private readonly accounts: PaymentAccountsService,
    private readonly emails: EmailsService,
    private readonly reservations: ReservationsService
  ) {}

  onModuleInit(): void {
    if (!this.stripe.isConfigured()) return;
    this.timer = setInterval(() => void this.releaseUnfinished(), SWEEP_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  termsFor(restaurant: Restaurant): { over: number; feePerPerson: number; noticeHours: number } | null {
    if (restaurant.cardGuaranteeOver === null || !this.accounts.accountFor(restaurant)) return null;
    return { over: restaurant.cardGuaranteeOver, feePerPerson: restaurant.noShowFee, noticeHours: restaurant.cancelNoticeHours };
  }

  holdFields(feeTotal: number, feeNoticeHours: number) {
    return { cardStatus: BookingCardStatus.WAITING, feeTotal, feeNoticeHours, holdUntil: new Date(Date.now() + HOLD_MINUTES * MINUTE) };
  }

  /** Gives the guest the card page, or frees the table straight away if Stripe can't make one. */
  async startHold(reservation: Reservation): Promise<string> {
    try {
      return await this.createCardPage(reservation, new Date(Date.now() + CARD_PAGE_MINUTES * MINUTE));
    } catch (error) {
      await this.prisma.reservation.delete({ where: { id: reservation.id } });
      throw error;
    }
  }

  /** For bookings taken by phone or at the door. */
  async requestCard(reservation: Reservation): Promise<{ url: string; email: { status: string } | null }> {
    const restaurant = await this.prisma.restaurant.findUniqueOrThrow({ where: { id: reservation.restaurantId } });
    if (!OPEN_STATUSES.includes(reservation.status) || reservation.reservationDate <= new Date()) {
      throw new ConflictException("Only upcoming bookings can be asked for a card.");
    }
    if (reservation.cardStatus === BookingCardStatus.SAVED || reservation.cardStatus === BookingCardStatus.CHARGED) {
      throw new ConflictException("This booking already has a card.");
    }
    this.accountOrFail(restaurant);
    const updated = await this.prisma.reservation.update({
      where: { id: reservation.id },
      data: {
        manageToken: reservation.manageToken ?? randomUUID(),
        cardStatus: BookingCardStatus.WAITING,
        feeTotal: restaurant.noShowFee * reservation.partySize,
        feeNoticeHours: restaurant.cancelNoticeHours
      }
    });
    // Opened now so a problem with Stripe shows up here rather than for the guest.
    await this.createCardPage(updated, new Date(Date.now() + LINK_HOURS * 60 * MINUTE));
    const url = bookingUrl(updated.manageToken as string);
    if (!updated.customerEmail) return { url, email: null };
    const { status } = await this.emails.send({
      restaurantId: restaurant.id,
      to: updated.customerEmail,
      ...cardRequestEmail(updated, restaurant, this.termsText(updated, restaurant), url)
    });
    return { url, email: { status } };
  }

  async view(token: string) {
    const { reservation, restaurant } = await this.findByToken(token);
    const { feeTotal, feeNoticeHours } = reservation;
    const open = OPEN_STATUSES.includes(reservation.status);
    const late = open ? feeNoticeHours !== null && isLate(reservation.reservationDate, feeNoticeHours, new Date()) : feeApplies(reservation);
    return {
      status: reservation.status,
      time: reservation.reservationDate,
      partySize: reservation.partySize,
      customerName: reservation.customerName,
      cardStatus: reservation.cardStatus,
      feeTotal,
      feeNoticeHours,
      holdUntil: reservation.holdUntil,
      /** While the booking is open: whether cancelling now would cost the fee. */
      feeAppliesNow: reservation.cardStatus === BookingCardStatus.SAVED && late,
      canCancel: open && reservation.reservationDate > new Date(),
      restaurant: {
        name: restaurant.name,
        slug: restaurant.slug,
        phone: restaurant.phone,
        address: restaurant.address,
        timezone: restaurant.timezone,
        currency: restaurant.currency
      }
    };
  }

  async openCardPage(token: string): Promise<{ cardUrl: string }> {
    const { reservation, restaurant } = await this.findByToken(token);
    if (reservation.cardStatus !== BookingCardStatus.WAITING || !OPEN_STATUSES.includes(reservation.status) || reservation.reservationDate <= new Date()) {
      throw new ConflictException("This booking doesn't need a card.");
    }
    const current = reservation.stripeSetupId ? await this.stripe.getCardSetup(this.accountOrFail(restaurant), reservation.stripeSetupId) : null;
    if (current?.url) return { cardUrl: current.url };
    if (reservation.holdUntil) throw new ConflictException("This booking has run out of time. Please book again.");
    return { cardUrl: await this.createCardPage(reservation, new Date(Date.now() + LINK_HOURS * 60 * MINUTE)) };
  }

  async cancelByGuest(token: string) {
    const { reservation, restaurant } = await this.findByToken(token);
    const now = new Date();
    const { count } = await this.prisma.reservation.updateMany({
      where: { id: reservation.id, status: { in: OPEN_STATUSES }, reservationDate: { gt: now } },
      data: { status: ReservationStatus.CANCELLED, cancelledAt: now, holdUntil: null }
    });
    if (count === 0) throw new ConflictException("This booking can't be cancelled online any more. Please call the restaurant.");
    const cancelled = await this.prisma.reservation.findUniqueOrThrow({ where: { id: reservation.id } });
    // An unfinished online booking was never announced, so its cancellation isn't either.
    if (!reservation.holdUntil) {
      await this.reservations.sendEmails(cancelled, false);
      const late = cancelled.cardStatus === BookingCardStatus.SAVED && feeApplies(cancelled);
      this.emails.notify({ restaurantId: restaurant.id, to: restaurant.email, ...guestCancelledAlertEmail(cancelled, restaurant, late) });
    }
    return this.view(token);
  }

  async chargeFee(reservation: Reservation): Promise<Reservation> {
    const { id, feeTotal, stripeCustomerId, stripePaymentMethodId, feeAttempts } = reservation;
    if (reservation.cardStatus === BookingCardStatus.CHARGED) throw new ConflictException("The fee was already charged.");
    if (reservation.cardStatus !== BookingCardStatus.SAVED || !feeTotal || !stripeCustomerId || !stripePaymentMethodId) {
      throw new ConflictException("There is no saved card for this booking.");
    }
    if (!feeApplies(reservation)) throw new ConflictException("The fee only applies to a no-show or a late cancellation.");
    const restaurant = await this.prisma.restaurant.findUniqueOrThrow({ where: { id: reservation.restaurantId } });

    const account = this.accountOrFail(restaurant);
    let feeIntentId: string;
    try {
      feeIntentId = await this.stripe.chargeSavedCard({
        account,
        key: `booking_fee_${id}_${feeAttempts}`,
        amount: feeTotal,
        currency: restaurant.currency,
        customerId: stripeCustomerId,
        paymentMethodId: stripePaymentMethodId,
        description: `${restaurant.name}: booking fee, ${reservation.partySize} guests`
      });
    } catch (error) {
      if (!isCardRefusal(error)) throw error;
      // Stripe repeats its answer for the same key, so the next try needs a new one.
      await this.prisma.reservation.updateMany({ where: { id, feeAttempts }, data: { feeAttempts: { increment: 1 } } });
      throw new HttpException("The guest's bank refused the charge. You can try again later or contact the guest.", HttpStatus.PAYMENT_REQUIRED);
    }
    const { count } = await this.prisma.reservation.updateMany({
      where: { id, cardStatus: BookingCardStatus.SAVED },
      data: { cardStatus: BookingCardStatus.CHARGED, feeIntentId }
    });
    if (count === 1) this.emails.notify({ restaurantId: restaurant.id, to: reservation.customerEmail, ...feeChargedEmail(reservation, restaurant, feeTotal) });
    return this.prisma.reservation.findUniqueOrThrow({ where: { id } });
  }

  async syncSession(sessionId: string): Promise<void> {
    const reservation = await this.prisma.reservation.findUnique({ where: { stripeSetupId: sessionId } });
    if (reservation) await this.sync(reservation);
  }

  /** Frees tables held for guests who never finished adding a card. */
  async releaseUnfinished(): Promise<void> {
    try {
      const expired = await this.prisma.reservation.findMany({ where: { holdUntil: { lt: new Date() }, cardStatus: BookingCardStatus.WAITING } });
      for (const reservation of expired) await this.releaseIfUnfinished(reservation);
    } catch (error) {
      this.logger.warn(`Could not look for unfinished bookings: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /** One restaurant's Stripe trouble must not keep other restaurants' tables held. */
  private async releaseIfUnfinished(reservation: Reservation): Promise<void> {
    try {
      // If Stripe can't be reached the table stays held until the next round.
      if (await this.sync(reservation)) return;
      await this.prisma.reservation.updateMany({
        where: { id: reservation.id, cardStatus: BookingCardStatus.WAITING, holdUntil: { not: null } },
        data: { status: ReservationStatus.CANCELLED, cancelledAt: new Date(), holdUntil: null, cardStatus: BookingCardStatus.NONE }
      });
    } catch (error) {
      this.logger.warn(`Could not release booking ${reservation.id}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  private accountOrFail(restaurant: Restaurant): string {
    const account = this.accounts.accountFor(restaurant);
    if (!account) throw new ServiceUnavailableException("This restaurant hasn't set up online card payments yet.");
    return account;
  }

  private termsText(reservation: Reservation, restaurant: Restaurant): string {
    return feeTerms(reservation.feeTotal ?? 0, reservation.feeNoticeHours ?? 0, reservation.partySize, restaurant);
  }

  private async createCardPage(reservation: Reservation, expiresAt: Date): Promise<string> {
    const restaurant = await this.prisma.restaurant.findUniqueOrThrow({ where: { id: reservation.restaurantId } });
    const session = await this.stripe.createCardSetup({
      account: this.accountOrFail(restaurant),
      reference: reservation.id,
      email: reservation.customerEmail,
      terms: this.termsText(reservation, restaurant),
      returnUrl: bookingUrl(reservation.manageToken as string),
      expiresAt
    });
    await this.prisma.reservation.update({ where: { id: reservation.id }, data: { stripeSetupId: session.id } });
    return session.url;
  }

  /** Records a card the guest has saved. Returns whether there is one. */
  private async sync(reservation: Reservation): Promise<boolean> {
    if (reservation.cardStatus !== BookingCardStatus.WAITING) return true;
    if (!reservation.stripeSetupId) return false;
    const { autoConfirmBookings, stripeAccountId } = await this.prisma.restaurant.findUniqueOrThrow({ where: { id: reservation.restaurantId } });
    if (!stripeAccountId) return false;
    const setup = await this.stripe.getCardSetup(stripeAccountId, reservation.stripeSetupId);
    if (!setup.saved || !setup.customerId || !setup.paymentMethodId) return false;
    const { count } = await this.prisma.reservation.updateMany({
      where: { id: reservation.id, cardStatus: BookingCardStatus.WAITING },
      data: {
        cardStatus: BookingCardStatus.SAVED,
        stripeCustomerId: setup.customerId,
        stripePaymentMethodId: setup.paymentMethodId,
        holdUntil: null
      }
    });
    if (count === 0 || !reservation.holdUntil) return true;
    if (autoConfirmBookings) {
      await this.prisma.reservation.updateMany({ where: { id: reservation.id, status: ReservationStatus.PENDING }, data: { status: ReservationStatus.CONFIRMED } });
    }
    await this.reservations.sendEmails(await this.prisma.reservation.findUniqueOrThrow({ where: { id: reservation.id } }), true);
    return true;
  }

  private async findByToken(token: string): Promise<{ reservation: Reservation; restaurant: Restaurant }> {
    const where = { manageToken: token, deletedAt: null };
    const found = await this.prisma.reservation.findFirst({ where });
    if (!found) throw new NotFoundException("Booking not found");
    try {
      await this.sync(found);
    } catch (error) {
      this.logger.warn(`Could not check the card for booking ${found.id}: ${error instanceof Error ? error.message : String(error)}`);
    }
    const { restaurant, ...reservation } = await this.prisma.reservation.findFirstOrThrow({ where, include: { restaurant: true } });
    return { reservation, restaurant };
  }
}
