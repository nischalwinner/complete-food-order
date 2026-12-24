import { PartialType } from "@nestjs/swagger";
import { Type } from "class-transformer";
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEmail,
  IsInt,
  IsISO4217CurrencyCode,
  IsOptional,
  IsString,
  IsTimeZone,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested
} from "class-validator";
import { CreateRestaurantDto } from "./create-restaurant.dto";

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export class DayHoursDto {
  @IsBoolean()
  closed: boolean;

  @Matches(TIME)
  open: string;

  @Matches(TIME)
  close: string;
}

export class UpdateRestaurantDto extends PartialType(CreateRestaurantDto) {
  @IsOptional()
  @IsTimeZone()
  override timezone?: string;

  @IsOptional()
  @IsISO4217CurrencyCode()
  override currency?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  phone?: string;

  /** An empty string clears the address. */
  @IsOptional()
  @ValidateIf((dto: UpdateRestaurantDto) => dto.email !== "")
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  @MaxLength(180)
  address?: string;

  @IsOptional()
  @IsBoolean()
  onlineOrderingEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  onlineBookingEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  autoConfirmBookings?: boolean;

  @IsOptional()
  @IsBoolean()
  deliveryEnabled?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(10_000_000)
  deliveryFee?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(10_000_000)
  minimumOrder?: number;

  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(240)
  prepMinutes?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  maxPartySize?: number;

  /** Hundredths of a percent: 1000 is 10%. */
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(5000)
  surchargeRate?: number;

  @IsOptional()
  @IsBoolean()
  surchargeSundays?: boolean;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { each: true })
  surchargeDates?: string[];

  /** Online bookings for more guests than this leave a card. Null turns it off. */
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  cardGuaranteeOver?: number | null;

  /** Per guest, in minor units. */
  @IsOptional()
  @IsInt()
  @Min(100)
  @Max(1_000_000)
  noShowFee?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(168)
  cancelNoticeHours?: number;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(7)
  @ArrayMaxSize(7)
  @ValidateNested({ each: true })
  @Type(() => DayHoursDto)
  openingHours?: DayHoursDto[];
}
