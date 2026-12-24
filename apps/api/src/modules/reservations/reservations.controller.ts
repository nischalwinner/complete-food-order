import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Request } from "express";
import { RequirePermissions } from "../auth/decorators/require-permissions.decorator";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { PermissionsGuard } from "../auth/guards/permissions.guard";
import { AuthUserContext } from "../auth/types";
import { CreateReservationDto } from "./dto/create-reservation.dto";
import { UpdateReservationDto } from "./dto/update-reservation.dto";
import { ListReservationsDto } from "./dto/list-reservations.dto";
import { GuaranteesService } from "./guarantees.service";
import { ReservationsService } from "./reservations.service";

@ApiTags("reservations")
@ApiBearerAuth()
@Controller({ path: "reservations", version: "1" })
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ReservationsController {
  constructor(
    private readonly reservationsService: ReservationsService,
    private readonly guarantees: GuaranteesService
  ) {}

  @Get()
  @RequirePermissions("reservations.read")
  async listReservations(@Req() req: Request, @Query() query: ListReservationsDto) {
    return this.reservationsService.listReservations(req.user as AuthUserContext, query);
  }

  @Post()
  @RequirePermissions("reservations.create")
  async createReservation(@Body() dto: CreateReservationDto, @Req() req: Request) {
    return this.reservationsService.createReservation(dto, req.user as AuthUserContext);
  }

  @Get(":id")
  @RequirePermissions("reservations.read")
  async getReservation(@Param("id") id: string, @Req() req: Request) {
    return this.reservationsService.getReservation(id, req.user as AuthUserContext);
  }

  @Patch(":id")
  @RequirePermissions("reservations.update")
  async updateReservation(@Param("id") id: string, @Body() dto: UpdateReservationDto, @Req() req: Request) {
    return this.reservationsService.updateReservation(id, dto, req.user as AuthUserContext);
  }

  /** Emails the guest a link to leave their card. */
  @Post(":id/request-card")
  @RequirePermissions("reservations.update")
  async requestCard(@Param("id") id: string, @Req() req: Request) {
    return this.guarantees.requestCard(await this.reservationsService.getReservation(id, req.user as AuthUserContext));
  }

  /** Floor staff don't hold this permission: only managers and owners charge guests. */
  @Post(":id/charge-fee")
  @RequirePermissions("reservations.charge")
  async chargeFee(@Param("id") id: string, @Req() req: Request) {
    return this.guarantees.chargeFee(await this.reservationsService.getReservation(id, req.user as AuthUserContext));
  }

  @Delete(":id")
  @RequirePermissions("reservations.delete")
  async deleteReservation(@Param("id") id: string, @Req() req: Request) {
    return this.reservationsService.deleteReservation(id, req.user as AuthUserContext);
  }
}
