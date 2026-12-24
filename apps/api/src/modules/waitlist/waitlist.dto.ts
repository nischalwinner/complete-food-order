import { IsEmail, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from "class-validator";

export class AddToWaitlistDto {
  @IsString()
  restaurantId: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  customerName: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  customerPhone?: string;

  @IsOptional()
  @IsEmail()
  customerEmail?: string;

  @IsInt()
  @Min(1)
  @Max(100)
  partySize: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(240)
  quotedMinutes?: number;

  @IsOptional()
  @IsString()
  @MaxLength(180)
  notes?: string;
}

export class SeatFromWaitlistDto {
  @IsString()
  tableId: string;

  @IsOptional()
  @IsInt()
  @Min(15)
  @Max(480)
  durationMinutes?: number;
}
