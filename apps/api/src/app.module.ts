import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { ThrottlerModule } from "@nestjs/throttler";
import { resolve } from "node:path";
import { ClientsModule } from "./modules/clients/clients.module";
import { AuthModule } from "./modules/auth/auth.module";
import { UsersModule } from "./modules/users/users.module";
import { PrismaModule } from "./modules/prisma/prisma.module";
import { TenantModule } from "./modules/tenant/tenant.module";
import { HealthModule } from "./modules/health/health.module";
import { RestaurantsModule } from "./modules/restaurants/restaurants.module";
import { BranchesModule } from "./modules/branches/branches.module";
import { StaffModule } from "./modules/staff/staff.module";
import { MenuModule } from "./modules/menu/menu.module";
import { ReservationsModule } from "./modules/reservations/reservations.module";
import { FloorsModule } from "./modules/floors/floors.module";
import { EmailsModule } from "./modules/emails/emails.module";
import { OrdersModule } from "./modules/orders/orders.module";
import { PublicModule } from "./modules/public/public.module";
import { WaitlistModule } from "./modules/waitlist/waitlist.module";
import { TablesModule } from "./modules/tables/tables.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [
        resolve(process.cwd(), ".env"),
        resolve(process.cwd(), "..", ".env"),
        resolve(process.cwd(), "..", "..", ".env")
      ]
    }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 300 }]),
    PrismaModule,
    EmailsModule,
    AuthModule,
    UsersModule,
    TenantModule,
    HealthModule,
    RestaurantsModule,
    BranchesModule,
    StaffModule,
    MenuModule,
    ReservationsModule,
    FloorsModule,
    TablesModule,
    OrdersModule,
    PublicModule,
    WaitlistModule,
    ClientsModule
  ]
})
export class AppModule {}
