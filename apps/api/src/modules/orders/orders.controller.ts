import { Body, Controller, DefaultValuePipe, Get, Param, ParseIntPipe, Patch, Post, Query, Req, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { UserRole } from "@prisma/client";
import { Request } from "express";
import { Roles } from "../auth/decorators/roles.decorator";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { AuthUserContext } from "../auth/types";
import { CreateOrderDto, DiscountDto, EmailTargetDto, StaffLinesDto, TakePaymentDto, UpdateOrderStatusDto } from "./dto/orders.dto";
import { OrdersService } from "./orders.service";
import { PaymentsService } from "./payments.service";

const MANAGERS = [UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER, UserRole.MANAGER];
const FRONT_OF_HOUSE = [...MANAGERS, UserRole.FOH];
const MAX_REPORT_DAYS = 90;

@ApiTags("orders")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...FRONT_OF_HOUSE, UserRole.KITCHEN)
@Controller({ path: "orders", version: "1" })
export class OrdersController {
  constructor(
    private readonly orders: OrdersService,
    private readonly payments: PaymentsService
  ) {}

  @Get()
  list(@Req() req: Request, @Query("restaurantId") restaurantId: string, @Query("scope") scope?: string) {
    return this.orders.list(req.user as AuthUserContext, restaurantId, scope === "history" ? "history" : "open");
  }

  @Get("summary")
  summary(@Req() req: Request, @Query("restaurantId") restaurantId: string) {
    return this.orders.summary(req.user as AuthUserContext, restaurantId);
  }

  @Roles(...MANAGERS)
  @Get("report")
  report(
    @Req() req: Request,
    @Query("restaurantId") restaurantId: string,
    @Query("days", new DefaultValuePipe(7), ParseIntPipe) days: number
  ) {
    return this.orders.report(req.user as AuthUserContext, restaurantId, Math.min(Math.max(days, 1), MAX_REPORT_DAYS));
  }

  @Roles(...MANAGERS)
  @Get("customers")
  customers(@Req() req: Request, @Query("restaurantId") restaurantId: string) {
    return this.orders.customers(req.user as AuthUserContext, restaurantId);
  }

  @Get(":id")
  get(@Req() req: Request, @Param("id") id: string) {
    return this.orders.get(req.user as AuthUserContext, id);
  }

  @Roles(...FRONT_OF_HOUSE)
  @Post()
  create(@Req() req: Request, @Body() dto: CreateOrderDto) {
    return this.orders.createByStaff(req.user as AuthUserContext, dto);
  }

  @Roles(...FRONT_OF_HOUSE)
  @Post(":id/items")
  addItems(@Req() req: Request, @Param("id") id: string, @Body() dto: StaffLinesDto) {
    return this.orders.addItems(req.user as AuthUserContext, id, dto);
  }

  @Roles(...MANAGERS)
  @Patch(":id/discount")
  setDiscount(@Req() req: Request, @Param("id") id: string, @Body() dto: DiscountDto) {
    return this.orders.setDiscount(req.user as AuthUserContext, id, dto);
  }

  @Patch(":id/status")
  setStatus(@Req() req: Request, @Param("id") id: string, @Body() dto: UpdateOrderStatusDto) {
    return this.orders.setStatus(req.user as AuthUserContext, id, dto.status);
  }

  @Roles(...FRONT_OF_HOUSE)
  @Post(":id/payments")
  async takePayment(@Req() req: Request, @Param("id") id: string, @Body() dto: TakePaymentDto) {
    const ctx = req.user as AuthUserContext;
    const { change } = await this.payments.take(ctx, id, dto);
    return { change, order: await this.orders.get(ctx, id) };
  }

  @Roles(...FRONT_OF_HOUSE)
  @Post(":id/payment-link")
  paymentLink(@Req() req: Request, @Param("id") id: string, @Body() dto: EmailTargetDto) {
    return this.orders.paymentLink(req.user as AuthUserContext, id, dto.email);
  }

  /** Checks with Stripe whether a payment link has been paid. */
  @Post(":id/payment-check")
  async checkPayment(@Req() req: Request, @Param("id") id: string) {
    const ctx = req.user as AuthUserContext;
    await this.orders.get(ctx, id);
    await this.payments.syncOrder(id);
    return this.orders.get(ctx, id);
  }

  @Roles(...MANAGERS)
  @Post(":id/payments/:paymentId/refund")
  async refund(@Req() req: Request, @Param("id") id: string, @Param("paymentId") paymentId: string) {
    const ctx = req.user as AuthUserContext;
    await this.payments.refund(ctx, id, paymentId);
    return this.orders.get(ctx, id);
  }

  @Roles(...FRONT_OF_HOUSE)
  @Post(":id/receipt")
  receipt(@Req() req: Request, @Param("id") id: string, @Body() dto: EmailTargetDto) {
    return this.orders.emailReceipt(req.user as AuthUserContext, id, dto.email);
  }
}
