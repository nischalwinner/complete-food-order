import { PartialType } from "@nestjs/swagger";
import { InviteStaffDto } from "./invite-staff.dto";

export class UpdateStaffDto extends PartialType(InviteStaffDto) {}
