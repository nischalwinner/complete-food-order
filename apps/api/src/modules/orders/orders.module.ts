import { Module } from "@nestjs/common";
import { OrdersController } from "./orders.controller";
import { OrdersService } from "./orders.service";
import { PaymentsService } from "./payments.service";
import { StripeGateway } from "./stripe.gateway";

@Module({
  controllers: [OrdersController],
  providers: [OrdersService, PaymentsService, StripeGateway],
  exports: [OrdersService, PaymentsService, StripeGateway]
})
export class OrdersModule {}
