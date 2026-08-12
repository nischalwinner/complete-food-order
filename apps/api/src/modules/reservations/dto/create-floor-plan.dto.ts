import { IsInt, IsOptional, IsString, Min } from "class-validator";

export class CreateFloorPlanDto {
  @IsString()
  restaurantId: string;

  @IsOptional()
  @IsString()
  branchId?: string;

  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  width?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  height?: number;

  @IsOptional()
  @IsString()
  background?: string;
}
