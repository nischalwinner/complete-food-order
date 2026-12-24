import { OrderType } from "@prisma/client";
import { Transform } from "class-transformer";
import { IsBoolean, IsDateString, IsEmail, IsIn, IsInt, IsOptional, IsString, Matches, MaxLength, Min, MinLength } from "class-validator";
import { OrderLinesDto } from "../../orders/dto/orders.dto";

const trim = ({ value }: { value: unknown }): unknown => (typeof value === "string" ? value.trim() : value);
const PHONE = /^[+\d][\d\s()-]{6,24}$/;
const PHONE_MESSAGE = { message: "Enter a valid phone number." };

export class PlaceOrderDto extends OrderLinesDto {
  @IsIn([OrderType.TAKEAWAY, OrderType.DELIVERY])
  type: OrderType;

  @IsBoolean()
  payOnline: boolean;

  @Transform(trim)
  @IsString()
  @MinLength(1, { message: "Enter your name." })
  @MaxLength(100)
  customerName: string;

  @Transform(trim)
  @IsEmail({}, { message: "Enter a valid email address." })
  customerEmail: string;

  @Transform(trim)
  @Matches(PHONE, PHONE_MESSAGE)
  customerPhone: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  deliveryAddress?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

export class PlaceBookingDto {
  /** The total fee shown to the guest when they agreed to the card terms, in minor units. */
  @IsOptional()
  @IsInt()
  @Min(0)
  acceptedFee?: number;

  @IsDateString()
  time: string;

  @IsInt()
  @Min(1)
  partySize: number;

  @Transform(trim)
  @IsString()
  @MinLength(1, { message: "Enter your name." })
  @MaxLength(100)
  customerName: string;

  @Transform(trim)
  @IsEmail({}, { message: "Enter a valid email address." })
  customerEmail: string;

  @Transform(trim)
  @Matches(PHONE, PHONE_MESSAGE)
  customerPhone: string;

  @IsOptional()
  @IsString()
  @MaxLength(180)
  notes?: string;
}
