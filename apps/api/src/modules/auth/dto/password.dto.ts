import { IsEmail, IsString, Matches, MaxLength, MinLength } from "class-validator";

export class ForgotPasswordDto {
  @IsEmail()
  email!: string;
}

export class SetPasswordDto {
  @Matches(/^[0-9a-f]{64}$/, { message: "This link isn't complete. Open it again from your email." })
  token!: string;

  @IsString()
  @MinLength(8, { message: "Use at least 8 characters." })
  @MaxLength(200)
  password!: string;
}
