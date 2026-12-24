import { Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { randomUUID } from "node:crypto";
import * as argon2 from "argon2";
import { AccountStatus, StaffStatus, User, UserRole } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { LoginDto } from "./dto/login.dto";
import { RefreshTokenDto } from "./dto/refresh-token.dto";
import { RegisterDto } from "./dto/register.dto";
import { AuthTokenPayload, AuthTokens, AuthUserContext, RefreshTokenPayload } from "./types";

const getRequiredEnv = (name: string): string => {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not configured.`);
  }
  return value;
};

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService
  ) {}

  async register(dto: RegisterDto): Promise<AuthTokens> {
    const existingUser = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existingUser) {
      throw new UnauthorizedException("User already exists.");
    }

    const passwordHash = await argon2.hash(dto.password);
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        firstName: dto.firstName,
        lastName: dto.lastName,
        phone: dto.phone ?? null,
        globalRole: UserRole.CUSTOMER,
        accountStatus: AccountStatus.ACTIVE,
        emailVerifiedAt: new Date()
      }
    });

    return this.issueTokens(user);
  }

  async login(dto: LoginDto): Promise<AuthTokens> {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) {
      throw new UnauthorizedException("Invalid credentials.");
    }
    const isValid = await argon2.verify(user.passwordHash, dto.password);
    if (!isValid) {
      throw new UnauthorizedException("Invalid credentials.");
    }
    if (user.accountStatus !== AccountStatus.ACTIVE) {
      throw new UnauthorizedException("Account is not active.");
    }

    return this.issueTokens(user);
  }

  async refresh(dto: RefreshTokenDto): Promise<AuthTokens> {
    const payload = await this.jwtService
      .verifyAsync<RefreshTokenPayload>(dto.refreshToken, {
        secret: getRequiredEnv("JWT_REFRESH_SECRET")
      })
      .catch(() => {
        throw new UnauthorizedException("Refresh token is invalid or expired.");
      });

    const tokenRecord = await this.prisma.refreshToken.findFirst({
      where: {
        // Each device has its own token, so signing in elsewhere does not sign this one out.
        ...(payload.jti ? { id: payload.jti } : {}),
        userId: payload.sub,
        revokedAt: null,
        expiresAt: {
          gt: new Date()
        }
      },
      orderBy: { createdAt: "desc" }
    });

    if (!tokenRecord) {
      throw new UnauthorizedException("Refresh token is invalid or expired.");
    }

    const tokenMatches = await argon2.verify(tokenRecord.tokenHash, dto.refreshToken);
    if (!tokenMatches) {
      throw new UnauthorizedException("Refresh token is invalid.");
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub }
    });
    if (!user) {
      throw new UnauthorizedException("User no longer exists.");
    }
    if (user.accountStatus !== AccountStatus.ACTIVE) {
      throw new UnauthorizedException("Account is not active.");
    }

    const claimed = await this.prisma.refreshToken.updateMany({
      where: { id: tokenRecord.id, revokedAt: null },
      data: { revokedAt: new Date() }
    });
    if (claimed.count === 0) {
      throw new UnauthorizedException("Refresh token was already used.");
    }

    return this.issueTokens(user);
  }

  async buildUserContext(userId: string): Promise<AuthUserContext> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        staffMemberships: {
          // Invited and suspended members have no access until they are made active.
          where: { status: StaffStatus.ACTIVE, deletedAt: null, restaurant: { deletedAt: null } },
          select: {
            restaurantId: true,
            branchId: true
          }
        },
        restaurantsOwned: {
          where: { deletedAt: null },
          select: { id: true }
        }
      }
    });

    if (!user) {
      throw new UnauthorizedException("User not found.");
    }
    if (user.accountStatus !== AccountStatus.ACTIVE) {
      throw new UnauthorizedException("Account is not active.");
    }

    return {
      sub: user.id,
      email: user.email,
      name: `${user.firstName} ${user.lastName}`.trim(),
      globalRole: user.globalRole,
      // Owners have access to their restaurants even without a staff membership.
      restaurantIds: Array.from(
        new Set([
          ...user.staffMemberships.map((membership) => membership.restaurantId),
          ...user.restaurantsOwned.map((restaurant) => restaurant.id)
        ])
      ),
      branchIds: user.staffMemberships.flatMap((membership) =>
        membership.branchId ? [membership.branchId] : []
      )
    };
  }

  private async issueTokens(user: User): Promise<AuthTokens> {
    const payload: AuthTokenPayload = {
      sub: user.id,
      email: user.email,
      globalRole: user.globalRole
    };

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: getRequiredEnv("JWT_ACCESS_SECRET"),
      expiresIn: process.env.JWT_ACCESS_TTL ?? "900s"
    });

    const tokenId = randomUUID();
    const refreshToken = await this.jwtService.signAsync(payload, {
      jwtid: tokenId,
      secret: getRequiredEnv("JWT_REFRESH_SECRET"),
      expiresIn: process.env.JWT_REFRESH_TTL ?? "7d"
    });

    await this.prisma.refreshToken.create({
      data: {
        id: tokenId,
        userId: user.id,
        tokenHash: await argon2.hash(refreshToken),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      }
    });

    return { accessToken, refreshToken };
  }
}
