import { UserRole } from "@prisma/client";
import { IsEmail, IsIn, IsOptional, IsString, MaxLength, MinLength } from "class-validator";

export class AddMemberDto {
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  firstName: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  lastName?: string;

  @IsEmail()
  email: string;

  @IsIn([UserRole.MANAGER, UserRole.FOH, UserRole.KITCHEN])
  role: UserRole;

  /** Needed only when the person has no account yet. */
  @IsOptional()
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password?: string;

  @IsOptional()
  @IsString()
  branchId?: string;
}
