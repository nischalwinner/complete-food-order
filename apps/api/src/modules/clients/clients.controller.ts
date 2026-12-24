import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { UserRole } from "@prisma/client";
import { Roles } from "../auth/decorators/roles.decorator";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { ClientsService } from "./clients.service";
import { AddClientDto } from "./dto/add-client.dto";

@ApiTags("clients")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.SUPER_ADMIN)
@Controller({ path: "clients", version: "1" })
export class ClientsController {
  constructor(private readonly clients: ClientsService) {}

  @Get()
  list() {
    return this.clients.list();
  }

  @Post()
  add(@Body() dto: AddClientDto) {
    return this.clients.add(dto);
  }

  @Post(":restaurantId/sign-in-link")
  sendLink(@Param("restaurantId") restaurantId: string) {
    return this.clients.sendLink(restaurantId);
  }
}
