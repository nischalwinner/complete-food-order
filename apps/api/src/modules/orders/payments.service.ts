import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { Order, OrderStatus, Payment, PaymentMethod, PaymentState, Prisma } from "@prisma/client";
import { AuthUserContext } from "../auth/types";
import { assertRestaurantAccess } from "../common/access";
import { EmailsService } from "../emails/emails.service";
import { PrismaService } from "../prisma/prisma.service";
import { TakePaymentDto } from "./dto/orders.dto";
import { newOrderAlertEmail, orderReceivedEmail, trackingUrl } from "./order-emails";
import { StripeGateway } from "./stripe.gateway";

/** Must be the first statement in a transaction so later reads see every committed change to the order. */
export async function lockOrder(tx: Prisma.TransactionClient, orderId: string): Promise<Order> {
  await tx.$queryRaw`SELECT id FROM \`Order\` WHERE id = ${orderId} FOR UPDATE`;
  return tx.order.findUniqueOrThrow({ where: { id: orderId } });
}

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly stripe: StripeGateway,
    private readonly emails: EmailsService
  ) {}

  onlinePaymentsAvailable(): boolean {
    return this.stripe.isConfigured();
  }

  async take(ctx: AuthUserContext, orderId: string, dto: TakePaymentDto): Promise<{ payment: Payment; change: number }> {
    await this.findOrder(ctx, orderId);
    // A payment link the guest still has open could otherwise be paid as well.
    await this.closeOpenCheckouts(orderId);
    const tip = dto.tip ?? 0;
    const toPay = dto.amount + tip;
    const tendered = dto.method === PaymentMethod.CASH ? dto.tendered ?? toPay : null;
    if (tendered !== null && tendered < toPay) {
      throw new BadRequestException("The cash received is less than the amount to pay.");
    }

    const payment = await this.prisma.$transaction(async (tx) => {
      const order = await lockOrder(tx, orderId);
      if (order.status === OrderStatus.CANCELLED) throw new ConflictException("This order was cancelled.");
      const due = order.total - order.amountPaid;
      if (due <= 0) throw new ConflictException("This order is already paid.");
      if (dto.amount > due) throw new BadRequestException("That is more than the amount left to pay.");
      await tx.order.update({
        where: { id: orderId },
        data: {
          amountPaid: { increment: dto.amount },
          ...(order.status === OrderStatus.PENDING_PAYMENT ? { status: OrderStatus.NEW } : {})
        }
      });
      return tx.payment.create({
        data: {
          orderId,
          method: dto.method,
          state: PaymentState.SUCCEEDED,
          amount: dto.amount,
          tip,
          tendered,
          reference: dto.reference ?? null,
          createdById: ctx.sub,
          settledAt: new Date()
        }
      });
    });
    return { payment, change: tendered === null ? 0 : tendered - toPay };
  }

  async createPaymentLink(ctx: AuthUserContext, orderId: string): Promise<string> {
    return this.startCheckout(await this.findOrder(ctx, orderId));
  }

  async startCheckout(target: Pick<Order, "id">): Promise<string> {
    await this.closeOpenCheckouts(target.id);
    const { order, payment } = await this.prisma.$transaction(async (tx) => {
      const locked = await lockOrder(tx, target.id);
      const due = locked.total - locked.amountPaid;
      if (locked.status === OrderStatus.CANCELLED) throw new ConflictException("This order was cancelled.");
      if (due <= 0) throw new ConflictException("This order is already paid.");
      const pending = await tx.payment.create({
        data: { orderId: locked.id, method: PaymentMethod.CARD_ONLINE, state: PaymentState.PENDING, amount: due }
      });
      return { order: locked, payment: pending };
    });

    try {
      const session = await this.stripe.createCheckout({
        paymentId: payment.id,
        amount: payment.amount,
        currency: order.currency,
        description: `Order #${order.number}`,
        email: order.customerEmail,
        returnUrl: trackingUrl(order)
      });
      await this.prisma.payment.update({ where: { id: payment.id }, data: { stripeSessionId: session.id } });
      return session.url;
    } catch (error) {
      await this.prisma.payment.update({ where: { id: payment.id }, data: { state: PaymentState.FAILED } });
      throw error;
    }
  }

  /** Asks Stripe about unfinished checkouts, so payment is recorded even if a webhook never arrives. */
  async syncOrder(orderId: string): Promise<void> {
    for (const payment of await this.pendingCheckouts(orderId)) {
      try {
        await this.sync(payment);
      } catch (error) {
        this.logger.warn(`Could not check payment ${payment.id}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  }

  /** Returns the checkout id when it isn't an order payment, so bookings can handle it. */
  async handleWebhook(rawBody: Buffer, signature: string): Promise<string | null> {
    let sessionId: string | null;
    try {
      sessionId = this.stripe.sessionIdFromWebhook(rawBody, signature);
    } catch {
      throw new BadRequestException("Invalid webhook signature");
    }
    if (!sessionId) return null;
    const payment = await this.prisma.payment.findUnique({ where: { stripeSessionId: sessionId } });
    if (!payment) return sessionId;
    if (payment.state === PaymentState.PENDING) await this.sync(payment);
    return null;
  }

  async refund(ctx: AuthUserContext, orderId: string, paymentId: string): Promise<void> {
    await this.findOrder(ctx, orderId);
    const payment = await this.prisma.payment.findFirst({ where: { id: paymentId, orderId } });
    if (!payment) throw new NotFoundException("Payment not found");
    if (payment.state !== PaymentState.SUCCEEDED) throw new ConflictException("This payment can't be refunded.");
    if (payment.method === PaymentMethod.CARD_ONLINE) {
      if (!payment.stripeIntentId) throw new ConflictException("This payment has no Stripe reference to refund.");
      // The idempotency key makes a repeated request safe if we fail after Stripe accepts it.
      await this.stripe.refund(payment.id, payment.stripeIntentId);
    }
    await this.prisma.$transaction(async (tx) => {
      await lockOrder(tx, orderId);
      const { count } = await tx.payment.updateMany({
        where: { id: paymentId, state: PaymentState.SUCCEEDED },
        data: { state: PaymentState.REFUNDED, refundedAt: new Date() }
      });
      if (count === 1) {
        await tx.order.update({ where: { id: orderId }, data: { amountPaid: { decrement: payment.amount } } });
      }
    });
  }

  /** Stops the guest paying an out-of-date amount. If they already paid, that payment is recorded instead. */
  async closeOpenCheckouts(orderId: string): Promise<void> {
    for (const payment of await this.pendingCheckouts(orderId)) {
      if (await this.sync(payment)) continue;
      try {
        await this.stripe.expireCheckout(payment.stripeSessionId);
      } catch (error) {
        // Stripe refuses to expire a session that completed in the meantime.
        if (await this.sync(payment)) continue;
        throw error;
      }
      await this.markFailed(payment.id);
    }
  }

  private async pendingCheckouts(orderId: string) {
    const payments = await this.prisma.payment.findMany({
      where: { orderId, state: PaymentState.PENDING, stripeSessionId: { not: null } }
    });
    return payments.map((payment) => ({ ...payment, stripeSessionId: payment.stripeSessionId as string }));
  }

  /** Returns true once the checkout is finished, whether it was paid or has expired. */
  private async sync(payment: Payment): Promise<boolean> {
    const checkout = await this.stripe.getCheckout(payment.stripeSessionId as string);
    if (checkout.paid) {
      await this.settle(payment, checkout.intentId);
      return true;
    }
    if (checkout.open) return false;
    await this.markFailed(payment.id);
    return true;
  }

  private async markFailed(paymentId: string): Promise<void> {
    await this.prisma.payment.updateMany({
      where: { id: paymentId, state: PaymentState.PENDING },
      data: { state: PaymentState.FAILED }
    });
  }

  private async settle(payment: Payment, intentId: string | null): Promise<void> {
    const placed = await this.prisma.$transaction(async (tx) => {
      const order = await lockOrder(tx, payment.orderId);
      const { count } = await tx.payment.updateMany({
        where: { id: payment.id, state: PaymentState.PENDING },
        data: { state: PaymentState.SUCCEEDED, stripeIntentId: intentId, settledAt: new Date() }
      });
      if (count === 0) return null;
      const becomesNew = order.status === OrderStatus.PENDING_PAYMENT;
      const updated = await tx.order.update({
        where: { id: order.id },
        data: { amountPaid: { increment: payment.amount }, ...(becomesNew ? { status: OrderStatus.NEW } : {}) },
        include: { items: true, restaurant: true }
      });
      return becomesNew ? updated : null;
    });
    if (placed) this.announce(placed);
  }

  announce(order: Prisma.OrderGetPayload<{ include: { items: true; restaurant: true } }>): void {
    const { restaurant } = order;
    this.emails.notify({ restaurantId: restaurant.id, to: order.customerEmail, ...orderReceivedEmail(order, restaurant) });
    this.emails.notify({ restaurantId: restaurant.id, to: restaurant.email, ...newOrderAlertEmail(order) });
  }

  private async findOrder(ctx: AuthUserContext, orderId: string): Promise<Order> {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundException("Order not found");
    assertRestaurantAccess(ctx, order.restaurantId);
    return order;
  }
}
