import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import Stripe from "stripe";

export type CheckoutState = { paid: boolean; open: boolean; intentId: string | null };

@Injectable()
export class StripeGateway {
  private readonly client = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;

  isConfigured(): boolean {
    return this.client !== null;
  }

  private require() {
    if (!this.client) throw new ServiceUnavailableException("Online card payments are not set up yet.");
    return this.client;
  }

  async createCheckout(input: {
    paymentId: string;
    amount: number;
    currency: string;
    description: string;
    email: string | null;
    returnUrl: string;
  }): Promise<{ id: string; url: string }> {
    const session = await this.require().checkout.sessions.create(
      {
        mode: "payment",
        client_reference_id: input.paymentId,
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: input.currency.toLowerCase(),
              unit_amount: input.amount,
              product_data: { name: input.description }
            }
          }
        ],
        success_url: input.returnUrl,
        cancel_url: input.returnUrl,
        ...(input.email ? { customer_email: input.email } : {})
      },
      { idempotencyKey: `checkout_${input.paymentId}` }
    );
    if (!session.url) throw new ServiceUnavailableException("Stripe did not return a payment page.");
    return { id: session.id, url: session.url };
  }

  async getCheckout(sessionId: string): Promise<CheckoutState> {
    const session = await this.require().checkout.sessions.retrieve(sessionId);
    const intent = session.payment_intent;
    return {
      paid: session.payment_status === "paid",
      open: session.status === "open",
      intentId: typeof intent === "string" ? intent : intent?.id ?? null
    };
  }

  async expireCheckout(sessionId: string): Promise<void> {
    await this.require().checkout.sessions.expire(sessionId);
  }

  async refund(paymentId: string, intentId: string): Promise<void> {
    await this.require().refunds.create({ payment_intent: intentId }, { idempotencyKey: `refund_${paymentId}` });
  }

  /** Verifies the signature and returns the session id when the event concerns a checkout. */
  sessionIdFromWebhook(rawBody: Buffer, signature: string): string | null {
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!secret) throw new ServiceUnavailableException("Stripe webhooks are not set up.");
    const event = this.require().webhooks.constructEvent(rawBody, signature, secret);
    return event.type.startsWith("checkout.session.") ? (event.data.object as { id: string }).id : null;
  }
}
