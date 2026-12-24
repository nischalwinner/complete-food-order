import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import Stripe from "stripe";

export type CheckoutState = { paid: boolean; open: boolean; intentId: string | null };

export type CardSetup = { saved: boolean; url: string | null; customerId: string | null; paymentMethodId: string | null };

export class CardDeclinedError extends Error {}

/** True when the bank refused, so a later try needs a fresh request. Network trouble is not a refusal. */
export function isCardRefusal(error: unknown): boolean {
  return error instanceof CardDeclinedError || (error as { type?: string } | null)?.type === "StripeCardError";
}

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

  /** Opens Stripe's own page to save a card. No card details ever reach this server. */
  async createCardSetup(input: { reference: string; email: string | null; terms: string; returnUrl: string; expiresAt: Date }) {
    const session = await this.require().checkout.sessions.create({
      mode: "setup",
      allowed_payment_method_types: ["card"],
      customer_creation: "always",
      client_reference_id: input.reference,
      custom_text: { submit: { message: input.terms } },
      expires_at: Math.floor(input.expiresAt.getTime() / 1000),
      success_url: input.returnUrl,
      cancel_url: input.returnUrl,
      ...(input.email ? { customer_email: input.email } : {})
    });
    if (!session.url) throw new ServiceUnavailableException("Stripe did not return a card page.");
    return { id: session.id, url: session.url };
  }

  async getCardSetup(sessionId: string): Promise<CardSetup> {
    const session = await this.require().checkout.sessions.retrieve(sessionId, { expand: ["setup_intent"] });
    const intent = typeof session.setup_intent === "string" ? null : session.setup_intent;
    const idOf = (value: string | { id: string } | null | undefined): string | null => (typeof value === "string" ? value : value?.id ?? null);
    return {
      saved: session.status === "complete",
      url: session.status === "open" ? session.url : null,
      customerId: idOf(session.customer),
      paymentMethodId: idOf(intent?.payment_method)
    };
  }

  /** Charges a saved card while the guest isn't there. The key makes repeated clicks a single charge. */
  async chargeSavedCard(input: { key: string; amount: number; currency: string; customerId: string; paymentMethodId: string; description: string }): Promise<string> {
    const intent = await this.require().paymentIntents.create(
      {
        amount: input.amount,
        currency: input.currency.toLowerCase(),
        customer: input.customerId,
        payment_method: input.paymentMethodId,
        allowed_payment_method_types: ["card"],
        off_session: true,
        confirm: true,
        description: input.description
      },
      { idempotencyKey: input.key }
    );
    if (intent.status !== "succeeded") throw new CardDeclinedError();
    return intent.id;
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
