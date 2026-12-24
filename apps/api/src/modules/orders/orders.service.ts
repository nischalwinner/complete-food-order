import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import {
  Order,
  OrderSource,
  OrderStatus,
  OrderType,
  PaymentState,
  Prisma,
  ReservationStatus,
  Restaurant,
  TableStatus
} from "@prisma/client";
import { AuthUserContext } from "../auth/types";
import { assertRestaurantAccess } from "../common/access";
import { toMinor } from "../common/money";
import { orderTotals, surchargeRateAt } from "../common/surcharge";
import { releaseTable } from "../common/tables";
import { addDays, localParts, zonedToUtc } from "../common/time";
import { EmailsService } from "../emails/emails.service";
import { PrismaService } from "../prisma/prisma.service";
import { CreateOrderDto, DiscountDto, OrderLineDto, StaffLinesDto } from "./dto/orders.dto";
import { paymentLinkEmail, receiptEmail, statusEmail } from "./order-emails";
import { lockOrder, PaymentsService } from "./payments.service";

const OPEN_STATUSES: OrderStatus[] = [OrderStatus.NEW, OrderStatus.PREPARING, OrderStatus.READY];
const HISTORY_LIMIT = 200;
const CONTACT_LIMIT = 5000;

const NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  PENDING_PAYMENT: [OrderStatus.CANCELLED],
  NEW: [OrderStatus.PREPARING, OrderStatus.READY, OrderStatus.COMPLETED, OrderStatus.CANCELLED],
  PREPARING: [OrderStatus.READY, OrderStatus.COMPLETED, OrderStatus.CANCELLED],
  READY: [OrderStatus.PREPARING, OrderStatus.COMPLETED, OrderStatus.CANCELLED],
  COMPLETED: [],
  CANCELLED: []
};

const DETAILS = {
  items: { orderBy: { createdAt: "asc" } },
  payments: { orderBy: { createdAt: "asc" } },
  table: { select: { id: true, tableNumber: true, name: true } }
} satisfies Prisma.OrderInclude;

export type NewOrder = Omit<CreateOrderDto, "restaurantId" | "items" | "customItems"> & {
  source: OrderSource;
  status: OrderStatus;
  deliveryFee: number;
  createdById?: string;
};

type PricedLine = Omit<Prisma.OrderItemUncheckedCreateWithoutOrderInput, "unitPrice" | "quantity"> & {
  unitPrice: number;
  quantity: number;
};

