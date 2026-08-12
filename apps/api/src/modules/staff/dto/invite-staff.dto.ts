import { ApiProperty } from "@nestjs/swagger";
import { IsOptional, IsString, IsUUID } from "class-validator";
import { UserRole } from "@prisma/client";

export class InviteStaffDto {
  @ApiProperty({ description: "Existing user id to assign" })
  @IsUUID()
  userId!: string;

  @ApiProperty({ enum: UserRole })
  role!: UserRole;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  branchId?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  permissions?: Record<string, unknown>;
}
