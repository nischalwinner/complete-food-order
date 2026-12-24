import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { UserRole } from "@prisma/client";
import { Request } from "express";
import { Roles } from "../auth/decorators/roles.decorator";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { AuthUserContext } from "../auth/types";
import { AddToWaitlistDto, SeatFromWaitlistDto } from "./waitlist.dto";
import { WaitlistService } from "./waitlist.service";

@ApiTags("waitlist")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER, UserRole.MANAGER, UserRole.FOH)
@Controller({ path: "waitlist", version: "1" })
export class WaitlistController {
  constructor(private readonly service: WaitlistService) {}

  @Get()
  list(@Req() req: Request, @Query("restaurantId") restaurantId: string) {
    return this.service.list(req.user as AuthUserContext, restaurantId);
  }

  @Post()
  add(@Req() req: Request, @Body() dto: AddToWaitlistDto) {
    return this.service.add(req.user as AuthUserContext, dto);
  }

  @Post(":id/notify")
  notify(@Req() req: Request, @Param("id") id: string) {
    return this.service.notify(req.user as AuthUserContext, id);
  }

  @Post(":id/leave")
  leave(@Req() req: Request, @Param("id") id: string) {
    return this.service.leave(req.user as AuthUserContext, id);
  }

  @Post(":id/seat")
  seat(@Req() req: Request, @Param("id") id: string, @Body() dto: SeatFromWaitlistDto) {
    return this.service.seat(req.user as AuthUserContext, id, dto);
  }
}
