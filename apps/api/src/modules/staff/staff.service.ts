import { ConflictException, Injectable, NotFoundException, ForbiddenException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { InviteStaffDto } from "./dto/invite-staff.dto";
import { UpdateStaffDto } from "./dto/update-staff.dto";
import { AuthUserContext } from "../auth/types";
import { Prisma, StaffStatus } from "@prisma/client";

@Injectable()
export class StaffService {
  constructor(private readonly prisma: PrismaService) {}

  private async ensureBranchBelongsToRestaurant(restaurantId: string, branchId?: string | null): Promise<void> {
    if (!branchId) return;
    const branch = await this.prisma.branch.findFirst({ where: { id: branchId, restaurantId, deletedAt: null } });
    if (!branch) throw new NotFoundException("Branch not found for restaurant");
  }

  async invite(ctx: AuthUserContext, restaurantId: string, dto: InviteStaffDto) {
    // ensure inviter has access
    if (ctx.globalRole !== "SUPER_ADMIN" && !ctx.restaurantIds.includes(restaurantId)) {
      throw new ForbiddenException("Access denied to restaurant");
    }

    // ensure user exists
    const user = await this.prisma.user.findUnique({ where: { id: dto.userId } });
    if (!user) throw new NotFoundException("User not found");

    await this.ensureBranchBelongsToRestaurant(restaurantId, dto.branchId);

    const membership = { restaurantId, branchId: dto.branchId ?? null, userId: dto.userId };
    const current = await this.prisma.restaurantStaff.findFirst({ where: { ...membership, deletedAt: null } });
    if (current) throw new ConflictException("This user is already on the team or has been invited.");

    const invitation = {
      role: dto.role,
      permissions: dto.permissions ? (dto.permissions as unknown as Prisma.InputJsonValue) : Prisma.JsonNull,
      status: StaffStatus.INVITED,
      joinedAt: null,
      deletedAt: null
    };
    // Re-inviting someone who was removed reuses their old record, which still holds the unique key.
    const removed = await this.prisma.restaurantStaff.findFirst({ where: membership });
    return removed
      ? this.prisma.restaurantStaff.update({ where: { id: removed.id }, data: invitation })
      : this.prisma.restaurantStaff.create({ data: { ...membership, ...invitation } });
  }

  async list(ctx: AuthUserContext) {
    if (ctx.globalRole === "SUPER_ADMIN") return this.prisma.restaurantStaff.findMany({ where: { deletedAt: null, restaurant: { deletedAt: null } } });
    return this.prisma.restaurantStaff.findMany({ where: { restaurantId: { in: ctx.restaurantIds }, deletedAt: null, restaurant: { deletedAt: null } } });
  }

  async findById(ctx: AuthUserContext, id: string) {
    const staff = await this.prisma.restaurantStaff.findFirst({ where: { id, deletedAt: null, restaurant: { deletedAt: null } } });
    if (!staff) throw new NotFoundException("Staff not found");
    if (ctx.globalRole !== "SUPER_ADMIN" && !ctx.restaurantIds.includes(staff.restaurantId)) {
      throw new ForbiddenException("Access denied");
    }
    return staff;
  }

  async update(ctx: AuthUserContext, id: string, dto: UpdateStaffDto) {
    const staff = await this.findById(ctx, id);
    await this.ensureBranchBelongsToRestaurant(staff.restaurantId, dto.branchId);
    const joinedAt = dto.status === StaffStatus.ACTIVE && !staff.joinedAt ? { joinedAt: new Date() } : {};
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return this.prisma.restaurantStaff.update({ where: { id }, data: { ...dto, ...joinedAt } as any });
  }

  async remove(ctx: AuthUserContext, id: string) {
    await this.findById(ctx, id);
    return this.prisma.restaurantStaff.update({ where: { id }, data: { deletedAt: new Date() } });
  }
}
