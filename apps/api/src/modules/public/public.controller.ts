import { Body, Controller, Get, Headers, HttpCode, Param, ParseIntPipe, Post, Query, RawBodyRequest, Req, UseGuards } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";
import { Request } from "express";
import { PaymentsService } from "../orders/payments.service";
import { GuaranteesService } from "../reservations/guarantees.service";
import { PlaceBookingDto, PlaceOrderDto } from "./dto/public.dto";
import { PublicService } from "./public.service";

/** Orders and bookings send emails, so each visitor can only place a few a minute. */
const SubmitLimit = () => Throttle({ default: { limit: 8, ttl: 60_000 } });

@ApiTags("public")
@UseGuards(ThrottlerGuard)
@Controller({ path: "public", version: "1" })
export class PublicController {
  constructor(
    private readonly service: PublicService,
    private readonly guarantees: GuaranteesService
  ) {}

  @Get("restaurants/:slug")
  restaurant(@Param("slug") slug: string) {
    return this.service.getRestaurant(slug);
  }

  @Get("restaurants/:slug/availability")
  availability(@Param("slug") slug: string, @Query("date") date: string, @Query("partySize", ParseIntPipe) partySize: number) {
    return this.service.availability(slug, date ?? "", partySize);
  }

  @SubmitLimit()
  @Post("restaurants/:slug/orders")
  placeOrder(@Param("slug") slug: string, @Body() dto: PlaceOrderDto) {
    return this.service.placeOrder(slug, dto);
  }

  @SubmitLimit()
  @Post("restaurants/:slug/bookings")
  placeBooking(@Param("slug") slug: string, @Body() dto: PlaceBookingDto) {
    return this.service.placeBooking(slug, dto);
  }

  @Get("bookings/:token")
  booking(@Param("token") token: string) {
    return this.guarantees.view(token);
  }

  @SubmitLimit()
  @Post("bookings/:token/card")
  bookingCard(@Param("token") token: string) {
    return this.guarantees.openCardPage(token);
  }

  @SubmitLimit()
  @Post("bookings/:token/cancel")
  cancelBooking(@Param("token") token: string) {
    return this.guarantees.cancelByGuest(token);
  }

  @Get("orders/:token")
  track(@Param("token") token: string) {
    return this.service.trackOrder(token);
  }

  @SubmitLimit()
  @Post("orders/:token/pay")
  pay(@Param("token") token: string) {
    return this.service.retryPayment(token);
  }
}

@ApiTags("public")
@Controller({ path: "stripe", version: "1" })
export class StripeWebhookController {
  constructor(
    private readonly payments: PaymentsService,
    private readonly guarantees: GuaranteesService
  ) {}

  @HttpCode(200)
  @Post("webhook")
  async webhook(@Req() req: RawBodyRequest<Request>, @Headers("stripe-signature") signature?: string) {
    const other = await this.payments.handleWebhook(req.rawBody ?? Buffer.alloc(0), signature ?? "");
    if (other) await this.guarantees.syncSession(other);
    return { received: true };
  }
}
