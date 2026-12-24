import { Module } from "@nestjs/common";
import { OrdersModule } from "../orders/orders.module";
import { AuthModule } from "../auth/auth.module";
import { ReservationsController } from "./reservations.controller";
import { GuaranteesService } from "./guarantees.service";
import { ReservationsService } from "./reservations.service";

@Module({
  imports: [AuthModule, OrdersModule],
  controllers: [ReservationsController],
  providers: [ReservationsService, GuaranteesService],
  exports: [ReservationsService, GuaranteesService],
})
export class ReservationsModule {}
