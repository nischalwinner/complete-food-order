import { Injectable, NotFoundException, ForbiddenException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { retiredValue } from "../prisma/retired-value";
import { CreateBranchDto } from "./dto/create-branch.dto";
import { UpdateBranchDto } from "./dto/update-branch.dto";
import { AuthUserContext } from "../auth/types";

@Injectable()
export class BranchesService {
  constructor(private readonly prisma: PrismaService) {}

  private async releaseDeletedCode(restaurantId: string, code: string): Promise<void> {
    await this.prisma.branch.updateMany({
      where: { restaurantId, code, deletedAt: { not: null } },
      data: { code: retiredValue(code) }
    });
  }

  async create(ctx: AuthUserContext, restaurantId: string, dto: CreateBranchDto) {
    // only allow if ctx has access to restaurant or super admin
    if (ctx.globalRole !== "SUPER_ADMIN" && !ctx.restaurantIds.includes(restaurantId)) {
      throw new ForbiddenException("Access denied to restaurant");
    }
    await this.releaseDeletedCode(restaurantId, dto.code);
    const branch = await this.prisma.branch.create({
      data: {
        restaurantId,
        name: dto.name,
        code: dto.code,
        city: dto.city ?? null,
        country: dto.country ?? null
      }
    });
    return branch;
  }

  async findAll(ctx: AuthUserContext) {
    if (ctx.globalRole === "SUPER_ADMIN") return this.prisma.branch.findMany({ where: { deletedAt: null, restaurant: { deletedAt: null } } });
    return this.prisma.branch.findMany({ where: { restaurantId: { in: ctx.restaurantIds }, deletedAt: null, restaurant: { deletedAt: null } } });
  }

  async findById(ctx: AuthUserContext, id: string) {
    const branch = await this.prisma.branch.findFirst({ where: { id, deletedAt: null, restaurant: { deletedAt: null } } });
    if (!branch) throw new NotFoundException("Branch not found");
    if (ctx.globalRole !== "SUPER_ADMIN" && !ctx.branchIds.includes(branch.id) && !ctx.restaurantIds.includes(branch.restaurantId)) {
      throw new ForbiddenException("Access denied");
    }
    return branch;
  }

  async update(ctx: AuthUserContext, id: string, dto: UpdateBranchDto) {
    const branch = await this.findById(ctx, id);
    if (dto.code) await this.releaseDeletedCode(branch.restaurantId, dto.code);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return this.prisma.branch.update({ where: { id }, data: { ...dto } as any });
  }

  async remove(ctx: AuthUserContext, id: string) {
    await this.findById(ctx, id);
    return this.prisma.branch.update({ where: { id }, data: { deletedAt: new Date() } });
  }
}
