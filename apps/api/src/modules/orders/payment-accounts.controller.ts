import { Body, Controller, Get, Param, Post, Req, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { UserRole } from "@prisma/client";
import { Matches } from "class-validator";
import { Request } from "express";
import { Roles } from "../auth/decorators/roles.decorator";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { AuthUserContext } from "../auth/types";
import { PaymentAccountsService } from "./payment-accounts.service";

class ConnectAccountDto {
  /** Where the business is registered. Stripe doesn't allow changing it later. */
  @Matches(/^[A-Z]{2}$/)
  country!: string;
}

@ApiTags("payments")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER)
@Controller({ path: "payment-accounts", version: "1" })
export class PaymentAccountsController {
  constructor(private readonly accounts: PaymentAccountsService) {}

  @Get(":restaurantId")
  state(@Req() req: Request, @Param("restaurantId") restaurantId: string) {
    return this.accounts.state(req.user as AuthUserContext, restaurantId);
  }

  @Post(":restaurantId")
  connect(@Req() req: Request, @Param("restaurantId") restaurantId: string, @Body() dto: ConnectAccountDto) {
    return this.accounts.connect(req.user as AuthUserContext, restaurantId, dto.country);
  }
}
