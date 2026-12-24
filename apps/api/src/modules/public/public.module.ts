import { Module } from "@nestjs/common";
import { OrdersModule } from "../orders/orders.module";
import { ReservationsModule } from "../reservations/reservations.module";
import { PublicController, StripeWebhookController } from "./public.controller";
import { PublicService } from "./public.service";

@Module({
  imports: [OrdersModule, ReservationsModule],
  controllers: [PublicController, StripeWebhookController],
  providers: [PublicService]
})
export class PublicModule {}
