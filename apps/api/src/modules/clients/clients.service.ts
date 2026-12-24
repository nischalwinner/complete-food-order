import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { AccountStatus, UserRole } from "@prisma/client";
import * as argon2 from "argon2";
import { randomBytes } from "node:crypto";
import { PasswordLinksService } from "../auth/password-links.service";
import { PrismaService } from "../prisma/prisma.service";
import { AddClientDto } from "./dto/add-client.dto";

/** For the platform's own admins: the restaurants they sell to, and those restaurants' owners. */
@Injectable()
export class ClientsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly links: PasswordLinksService
  ) {}

  async list() {
    const restaurants = await this.prisma.restaurant.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        slug: true,
        createdAt: true,
        stripeReady: true,
        owner: { select: { id: true, firstName: true, lastName: true, email: true, globalRole: true, _count: { select: { refreshTokens: true } } } }
      }
    });
    return restaurants.map(({ owner: { _count, ...owner }, ...restaurant }) => ({ ...restaurant, owner: { ...owner, hasSignedIn: _count.refreshTokens > 0 } }));
  }

  async add(dto: AddClientDto) {
    const email = dto.email.toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing && existing.globalRole !== UserRole.RESTAURANT_OWNER && existing.globalRole !== UserRole.CUSTOMER) {
      throw new ConflictException("This email already belongs to a staff or admin account. Use another one for the owner.");
    }
    if (existing && existing.accountStatus !== AccountStatus.ACTIVE) throw new ConflictException("This person's account is switched off.");
    const slug = await this.freeSlug(dto.restaurantName);
    // Nobody knows this password. It only holds the place until the owner chooses their own.
    const passwordHash = await argon2.hash(randomBytes(32).toString("hex"));

    const { owner, restaurant } = await this.prisma.$transaction(async (tx) => {
      let user = existing;
      if (!user) {
        user = await tx.user.create({
          data: { email, passwordHash, firstName: dto.firstName, lastName: dto.lastName ?? "", globalRole: UserRole.RESTAURANT_OWNER, accountStatus: AccountStatus.ACTIVE }
        });
      } else if (user.globalRole === UserRole.CUSTOMER) {
        // Anyone can register a customer account with someone else's email, so its old password must not open a restaurant.
        user = await tx.user.update({
          where: { id: user.id },
          data: { passwordHash, firstName: dto.firstName, lastName: dto.lastName ?? "", globalRole: UserRole.RESTAURANT_OWNER }
        });
        await tx.refreshToken.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: new Date() } });
      }
      const created = await tx.restaurant.create({
        data: { name: dto.restaurantName, slug, currency: dto.currency, timezone: dto.timezone, ownerId: user.id }
      });
      return { owner: user, restaurant: created };
    });

    // An owner with another restaurant already has a password that works.
    const link = existing?.globalRole === UserRole.RESTAURANT_OWNER ? null : await this.links.invite(owner, restaurant.name);
    return { restaurantId: restaurant.id, link };
  }

  /** A new link for an owner who lost theirs or can't sign in. */
  async sendLink(restaurantId: string) {
    const restaurant = await this.prisma.restaurant.findFirst({ where: { id: restaurantId, deletedAt: null }, include: { owner: true } });
    if (!restaurant) throw new NotFoundException("Restaurant not found");
    if (restaurant.owner.globalRole !== UserRole.RESTAURANT_OWNER) throw new ConflictException("This restaurant belongs to an admin account.");
    return this.links.invite(restaurant.owner, restaurant.name);
  }

  private async freeSlug(name: string): Promise<string> {
    const base = name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "restaurant";
    const taken = new Set((await this.prisma.restaurant.findMany({ where: { slug: { startsWith: base } }, select: { slug: true } })).map((row) => row.slug));
    let slug = base;
    for (let number = 2; taken.has(slug); number++) slug = `${base}-${number}`;
    return slug;
  }
}
