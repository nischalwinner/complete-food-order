import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import Stripe from "stripe";

export type CheckoutState = { paid: boolean; open: boolean; intentId: string | null };

export type StripeNews = { about: "checkout" | "account" | "disconnected"; id: string };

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

  /** Opens an account that belongs to the restaurant: Stripe bills it, verifies it and pays it directly. */
  async createAccount(input: { key: string; restaurantId: string; name: string; email: string; country: string }): Promise<string> {
    const account = await this.require().accounts.create(
      {
        country: input.country,
        email: input.email,
        business_profile: { name: input.name },
        controller: {
          fees: { payer: "account" },
          losses: { payments: "stripe" },
          requirement_collection: "stripe",
          stripe_dashboard: { type: "full" }
        },
        metadata: { restaurantId: input.restaurantId }
      },
      { idempotencyKey: input.key }
    );
    return account.id;
  }

  async createAccountLink(accountId: string, returnUrl: string): Promise<string> {
    const link = await this.require().accountLinks.create({ account: accountId, type: "account_onboarding", return_url: returnUrl, refresh_url: returnUrl });
    return link.url;
  }

  async getAccount(accountId: string): Promise<{ chargesEnabled: boolean; detailsSubmitted: boolean }> {
    const account = await this.require().accounts.retrieve(accountId);
    return { chargesEnabled: account.charges_enabled, detailsSubmitted: account.details_submitted };
  }

  // Everything below happens on a restaurant's own account, never on the platform's.

  async createCheckout(input: {
    account: string;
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
      { idempotencyKey: `checkout_${input.paymentId}`, stripeAccount: input.account }
    );
    if (!session.url) throw new ServiceUnavailableException("Stripe did not return a payment page.");
    return { id: session.id, url: session.url };
  }

  async getCheckout(account: string, sessionId: string): Promise<CheckoutState> {
    const session = await this.require().checkout.sessions.retrieve(sessionId, {}, { stripeAccount: account });
    const intent = session.payment_intent;
    return {
      paid: session.payment_status === "paid",
      open: session.status === "open",
      intentId: typeof intent === "string" ? intent : intent?.id ?? null
    };
  }

  async expireCheckout(account: string, sessionId: string): Promise<void> {
    await this.require().checkout.sessions.expire(sessionId, {}, { stripeAccount: account });
  }

  /** Opens Stripe's own page to save a card. No card details ever reach this server. */
  async createCardSetup(input: { account: string; reference: string; email: string | null; terms: string; returnUrl: string; expiresAt: Date }) {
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
    }, { stripeAccount: input.account });
    if (!session.url) throw new ServiceUnavailableException("Stripe did not return a card page.");
    return { id: session.id, url: session.url };
  }

  async getCardSetup(account: string, sessionId: string): Promise<CardSetup> {
    const session = await this.require().checkout.sessions.retrieve(sessionId, { expand: ["setup_intent"] }, { stripeAccount: account });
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
  async chargeSavedCard(input: { account: string; key: string; amount: number; currency: string; customerId: string; paymentMethodId: string; description: string }): Promise<string> {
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
      { idempotencyKey: input.key, stripeAccount: input.account }
    );
    if (intent.status !== "succeeded") throw new CardDeclinedError();
    return intent.id;
  }

  async refund(account: string, paymentId: string, intentId: string): Promise<void> {
    await this.require().refunds.create({ payment_intent: intentId }, { idempotencyKey: `refund_${paymentId}`, stripeAccount: account });
  }

  /** Verifies the signature and says what the event is about. */
  readWebhook(rawBody: Buffer, signature: string): StripeNews | null {
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!secret) throw new ServiceUnavailableException("Stripe webhooks are not set up.");
    const event = this.require().webhooks.constructEvent(rawBody, signature, secret);
    if (event.type.startsWith("checkout.session.")) return { about: "checkout", id: (event.data.object as { id: string }).id };
    if (event.type === "account.updated") return { about: "account", id: event.data.object.id };
    if (event.type === "account.application.deauthorized" && event.account) return { about: "disconnected", id: event.account };
    return null;
  }
}
