import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { UserRole } from "@prisma/client";
import { ArrayMaxSize, ArrayMinSize, IsArray, IsEmail, IsString, MaxLength, MinLength } from "class-validator";
import { Request } from "express";
import { Roles } from "../auth/decorators/roles.decorator";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { AuthUserContext } from "../auth/types";
import { EmailsService } from "./emails.service";

export class SendEmailDto {
  @IsString()
  restaurantId: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(25)
  @IsEmail({}, { each: true })
  to: string[];

  @IsString()
  @MinLength(1)
  @MaxLength(180)
  subject: string;

  @IsString()
  @MinLength(1)
  @MaxLength(5000)
  body: string;
}

@ApiTags("emails")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER, UserRole.MANAGER)
@Controller({ path: "emails", version: "1" })
export class EmailsController {
  constructor(private readonly service: EmailsService) {}

  @Get()
  list(@Req() req: Request, @Query("restaurantId") restaurantId: string) {
    return this.service.list(req.user as AuthUserContext, restaurantId);
  }

  @Post()
  send(@Req() req: Request, @Body() dto: SendEmailDto) {
    return this.service.sendCustom(req.user as AuthUserContext, dto.restaurantId, dto.to, dto.subject, dto.body);
  }

  @Post(":id/resend")
  resend(@Req() req: Request, @Param("id") id: string) {
    return this.service.resend(req.user as AuthUserContext, id);
  }
}
