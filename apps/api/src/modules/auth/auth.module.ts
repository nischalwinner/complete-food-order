import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { PasswordLinksService } from "./password-links.service";
import { JwtStrategy } from "./strategies/jwt.strategy";
import { RolesGuard } from "./guards/roles.guard";
import { JwtAuthGuard } from "./guards/jwt-auth.guard";
import { PermissionsGuard } from "./guards/permissions.guard";

@Module({
  imports: [
    JwtModule.register({
      global: false
    })
  ],
  controllers: [AuthController],
  providers: [AuthService, PasswordLinksService, JwtStrategy, RolesGuard, JwtAuthGuard, PermissionsGuard],
  exports: [AuthService, PasswordLinksService, RolesGuard, JwtAuthGuard, PermissionsGuard]
})
export class AuthModule {}
