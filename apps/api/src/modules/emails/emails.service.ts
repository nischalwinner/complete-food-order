import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { EmailMessage, EmailStatus } from "@prisma/client";
import { createTransport, Transporter } from "nodemailer";
import { AuthUserContext } from "../auth/types";
import { assertRestaurantAccess } from "../common/access";
import { PrismaService } from "../prisma/prisma.service";

export type OutgoingEmail = { restaurantId: string; to: string; subject: string; body: string; kind: string };

const LOG_PAGE_SIZE = 100;

function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function senderAddress(): string {
  return process.env.EMAIL_FROM || process.env.SMTP_USER || "no-reply@localhost";
}

export function renderHtml(restaurantName: string, body: string): string {
  const content = escapeHtml(body)
    .replace(/https?:\/\/[^\s<]+/g, (url) => `<a href="${url}" style="color:#223e92">${url}</a>`)
    .replace(/\n/g, "<br>");
  return `<!doctype html><html><body style="margin:0;background:#f4f3ee;padding:24px;font-family:Arial,sans-serif;color:#20241f">
<div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;padding:28px">
<div style="font-size:20px;font-weight:700;margin-bottom:16px;color:#223e92">${escapeHtml(restaurantName)}</div>
<div style="font-size:15px;line-height:1.6">${content}</div></div></body></html>`;
}

@Injectable()
export class EmailsService {
  private readonly logger = new Logger(EmailsService.name);
  private readonly transport: Transporter | null = EmailsService.createTransport();

  constructor(private readonly prisma: PrismaService) {}

  private static createTransport(): Transporter | null {
    const host = process.env.SMTP_HOST;
    if (!host) return null;
    const port = Number(process.env.SMTP_PORT || 587);
    const user = process.env.SMTP_USER;
    return createTransport({
      host,
      port,
      secure: port === 465,
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
      ...(user ? { auth: { user, pass: process.env.SMTP_PASS ?? "" } } : {})
    });
  }

  isConfigured(): boolean {
    return this.transport !== null;
  }

  /** Sends in the background. Email trouble must never fail an order, payment or booking. */
  notify(email: Omit<OutgoingEmail, "to"> & { to: string | null | undefined }): void {
    const { to } = email;
    if (!to) return;
    void this.send({ ...email, to }).catch((error: unknown) =>
      this.logger.error(`Could not record ${email.kind} email: ${error instanceof Error ? error.message : String(error)}`)
    );
  }

  async send(email: OutgoingEmail): Promise<EmailMessage> {
    const message = await this.prisma.emailMessage.create({
      data: {
        restaurantId: email.restaurantId,
        kind: email.kind,
        toEmail: email.to,
        subject: email.subject.replace(/[\r\n]+/g, " ").slice(0, 180),
        body: email.body
      }
    });
    return this.deliver(message);
  }

  /** For messages holding a private link. They aren't kept, because restaurant staff can read the email log. */
  async sendUnlogged(email: { from: string; to: string; subject: string; body: string }): Promise<boolean> {
    if (!this.transport) return false;
    try {
      await this.transport.sendMail({
        from: { name: email.from, address: senderAddress() },
        to: { name: "", address: email.to },
        subject: email.subject.replace(/[\r\n]+/g, " ").slice(0, 180),
        text: email.body,
        html: renderHtml(email.from, email.body)
      });
      return true;
    } catch (error) {
      this.logger.warn(`Account email failed: ${error instanceof Error ? error.message : String(error)}`);
      return false;
    }
  }

  private async deliver(message: EmailMessage): Promise<EmailMessage> {
    const result = await this.attempt(message);
    return this.prisma.emailMessage.update({ where: { id: message.id }, data: result });
  }

  private async attempt(message: EmailMessage): Promise<{ status: EmailStatus; error: string | null; sentAt?: Date }> {
    if (!this.transport) {
      return { status: EmailStatus.NOT_CONFIGURED, error: "Email sending is not set up on the server." };
    }
    try {
      const restaurant = await this.prisma.restaurant.findUniqueOrThrow({ where: { id: message.restaurantId } });
      await this.transport.sendMail({
        from: { name: restaurant.name, address: senderAddress() },
        to: { name: "", address: message.toEmail },
        subject: message.subject,
        text: message.body,
        html: renderHtml(restaurant.name, message.body),
        ...(restaurant.email ? { replyTo: restaurant.email } : {})
      });
      return { status: EmailStatus.SENT, error: null, sentAt: new Date() };
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Email ${message.id} failed: ${reason}`);
      return { status: EmailStatus.FAILED, error: reason.slice(0, 1000) };
    }
  }

  async list(ctx: AuthUserContext, restaurantId: string) {
    assertRestaurantAccess(ctx, restaurantId);
    const messages = await this.prisma.emailMessage.findMany({
      where: { restaurantId },
      orderBy: { createdAt: "desc" },
      take: LOG_PAGE_SIZE
    });
    return { configured: this.isConfigured(), messages };
  }

  async sendCustom(ctx: AuthUserContext, restaurantId: string, recipients: string[], subject: string, body: string) {
    assertRestaurantAccess(ctx, restaurantId);
    const messages: EmailMessage[] = [];
    // One message each, so guests never see each other's addresses.
    for (const to of new Set(recipients.map((address) => address.trim().toLowerCase()))) {
      messages.push(await this.send({ restaurantId, to, subject, body, kind: "MESSAGE" }));
    }
    return messages;
  }

  async resend(ctx: AuthUserContext, id: string): Promise<EmailMessage> {
    const message = await this.prisma.emailMessage.findUnique({ where: { id } });
    if (!message) throw new NotFoundException("Email not found");
    assertRestaurantAccess(ctx, message.restaurantId);
    return this.deliver(message);
  }
}
