import { Injectable, Logger, NotFoundException, ServiceUnavailableException } from "@nestjs/common";
import { Restaurant } from "@prisma/client";
import { AuthUserContext } from "../auth/types";
import { assertRestaurantAccess, webUrl } from "../common/access";
import { PrismaService } from "../prisma/prisma.service";
import { StripeGateway } from "./stripe.gateway";

export type PaymentAccountState = "UNAVAILABLE" | "NONE" | "UNFINISHED" | "CHECKING" | "READY";

/** Each restaurant is paid into its own Stripe account. Nothing is ever charged on the platform's account. */
@Injectable()
export class PaymentAccountsService {
  private readonly logger = new Logger(PaymentAccountsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly stripe: StripeGateway
  ) {}

  /** The account to charge on, or null while the restaurant can't take cards online. */
  accountFor(restaurant: Pick<Restaurant, "stripeAccountId" | "stripeReady">): string | null {
    return this.stripe.isConfigured() && restaurant.stripeReady ? restaurant.stripeAccountId : null;
  }

  async state(ctx: AuthUserContext, restaurantId: string): Promise<{ state: PaymentAccountState }> {
    const restaurant = await this.find(ctx, restaurantId);
    if (!this.stripe.isConfigured()) return { state: "UNAVAILABLE" };
    if (!restaurant.stripeAccountId) return { state: "NONE" };
    const account = await this.refresh(restaurant.stripeAccountId).catch((error: unknown) => this.fail(error));
    if (account.chargesEnabled) return { state: "READY" };
    return { state: account.detailsSubmitted ? "CHECKING" : "UNFINISHED" };
  }

  /** Opens Stripe's own sign-up, where the owner enters their business and bank details. */
  async connect(ctx: AuthUserContext, restaurantId: string, country: string): Promise<{ url: string }> {
    const restaurant = await this.find(ctx, restaurantId);
    try {
      let accountId = restaurant.stripeAccountId;
      if (!accountId) {
        accountId = await this.stripe.createAccount({
          // Changes after a disconnect, so reconnecting opens a fresh account instead of returning the old one.
          key: `account_${restaurantId}_${restaurant.updatedAt.getTime()}`,
          restaurantId,
          name: restaurant.name,
          email: ctx.email,
          country
        });
        await this.prisma.restaurant.update({ where: { id: restaurantId }, data: { stripeAccountId: accountId, stripeReady: false } });
      }
      const page = `${webUrl()}/dashboard?view=settings`;
      return { url: await this.stripe.createAccountLink(accountId, page) };
    } catch (error) {
      return this.fail(error);
    }
  }

  /** Records whether an account may take payments now. Stripe can also withdraw this later. */
  async refresh(accountId: string) {
    const account = await this.stripe.getAccount(accountId);
    await this.prisma.restaurant.updateMany({ where: { stripeAccountId: accountId }, data: { stripeReady: account.chargesEnabled } });
    return account;
  }

  /** The owner removed our access from their Stripe Dashboard. */
  async disconnected(accountId: string): Promise<void> {
    await this.prisma.restaurant.updateMany({ where: { stripeAccountId: accountId }, data: { stripeAccountId: null, stripeReady: false } });
  }

  private fail(error: unknown): never {
    this.logger.error(`Stripe account setup failed: ${error instanceof Error ? error.message : String(error)}`);
    if (error instanceof ServiceUnavailableException) throw error;
    throw new ServiceUnavailableException("Stripe didn't answer as expected. Please try again, or contact support if it keeps happening.");
  }

  private async find(ctx: AuthUserContext, restaurantId: string): Promise<Restaurant> {
    assertRestaurantAccess(ctx, restaurantId);
    const restaurant = await this.prisma.restaurant.findFirst({ where: { id: restaurantId, deletedAt: null } });
    if (!restaurant) throw new NotFoundException("Restaurant not found");
    return restaurant;
  }
}
