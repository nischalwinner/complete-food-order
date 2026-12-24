import { ApiPropertyOptional, OmitType, PartialType } from "@nestjs/swagger";
import { StaffStatus } from "@prisma/client";
import { IsIn, IsOptional } from "class-validator";
import { InviteStaffDto } from "./invite-staff.dto";

const SETTABLE_STATUSES = [StaffStatus.ACTIVE, StaffStatus.SUSPENDED];

export class UpdateStaffDto extends PartialType(OmitType(InviteStaffDto, ["userId"] as const)) {
  @ApiPropertyOptional({ enum: SETTABLE_STATUSES })
  @IsOptional()
  @IsIn(SETTABLE_STATUSES)
  status?: StaffStatus;
}
