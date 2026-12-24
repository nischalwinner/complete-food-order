import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { AccountStatus, User } from "@prisma/client";
import * as argon2 from "argon2";
import { createHash, randomBytes } from "node:crypto";
import { webUrl } from "../common/access";
import { PRODUCT_NAME } from "../common/brand";
import { EmailsService } from "../emails/emails.service";
import { PrismaService } from "../prisma/prisma.service";

const HOUR = 3_600_000;
const INVITE_HOURS = 7 * 24;
const RESET_HOURS = 1;

function hashOf(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Single-use links that let someone choose their own password. Only a hash of each link is stored. */
@Injectable()
export class PasswordLinksService {
  private readonly logger = new Logger(PasswordLinksService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly emails: EmailsService
  ) {}

  async invite(user: User, restaurantName: string): Promise<{ url: string; emailed: boolean }> {
    const url = await this.create(user.id, INVITE_HOURS);
    const emailed = await this.emails.sendUnlogged({
      from: PRODUCT_NAME,
      to: user.email,
      subject: `Your ${PRODUCT_NAME} account for ${restaurantName}`,
      body: `Hi ${user.firstName},\n\n${restaurantName} is set up on ${PRODUCT_NAME}. Choose your password to sign in:\n${url}\n\nThe link works once, for 7 days. Your sign-in email is ${user.email}.`
    });
    return { url, emailed };
  }

  /** Never says whether the address has an account. */
  requestReset(email: string): void {
    void this.sendReset(email).catch((error: unknown) => this.logger.error(`Password reset failed: ${error instanceof Error ? error.message : String(error)}`));
  }

  private async sendReset(email: string): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || user.deletedAt || user.accountStatus !== AccountStatus.ACTIVE) return;
    const url = await this.create(user.id, RESET_HOURS);
    await this.emails.sendUnlogged({
      from: PRODUCT_NAME,
      to: user.email,
      subject: `Choose a new ${PRODUCT_NAME} password`,
      body: `Hi ${user.firstName},\n\nChoose a new password here:\n${url}\n\nThe link works once, for 1 hour. If you didn't ask for this, you can ignore this email.`
    });
  }

  /** Sets the password and signs the person out everywhere else. */
  async use(token: string, password: string): Promise<void> {
    const passwordHash = await argon2.hash(password);
    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.passwordLink.updateMany({ where: { tokenHash: hashOf(token), usedAt: null, expiresAt: { gt: now } }, data: { usedAt: now } });
      if (count === 0) throw new BadRequestException("This link has expired or was already used. Ask for a new one.");
      const { userId } = await tx.passwordLink.findUniqueOrThrow({ where: { tokenHash: hashOf(token) } });
      await tx.user.update({ where: { id: userId }, data: { passwordHash } });
      await tx.passwordLink.updateMany({ where: { userId, usedAt: null }, data: { usedAt: now } });
      await tx.refreshToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: now } });
    });
  }

  private async create(userId: string, hours: number): Promise<string> {
    const token = randomBytes(32).toString("hex");
    await this.prisma.passwordLink.create({ data: { userId, tokenHash: hashOf(token), expiresAt: new Date(Date.now() + hours * HOUR) } });
    // After the # so the token never reaches server logs.
    return `${webUrl()}/set-password#${token}`;
  }
}
