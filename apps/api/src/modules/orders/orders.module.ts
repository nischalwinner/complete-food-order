import { Module } from "@nestjs/common";
import { OrdersController } from "./orders.controller";
import { OrdersService } from "./orders.service";
import { PaymentAccountsController } from "./payment-accounts.controller";
import { PaymentAccountsService } from "./payment-accounts.service";
import { PaymentsService } from "./payments.service";
import { StripeGateway } from "./stripe.gateway";

@Module({
  controllers: [OrdersController, PaymentAccountsController],
  providers: [OrdersService, PaymentAccountsService, PaymentsService, StripeGateway],
  exports: [OrdersService, PaymentAccountsService, PaymentsService, StripeGateway]
})
export class OrdersModule {}
