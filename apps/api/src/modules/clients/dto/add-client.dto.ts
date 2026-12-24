import { Transform } from "class-transformer";
import { IsEmail, IsNotEmpty, IsOptional, IsString, IsTimeZone, Matches, MaxLength } from "class-validator";

const trimmed = () => Transform(({ value }: { value: unknown }) => (typeof value === "string" ? value.trim() : value));

export class AddClientDto {
  @trimmed()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  restaurantName!: string;

  @Matches(/^[A-Z]{3}$/)
  currency!: string;

  @IsTimeZone()
  timezone!: string;

  @trimmed()
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  firstName!: string;

  @trimmed()
  @IsOptional()
  @IsString()
  @MaxLength(60)
  lastName?: string;

  @trimmed()
  @IsEmail()
  email!: string;
}
