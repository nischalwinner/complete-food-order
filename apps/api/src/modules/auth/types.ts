import { UserRole } from "@prisma/client";

export interface AuthTokenPayload {
  sub: string;
  email: string;
  globalRole: UserRole;
}

export interface AuthUserContext extends AuthTokenPayload {
  restaurantIds: string[];
  branchIds: string[];
  permissions?: string[];
  name?: string;
}

export interface RefreshTokenPayload extends AuthTokenPayload {
  /** Id of the stored refresh token. Missing on tokens issued before ids were added. */
  jti?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}