export function subtotalOf(lines: Array<{ unitPrice: number; quantity: number }>): number {
  return lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
}

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly payments: PaymentsService,
    private readonly emails: EmailsService
  ) {}

  async list(ctx: AuthUserContext, restaurantId: string, scope: "open" | "history") {
    assertRestaurantAccess(ctx, restaurantId);
    return this.prisma.order.findMany({
      where: {
        restaurantId,
        status: { in: scope === "open" ? OPEN_STATUSES : [OrderStatus.COMPLETED, OrderStatus.CANCELLED] }
      },
      include: DETAILS,
      orderBy: { createdAt: scope === "open" ? "asc" : "desc" },
      ...(scope === "history" ? { take: HISTORY_LIMIT } : {})
    });
  }

  async get(ctx: AuthUserContext, id: string) {
    const order = await this.prisma.order.findUnique({ where: { id }, include: DETAILS });
    if (!order) throw new NotFoundException("Order not found");
    assertRestaurantAccess(ctx, order.restaurantId);
    return order;
  }

  async createByStaff(ctx: AuthUserContext, dto: CreateOrderDto) {
    assertRestaurantAccess(ctx, dto.restaurantId);
    const restaurant = await this.prisma.restaurant.findFirst({ where: { id: dto.restaurantId, deletedAt: null } });
    if (!restaurant) throw new NotFoundException("Restaurant not found");
    const details = {
      type: dto.type,
      ...(dto.tableId ? { tableId: dto.tableId } : {}),
      ...(dto.customerName ? { customerName: dto.customerName } : {}),
      ...(dto.customerEmail ? { customerEmail: dto.customerEmail } : {}),
      ...(dto.customerPhone ? { customerPhone: dto.customerPhone } : {}),
      ...(dto.deliveryAddress ? { deliveryAddress: dto.deliveryAddress } : {}),
      ...(dto.notes ? { notes: dto.notes } : {})
    };
    if (dto.type === OrderType.DINE_IN && dto.tableId) {
      const table = await this.prisma.restaurantTable.findFirst({
        where: { id: dto.tableId, restaurantId: restaurant.id, deletedAt: null }
      });
      if (!table) throw new NotFoundException("Table not found");
    }
    const order = await this.create(restaurant, await this.staffLines(restaurant, dto), {
      ...details,
      source: OrderSource.STAFF,
      status: OrderStatus.NEW,
      deliveryFee: dto.type === OrderType.DELIVERY ? restaurant.deliveryFee : 0,
      createdById: ctx.sub
    });
    return this.get(ctx, order.id);
  }

  async create(restaurant: Restaurant, lines: PricedLine[], details: NewOrder): Promise<Order> {
    if (details.type === OrderType.DELIVERY && !details.deliveryAddress?.trim()) {
      throw new BadRequestException("Enter a delivery address.");
    }
    const tableId = details.type === OrderType.DINE_IN ? details.tableId ?? null : null;
    const subtotal = subtotalOf(lines);
    const surchargeRate = surchargeRateAt(restaurant, new Date());

    return this.prisma.$transaction(async (tx) => {
      // Order numbers count up per restaurant, so only one order per restaurant is numbered at a time.
      await tx.$queryRaw`SELECT id FROM Restaurant WHERE id = ${restaurant.id} FOR UPDATE`;
      const last = await tx.order.aggregate({ where: { restaurantId: restaurant.id }, _max: { number: true } });
      if (tableId) {
        await tx.restaurantTable.update({ where: { id: tableId }, data: { status: TableStatus.OCCUPIED } });
      }
      return tx.order.create({
        data: {
          restaurantId: restaurant.id,
          tableId,
          number: (last._max.number ?? 0) + 1,
          type: details.type,
          source: details.source,
          status: details.status,
          customerName: details.customerName?.trim() || null,
          customerEmail: details.customerEmail?.trim().toLowerCase() || null,
          customerPhone: details.customerPhone?.trim() || null,
          deliveryAddress: details.type === OrderType.DELIVERY ? details.deliveryAddress ?? null : null,
          notes: details.notes?.trim() || null,
          currency: restaurant.currency,
          subtotal,
          deliveryFee: details.deliveryFee,
          surchargeRate,
          ...orderTotals({ subtotal, discount: 0, surchargeRate, deliveryFee: details.deliveryFee }),
          createdById: details.createdById ?? null,
          items: { create: lines }
        }
      });
    });
  }

  private async staffLines(restaurant: Restaurant, dto: StaffLinesDto): Promise<PricedLine[]> {
    const lines = [...(await this.priceLines(restaurant, dto.items)), ...(dto.customItems ?? [])];
    if (lines.length === 0) throw new BadRequestException("Add at least one item.");
    return lines;
  }

  /** Prices always come from the menu, never from the request. */
  async priceLines(restaurant: Restaurant, lines: OrderLineDto[], online = false): Promise<PricedLine[]> {
    const menuItems = await this.prisma.menuItem.findMany({
      where: {
        id: { in: lines.map((line) => line.menuItemId) },
        restaurantId: restaurant.id,
        isActive: true,
        ...(online ? { availableOnline: true } : {}),
        deletedAt: null,
        category: { isActive: true, deletedAt: null }
      },
      include: { modifiers: { include: { modifier: true } } }
    });
    const byId = new Map(menuItems.map((item) => [item.id, item]));

    return lines.map((line) => {
      const item = byId.get(line.menuItemId);
      if (!item) throw new BadRequestException("An item in this order is no longer available. Refresh the menu and try again.");
      const modifiers = (line.modifierIds ?? []).map((id) => {
        const modifier = item.modifiers.find((link) => link.modifierId === id)?.modifier;
        if (!modifier || !modifier.isActive || modifier.deletedAt) {
          throw new BadRequestException(`An extra chosen for ${item.name} is no longer available.`);
        }
        return { name: modifier.name, price: toMinor(modifier.price, restaurant.currency) };
      });
      return {
        menuItemId: item.id,
        name: item.name,
        unitPrice: toMinor(item.price, restaurant.currency) + modifiers.reduce((sum, modifier) => sum + modifier.price, 0),
        quantity: line.quantity,
        notes: line.notes?.trim() || null,
        ...(modifiers.length ? { modifiers } : {})
      };
    });
  }

  async addItems(ctx: AuthUserContext, id: string, dto: StaffLinesDto) {
    const order = await this.get(ctx, id);
    const restaurant = await this.prisma.restaurant.findUniqueOrThrow({ where: { id: order.restaurantId } });
    const priced = await this.staffLines(restaurant, dto);
    await this.payments.closeOpenCheckouts(id);
    await this.prisma.$transaction(async (tx) => {
      const current = await lockOrder(tx, id);
      if (!OPEN_STATUSES.includes(current.status)) throw new ConflictException("This order is closed.");
      const subtotal = current.subtotal + subtotalOf(priced);
      await tx.order.update({
        where: { id },
        data: {
          subtotal,
          ...orderTotals({ ...current, subtotal }),
          // The kitchen has something new to make.
          ...(current.status === OrderStatus.READY ? { status: OrderStatus.PREPARING } : {}),
          items: { create: priced }
        }
      });
    });
    return this.get(ctx, id);
  }

  async setDiscount(ctx: AuthUserContext, id: string, dto: DiscountDto) {
    await this.get(ctx, id);
    await this.payments.closeOpenCheckouts(id);
    await this.prisma.$transaction(async (tx) => {
      const order = await lockOrder(tx, id);
      if (!OPEN_STATUSES.includes(order.status)) throw new ConflictException("This order is closed.");
      if (dto.amount > order.subtotal) throw new BadRequestException("The discount is more than the order.");
      const totals = orderTotals({ ...order, discount: dto.amount });
      if (totals.total < order.amountPaid) throw new BadRequestException("More than that has already been paid. Refund the payment first.");
      await tx.order.update({
        where: { id },
        data: { discount: dto.amount, discountReason: dto.amount ? dto.reason?.trim() || null : null, ...totals }
      });
    });
    return this.get(ctx, id);
  }

  async setStatus(ctx: AuthUserContext, id: string, status: OrderStatus) {
    await this.get(ctx, id);
    if (status === OrderStatus.CANCELLED) await this.payments.closeOpenCheckouts(id);

    await this.prisma.$transaction(async (tx) => {
      const order = await lockOrder(tx, id);
      if (!NEXT_STATUSES[order.status].includes(status)) {
        throw new ConflictException("This order has already moved on. Refresh to see the latest.");
      }
      if (status === OrderStatus.COMPLETED && order.amountPaid < order.total) {
        throw new ConflictException("Take payment before completing this order.");
      }
      if (status === OrderStatus.CANCELLED && order.amountPaid > 0) {
        throw new ConflictException("Refund the payment before cancelling this order.");
      }
      await tx.order.update({
        where: { id },
        data: { status, ...(status === OrderStatus.COMPLETED ? { completedAt: new Date() } : {}) }
      });
      if (order.tableId && !NEXT_STATUSES[status].length) {
        await releaseTable(tx, order.tableId);
      }
    });

    const updated = await this.prisma.order.findUniqueOrThrow({ where: { id }, include: { items: true, restaurant: true } });
    const email = updated.type === OrderType.DINE_IN ? null : statusEmail(updated, updated.restaurant);
    if (email) this.emails.notify({ restaurantId: updated.restaurantId, to: updated.customerEmail, ...email });
    return this.get(ctx, id);
  }

  async emailReceipt(ctx: AuthUserContext, id: string, email?: string) {
    const { order, to } = await this.emailTarget(ctx, id, email);
    if (order.amountPaid < order.total) throw new ConflictException("Take payment before sending a receipt.");
    return this.emails.send({ restaurantId: order.restaurantId, to, ...receiptEmail(order, order.restaurant) });
  }

  async paymentLink(ctx: AuthUserContext, id: string, email?: string) {
    const url = await this.payments.createPaymentLink(ctx, id);
    if (!email) return { url, email: null };
    const { order, to } = await this.emailTarget(ctx, id, email);
    const sent = await this.emails.send({ restaurantId: order.restaurantId, to, ...paymentLinkEmail(order, order.restaurant, url) });
    return { url, email: sent };
  }

  private async emailTarget(ctx: AuthUserContext, id: string, email?: string) {
    await this.get(ctx, id);
    const order = await this.prisma.order.findUniqueOrThrow({ where: { id }, include: { items: true, restaurant: true } });
    const to = email ?? order.customerEmail;
    if (!to) throw new BadRequestException("Enter an email address.");
    if (!order.customerEmail) await this.prisma.order.update({ where: { id }, data: { customerEmail: to.toLowerCase() } });
    return { order, to };
  }

  async summary(ctx: AuthUserContext, restaurantId: string) {
    assertRestaurantAccess(ctx, restaurantId);
    const restaurant = await this.prisma.restaurant.findUniqueOrThrow({ where: { id: restaurantId } });
    const today = localParts(new Date(), restaurant.timezone).date;
    const dayStart = zonedToUtc(today, "00:00", restaurant.timezone);
    const dayEnd = zonedToUtc(addDays(today, 1), "00:00", restaurant.timezone);
    const [open, newOnline, ordersToday, takings, bookingsToday, pendingBookings] = await Promise.all([
      this.prisma.order.groupBy({ by: ["status"], where: { restaurantId, status: { in: OPEN_STATUSES } }, _count: true }),
      this.prisma.order.count({ where: { restaurantId, status: OrderStatus.NEW, source: OrderSource.ONLINE } }),
      this.prisma.order.count({
        where: { restaurantId, createdAt: { gte: dayStart }, status: { notIn: [OrderStatus.CANCELLED, OrderStatus.PENDING_PAYMENT] } }
      }),
      this.prisma.payment.groupBy({
        by: ["method"],
        where: { state: PaymentState.SUCCEEDED, settledAt: { gte: dayStart }, order: { restaurantId } },
        _sum: { amount: true, tip: true }
      }),
      this.prisma.reservation.findMany({
        where: {
          restaurantId,
          deletedAt: null,
          reservationDate: { gte: dayStart, lt: dayEnd },
          status: { in: [ReservationStatus.PENDING, ReservationStatus.CONFIRMED, ReservationStatus.SEATED] }
        },
        select: { partySize: true }
      }),
      this.prisma.reservation.count({
        where: { restaurantId, deletedAt: null, status: ReservationStatus.PENDING, holdUntil: null, reservationDate: { gte: new Date() } }
      })
    ]);
    const openCount = (status: OrderStatus) => open.find((row) => row.status === status)?._count ?? 0;
    const taken = Object.fromEntries(takings.map((row) => [row.method, row._sum.amount ?? 0]));
    return {
      open: { new: openCount(OrderStatus.NEW), preparing: openCount(OrderStatus.PREPARING), ready: openCount(OrderStatus.READY) },
      newOnline,
      ordersToday,
      takings: {
        cash: taken.CASH ?? 0,
        cardTerminal: taken.CARD_TERMINAL ?? 0,
        cardOnline: taken.CARD_ONLINE ?? 0
      },
      tips: takings.reduce((sum, row) => sum + (row._sum.tip ?? 0), 0),
      bookingsToday: bookingsToday.length,
      guestsToday: bookingsToday.reduce((sum, booking) => sum + booking.partySize, 0),
      pendingBookings,
      onlinePaymentsAvailable: this.payments.onlinePaymentsAvailable(restaurant),
      emailConfigured: this.emails.isConfigured(),
      surchargeRate: surchargeRateAt(restaurant, new Date())
    };
  }

  async report(ctx: AuthUserContext, restaurantId: string, days: number) {
    assertRestaurantAccess(ctx, restaurantId);
    const { timezone } = await this.prisma.restaurant.findUniqueOrThrow({ where: { id: restaurantId } });
    const today = localParts(new Date(), timezone).date;
    const firstDay = addDays(today, 1 - days);
    const since = zonedToUtc(firstDay, "00:00", timezone);
    const [payments, orders] = await Promise.all([
      this.prisma.payment.findMany({
        where: { state: PaymentState.SUCCEEDED, settledAt: { gte: since }, order: { restaurantId } },
        select: { amount: true, tip: true, method: true, settledAt: true }
      }),
      this.prisma.order.findMany({
        where: { restaurantId, createdAt: { gte: since }, status: { notIn: [OrderStatus.CANCELLED, OrderStatus.PENDING_PAYMENT] } },
        select: { total: true, type: true, source: true, items: { select: { name: true, quantity: true, unitPrice: true } } }
      })
    ]);

    const daily = new Map(Array.from({ length: days }, (_, index) => [addDays(firstDay, index), 0]));
    const byMethod: Record<string, number> = {};
    for (const payment of payments) {
      const day = localParts(payment.settledAt ?? since, timezone).date;
      daily.set(day, (daily.get(day) ?? 0) + payment.amount);
      byMethod[payment.method] = (byMethod[payment.method] ?? 0) + payment.amount;
    }
    const items = new Map<string, { quantity: number; sales: number }>();
    const byType: Record<string, number> = {};
    for (const order of orders) {
      byType[order.type] = (byType[order.type] ?? 0) + 1;
      for (const item of order.items) {
        const row = items.get(item.name) ?? { quantity: 0, sales: 0 };
        items.set(item.name, { quantity: row.quantity + item.quantity, sales: row.sales + item.quantity * item.unitPrice });
      }
    }
    const orderValue = orders.reduce((sum, order) => sum + order.total, 0);
    return {
      takings: payments.reduce((sum, payment) => sum + payment.amount, 0),
      tips: payments.reduce((sum, payment) => sum + payment.tip, 0),
      orders: orders.length,
      onlineOrders: orders.filter((order) => order.source === OrderSource.ONLINE).length,
      averageOrder: orders.length ? Math.round(orderValue / orders.length) : 0,
      byMethod,
      byType,
      daily: Array.from(daily, ([date, amount]) => ({ date, amount })),
      topItems: Array.from(items, ([name, row]) => ({ name, ...row })).sort((a, b) => b.quantity - a.quantity).slice(0, 10)
    };
  }

  /** Guests are recognised by email, or by phone when no email was given. */
  async customers(ctx: AuthUserContext, restaurantId: string) {
    assertRestaurantAccess(ctx, restaurantId);
    const recent = { orderBy: { createdAt: "desc" }, take: CONTACT_LIMIT } as const;
    const [orders, bookings] = await Promise.all([
      this.prisma.order.findMany({
        where: { restaurantId, status: { notIn: [OrderStatus.CANCELLED, OrderStatus.PENDING_PAYMENT] } },
        select: { customerName: true, customerEmail: true, customerPhone: true, amountPaid: true, createdAt: true },
        ...recent
      }),
      this.prisma.reservation.findMany({
        where: { restaurantId, deletedAt: null, status: { not: ReservationStatus.CANCELLED } },
        select: { customerName: true, customerEmail: true, customerPhone: true, createdAt: true },
        ...recent
      })
    ]);
    type Contact = { name: string; email: string | null; phone: string | null; orders: number; bookings: number; spent: number; lastSeen: Date };
    const contacts = new Map<string, Contact>();
    const visits = [
      ...orders.map((order) => ({ ...order, orders: 1, bookings: 0 })),
      ...bookings.map((booking) => ({ ...booking, amountPaid: 0, orders: 0, bookings: 1 }))
    ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    for (const visit of visits) {
      const email = visit.customerEmail?.toLowerCase() || null;
      const phone = visit.customerPhone?.replace(/[^\d+]/g, "") || null;
      const key = email ?? phone;
      if (!key) continue;
      const contact = contacts.get(key) ?? {
        name: visit.customerName ?? "Guest",
        email,
        phone: visit.customerPhone,
        orders: 0,
        bookings: 0,
        spent: 0,
        lastSeen: visit.createdAt
      };
      contact.orders += visit.orders;
      contact.bookings += visit.bookings;
      contact.spent += visit.amountPaid;
      contact.phone ??= visit.customerPhone;
      contacts.set(key, contact);
    }
    return Array.from(contacts.values());
  }
}
