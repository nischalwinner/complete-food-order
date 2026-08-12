import { IsEnum, IsInt, IsOptional, IsString, Min, Matches } from "class-validator";
import { TableStatus } from "@prisma/client";

export class CreateTableDto {
  @IsString()
  restaurantId: string;

  @IsOptional()
  @IsString()
  branchId?: string;

  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d+$/)
  tableNumber?: string;

  @IsInt()
  @Min(1)
  capacity: number;

  @IsOptional()
  @IsString()
  shape?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  width?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  height?: number;

  @IsOptional()
  @IsInt()
  x?: number;

  @IsOptional()
  @IsInt()
  y?: number;

  @IsOptional()
  @IsInt()
  rotation?: number;

  @IsOptional()
  @IsEnum(TableStatus)
  status?: TableStatus;

  @IsOptional()
  @IsString()
  floorPlanId?: string;
}
