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
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { PermissionsGuard } from "../auth/guards/permissions.guard";
import { RequirePermissions } from "../auth/decorators/require-permissions.decorator";
import { CreateFloorPlanDto } from "./dto/create-floor-plan.dto";
import { CreateReservationDto } from "./dto/create-reservation.dto";
import { CreateTableDto } from "./dto/create-table.dto";
import { ReservationsService } from "./reservations.service";
import { Request } from "express";

@ApiTags("reservations")
@ApiBearerAuth()
@Controller("api/v1")
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}

  @Get("/floors")
  @RequirePermissions("floor_plans.read")
  async listFloorPlans(@Req() req: Request) {
    return this.reservationsService.listFloorPlans(req.user as any);
  }

  @Post("/floors")
  @RequirePermissions("floor_plans.create")
  async createFloorPlan(@Body() dto: CreateFloorPlanDto, @Req() req: Request) {
    return this.reservationsService.createFloorPlan(dto, req.user as any);
  }

  @Get("/floors/:id")
  @RequirePermissions("floor_plans.read")
  async getFloorPlan(@Param("id") id: string, @Req() req: Request) {
    return this.reservationsService.getFloorPlan(id, req.user as any);
  }

  @Patch("/floors/:id")
  @RequirePermissions("floor_plans.update")
  async updateFloorPlan(@Param("id") id: string, @Body() dto: Partial<CreateFloorPlanDto>, @Req() req: Request) {
    return this.reservationsService.updateFloorPlan(id, dto, req.user as any);
  }

  @Delete("/floors/:id")
  @RequirePermissions("floor_plans.delete")
  async deleteFloorPlan(@Param("id") id: string, @Req() req: Request) {
    return this.reservationsService.deleteFloorPlan(id, req.user as any);
  }

  @Get("/tables")
  @RequirePermissions("tables.read")
  async listTables(@Req() req: Request, @Query("branchId") branchId?: string, @Query("floorPlanId") floorPlanId?: string) {
    return this.reservationsService.listTables(req.user as any, branchId, floorPlanId);
  }

  @Post("/tables")
  @RequirePermissions("tables.create")
  async createTable(@Body() dto: CreateTableDto, @Req() req: Request) {
    return this.reservationsService.createTable(dto, req.user as any);
  }

  @Get("/tables/:id")
  @RequirePermissions("tables.read")
  async getTable(@Param("id") id: string, @Req() req: Request) {
    return this.reservationsService.getTable(id, req.user as any);
  }

  @Patch("/tables/:id")
  @RequirePermissions("tables.update")
  async updateTable(@Param("id") id: string, @Body() dto: Partial<CreateTableDto>, @Req() req: Request) {
    return this.reservationsService.updateTable(id, dto, req.user as any);
  }

  @Delete("/tables/:id")
  @RequirePermissions("tables.delete")
  async deleteTable(@Param("id") id: string, @Req() req: Request) {
    return this.reservationsService.deleteTable(id, req.user as any);
  }

  @Get("/reservations")
  @RequirePermissions("reservations.read")
  async listReservations(@Req() req: Request, @Query("branchId") branchId?: string) {
    return this.reservationsService.listReservations(req.user as any, branchId);
  }

  @Post("/reservations")
  @RequirePermissions("reservations.create")
  async createReservation(@Body() dto: CreateReservationDto, @Req() req: Request) {
    return this.reservationsService.createReservation(dto, req.user as any);
  }

  @Get("/reservations/:id")
  @RequirePermissions("reservations.read")
  async getReservation(@Param("id") id: string, @Req() req: Request) {
    return this.reservationsService.getReservation(id, req.user as any);
  }

  @Patch("/reservations/:id")
  @RequirePermissions("reservations.update")
  async updateReservation(@Param("id") id: string, @Body() dto: Partial<CreateReservationDto>, @Req() req: Request) {
    return this.reservationsService.updateReservation(id, dto, req.user as any);
  }

  @Delete("/reservations/:id")
  @RequirePermissions("reservations.delete")
  async deleteReservation(@Param("id") id: string, @Req() req: Request) {
    return this.reservationsService.deleteReservation(id, req.user as any);
  }
}
