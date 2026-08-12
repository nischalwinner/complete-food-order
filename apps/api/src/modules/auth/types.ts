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
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}
