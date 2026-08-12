import { Module } from "@nestjs/common";
import { TenantGuard } from "./guards/tenant.guard";

@Module({
  providers: [TenantGuard],
  exports: [TenantGuard]
})
export class TenantModule {}
