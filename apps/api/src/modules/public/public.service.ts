import { randomUUID } from "crypto";
import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { OrderSource, OrderStatus, OrderType, ReservationStatus, Restaurant, TableStatus } from "@prisma/client";
import { formatMinor, toMinor } from "../common/money";
import { surchargeRateAt } from "../common/surcharge";
import { addDays, bookingSlots, isOpenAt, localParts, parseHours } from "../common/time";
import { OrdersService, subtotalOf } from "../orders/orders.service";
import { PaymentsService } from "../orders/payments.service";
import { GuaranteesService } from "../reservations/guarantees.service";
import { PrismaService } from "../prisma/prisma.service";
import { reservationOverlaps, ReservationsService } from "../reservations/reservations.service";
import { PlaceBookingDto, PlaceOrderDto } from "./dto/public.dto";

const BOOKING_MINUTES = 90;
const BOOKING_HORIZON_DAYS = 90;
const DAY_MS = 86_400_000;

@Injectable()
export class PublicService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orders: OrdersService,
    private readonly payments: PaymentsService,
    private readonly reservations: ReservationsService,
    private readonly guarantees: GuaranteesService
  ) {}

  private async findRestaurant(slug: string): Promise<Restaurant> {
    const restaurant = await this.prisma.restaurant.findFirst({ where: { slug, deletedAt: null } });
    if (!restaurant || !(restaurant.onlineOrderingEnabled || restaurant.onlineBookingEnabled)) {
      throw new NotFoundException("We couldn't find that restaurant.");
    }
    return restaurant;
  }

  async getRestaurant(slug: string) {
    const restaurant = await this.findRestaurant(slug);
    const hours = parseHours(restaurant.openingHours);
    const active = { isActive: true, deletedAt: null };
    const onlineItems = { ...active, availableOnline: true };
    const categories = await this.prisma.menuCategory.findMany({
      where: { restaurantId: restaurant.id, ...active, items: { some: onlineItems } },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      include: {
        items: {
          where: onlineItems,
          orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
          include: { modifiers: { where: { modifier: active }, include: { modifier: true } } }
        }
      }
    });
    return {
      name: restaurant.name,
      slug: restaurant.slug,
      currency: restaurant.currency,
      phone: restaurant.phone,
      address: restaurant.address,
      timezone: restaurant.timezone,
      today: localParts(new Date(), restaurant.timezone).date,
      openingHours: hours,
      isOpen: isOpenAt(new Date(), hours, restaurant.timezone),
      orderingEnabled: restaurant.onlineOrderingEnabled,
      bookingEnabled: restaurant.onlineBookingEnabled,
      deliveryEnabled: restaurant.deliveryEnabled,
      deliveryFee: restaurant.deliveryFee,
      minimumOrder: restaurant.minimumOrder,
      surchargeRate: surchargeRateAt(restaurant, new Date()),
      prepMinutes: restaurant.prepMinutes,
      maxPartySize: restaurant.maxPartySize,
      cardGuarantee: this.guarantees.termsFor(restaurant),
      onlinePaymentsAvailable: this.payments.onlinePaymentsAvailable(restaurant),
      categories: categories.map((category) => ({
        id: category.id,
        name: category.name,
        description: category.description,
        items: category.items.map((item) => ({
          id: item.id,
          name: item.name,
          description: item.description,
          imageUrl: item.imageUrl,
          allergens: item.allergens,
          price: toMinor(item.price, restaurant.currency),
          modifiers: item.modifiers.map(({ modifier }) => ({
            id: modifier.id,
            name: modifier.name,
            price: toMinor(modifier.price, restaurant.currency)
          }))
        }))
      }))
    };
  }

  async placeOrder(slug: string, dto: PlaceOrderDto) {
    const restaurant = await this.findRestaurant(slug);
    if (!restaurant.onlineOrderingEnabled) throw new ConflictException("Online ordering is switched off right now.");
    if (!isOpenAt(new Date(), parseHours(restaurant.openingHours), restaurant.timezone)) {
      throw new ConflictException("The restaurant is closed right now. Please order during opening hours.");
    }
    if (dto.type === OrderType.DELIVERY && !restaurant.deliveryEnabled) {
      throw new BadRequestException("This restaurant doesn't deliver. Choose collection instead.");
    }
    if (dto.payOnline && !this.payments.onlinePaymentsAvailable(restaurant)) {
      throw new BadRequestException("Card payment isn't available online. Choose to pay when you receive your order.");
    }
    const { items, payOnline, ...details } = dto;
    const lines = await this.orders.priceLines(restaurant, items, true);
    if (subtotalOf(lines) < restaurant.minimumOrder) {
      throw new BadRequestException(`The minimum order is ${formatMinor(restaurant.minimumOrder, restaurant.currency)}.`);
    }
    const order = await this.orders.create(restaurant, lines, {
      ...details,
      source: OrderSource.ONLINE,
      // Hidden from the restaurant until the card payment goes through.
      status: payOnline ? OrderStatus.PENDING_PAYMENT : OrderStatus.NEW,
      deliveryFee: dto.type === OrderType.DELIVERY ? restaurant.deliveryFee : 0
    });
    if (payOnline) {
      return { trackingToken: order.trackingToken, checkoutUrl: await this.payments.startCheckout(order) };
    }
    this.payments.announce(
      await this.prisma.order.findUniqueOrThrow({ where: { id: order.id }, include: { items: true, restaurant: true } })
    );
    return { trackingToken: order.trackingToken, checkoutUrl: null };
  }

  /** For guests who left the card page without paying. */
  async retryPayment(trackingToken: string) {
    const order = await this.prisma.order.findUnique({ where: { trackingToken } });
    if (!order) throw new NotFoundException("Order not found");
    if (order.status !== OrderStatus.PENDING_PAYMENT) throw new ConflictException("This order doesn't need a card payment.");
    return { checkoutUrl: await this.payments.startCheckout(order) };
  }

  async trackOrder(trackingToken: string) {
    const found = await this.prisma.order.findUnique({ where: { trackingToken } });
    if (!found) throw new NotFoundException("Order not found");
    await this.payments.syncOrder(found.id);
    const order = await this.prisma.order.findUniqueOrThrow({
      where: { trackingToken },
      include: { items: { orderBy: { createdAt: "asc" } }, restaurant: true }
    });
    return {
      number: order.number,
      status: order.status,
      type: order.type,
      currency: order.currency,
      discount: order.discount,
      surcharge: order.surcharge,
      surchargeRate: order.surchargeRate,
      deliveryFee: order.deliveryFee,
      total: order.total,
      amountPaid: order.amountPaid,
      createdAt: order.createdAt,
      items: order.items.map(({ name, quantity, unitPrice, modifiers, notes }) => ({ name, quantity, unitPrice, modifiers, notes })),
      restaurant: {
        name: order.restaurant.name,
        slug: order.restaurant.slug,
        phone: order.restaurant.phone,
        address: order.restaurant.address,
        prepMinutes: order.restaurant.prepMinutes
      }
    };
  }

  async availability(slug: string, date: string, partySize: number) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) throw new BadRequestException("Choose a valid date.");
    const restaurant = await this.findRestaurant(slug);
    const slots = await this.freeSlots(restaurant, date, partySize);
    return slots.map(({ time, tableIds }) => ({
      time: time.toISOString(),
      label: localParts(time, restaurant.timezone).time,
      available: tableIds.length > 0
    }));
  }

  private async freeSlots(restaurant: Restaurant, date: string, partySize: number) {
    const now = new Date();
    if (!restaurant.onlineBookingEnabled) throw new ConflictException("Online booking is switched off right now.");
    if (!Number.isInteger(partySize) || partySize < 1 || partySize > restaurant.maxPartySize) {
      throw new BadRequestException(`Online booking is for up to ${restaurant.maxPartySize} guests. Call us for larger groups.`);
    }
    if (date > addDays(localParts(now, restaurant.timezone).date, BOOKING_HORIZON_DAYS)) return [];
    const times = bookingSlots(date, parseHours(restaurant.openingHours), restaurant.timezone, now);
    const [first, last] = [times[0], times[times.length - 1]];
    if (!first || !last) return [];

    const [tables, booked] = await Promise.all([
      this.prisma.restaurantTable.findMany({
        where: {
          restaurantId: restaurant.id,
          deletedAt: null,
          capacity: { gte: partySize },
          status: { not: TableStatus.OUT_OF_SERVICE }
        },
        orderBy: { capacity: "asc" },
        select: { id: true }
      }),
      this.prisma.reservation.findMany({
        where: {
          restaurantId: restaurant.id,
          deletedAt: null,
          status: { in: [ReservationStatus.PENDING, ReservationStatus.CONFIRMED, ReservationStatus.SEATED] },
          reservationDate: { gte: new Date(first.getTime() - DAY_MS), lt: new Date(last.getTime() + DAY_MS) }
        },
        select: { tableId: true, reservationDate: true, durationMinutes: true }
      })
    ]);
    return times.map((time) => {
      const end = new Date(time.getTime() + BOOKING_MINUTES * 60_000);
      const clashes = booked.filter((other) => reservationOverlaps(time, end, other.reservationDate, other.durationMinutes));
      const taken = new Set(clashes.map((other) => other.tableId));
      const free = tables.filter((table) => !taken.has(table.id)).map((table) => table.id);
      // Bookings still waiting for a table will need one of the free ones.
      const waiting = clashes.filter((other) => other.tableId === null).length;
      return { time, tableIds: free.slice(0, Math.max(0, free.length - waiting)) };
    });
  }

  async placeBooking(slug: string, dto: PlaceBookingDto) {
    const restaurant = await this.findRestaurant(slug);
    const time = new Date(dto.time);
    const localDate = localParts(time, restaurant.timezone).date;
    // Late-night slots belong to the opening period that started the day before.
    const candidates = [
      ...(await this.freeSlots(restaurant, localDate, dto.partySize)),
      ...(await this.freeSlots(restaurant, addDays(localDate, -1), dto.partySize))
    ];
    const slot = candidates.find((candidate) => candidate.time.getTime() === time.getTime());
    if (!slot) throw new BadRequestException("That time isn't available. Please choose another.");

    const guarantee = this.guarantees.termsFor(restaurant);
    const feeTotal = guarantee && dto.partySize > guarantee.over ? guarantee.feePerPerson * dto.partySize : null;
    if (feeTotal !== null && dto.acceptedFee !== feeTotal) {
      throw new ConflictException("Please check the booking terms again. Reload the page to see the current fee.");
    }

    for (const tableId of slot.tableIds) {
      try {
        const booking = await this.reservations.insertReservation({
          restaurantId: restaurant.id,
          tableId,
          customerName: dto.customerName,
          customerEmail: dto.customerEmail.toLowerCase(),
          customerPhone: dto.customerPhone,
          partySize: dto.partySize,
          reservationDate: time,
          durationMinutes: BOOKING_MINUTES,
          status: restaurant.autoConfirmBookings && feeTotal === null ? ReservationStatus.CONFIRMED : ReservationStatus.PENDING,
          notes: dto.notes?.trim() || null,
          manageToken: randomUUID(),
          ...(guarantee && feeTotal !== null ? this.guarantees.holdFields(feeTotal, guarantee.noticeHours) : {})
        }, { alertRestaurant: true, notify: feeTotal === null });
        const result = { status: booking.status, time: booking.reservationDate, partySize: booking.partySize, manageToken: booking.manageToken };
        return { ...result, cardUrl: feeTotal === null ? null : await this.guarantees.startHold(booking) };
      } catch (error) {
        // Someone else took this table a moment ago, so try the next one.
        if (!(error instanceof ConflictException)) throw error;
      }
    }
    throw new ConflictException("Sorry, that time has just been taken. Please choose another.");
  }
}
