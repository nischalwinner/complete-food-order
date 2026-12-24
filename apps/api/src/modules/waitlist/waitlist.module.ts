import { Module } from "@nestjs/common";
import { ReservationsModule } from "../reservations/reservations.module";
import { WaitlistController } from "./waitlist.controller";
import { WaitlistService } from "./waitlist.service";

@Module({ imports: [ReservationsModule], controllers: [WaitlistController], providers: [WaitlistService] })
export class WaitlistModule {}
