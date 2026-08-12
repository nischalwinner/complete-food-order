import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { AuthService } from "../auth.service";
import { JWT_ACCESS_STRATEGY } from "../constants";
import { AuthTokenPayload, AuthUserContext } from "../types";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, JWT_ACCESS_STRATEGY) {
  constructor(private readonly authService: AuthService) {
    const accessSecret = process.env.JWT_ACCESS_SECRET;
    if (!accessSecret) {
      throw new Error("JWT_ACCESS_SECRET is not configured.");
    }
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: accessSecret
    });
  }

  async validate(payload: AuthTokenPayload): Promise<AuthUserContext> {
    if (!payload.sub) {
      throw new UnauthorizedException("Invalid token payload.");
    }
    return this.authService.buildUserContext(payload.sub);
  }
}
