import { OrderStatus, OrderType, PaymentMethod } from "@prisma/client";
import { Type } from "class-transformer";
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsEmail,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested
} from "class-validator";

export class OrderLineDto {
  @IsString()
  menuItemId: string;

  @IsInt()
  @Min(1)
  @Max(99)
  quantity: number;

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  modifierIds?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(300)
  notes?: string;
}

export class OrderLinesDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(60)
  @ValidateNested({ each: true })
  @Type(() => OrderLineDto)
  items: OrderLineDto[];
}

export class CustomLineDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name: string;

  /** Minor units. */
  @IsInt()
  @Min(0)
  @Max(10_000_000)
  unitPrice: number;

  @IsInt()
  @Min(1)
  @Max(99)
  quantity: number;
}

/** Staff can also add something that isn't on the menu. */
export class StaffLinesDto {
  @IsArray()
  @ArrayMaxSize(60)
  @ValidateNested({ each: true })
  @Type(() => OrderLineDto)
  items: OrderLineDto[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => CustomLineDto)
  customItems?: CustomLineDto[];
}

export class DiscountDto {
  /** Minor units. Zero removes the discount. */
  @IsInt()
  @Min(0)
  amount: number;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  reason?: string;
}

export class CreateOrderDto extends StaffLinesDto {
  @IsString()
  restaurantId: string;

  @IsEnum(OrderType)
  type: OrderType;

  @IsOptional()
  @IsString()
  tableId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  customerName?: string;

  @IsOptional()
  @IsEmail()
  customerEmail?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  customerPhone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  deliveryAddress?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

export class UpdateOrderStatusDto {
  @IsIn([OrderStatus.PREPARING, OrderStatus.READY, OrderStatus.COMPLETED, OrderStatus.CANCELLED])
  status: OrderStatus;
}

export class TakePaymentDto {
  @IsIn([PaymentMethod.CASH, PaymentMethod.CARD_TERMINAL])
  method: PaymentMethod;

  /** Minor units. */
  @IsInt()
  @Min(1)
  amount: number;

  /** Added on top of the amount, in minor units. */
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1_000_000)
  tip?: number;

  /** Cash handed over, in minor units. */
  @IsOptional()
  @IsInt()
  @Min(1)
  tendered?: number;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  reference?: string;
}

export class EmailTargetDto {
  @IsOptional()
  @IsEmail()
  email?: string;
}
