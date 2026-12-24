import { Injectable, NotFoundException, ForbiddenException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { InviteStaffDto } from "./dto/invite-staff.dto";
import { UpdateStaffDto } from "./dto/update-staff.dto";
import { AuthUserContext } from "../auth/types";
import { Prisma } from "@prisma/client";

@Injectable()
export class StaffService {
  constructor(private readonly prisma: PrismaService) {}

  async invite(ctx: AuthUserContext, restaurantId: string, dto: InviteStaffDto) {
    // ensure inviter has access
    if (ctx.globalRole !== "SUPER_ADMIN" && !ctx.restaurantIds.includes(restaurantId)) {
      throw new ForbiddenException("Access denied to restaurant");
    }

    // ensure user exists
    const user = await this.prisma.user.findUnique({ where: { id: dto.userId } });
    if (!user) throw new NotFoundException("User not found");

    const staff = await this.prisma.restaurantStaff.create({
      data: {
        restaurantId,
        branchId: dto.branchId ?? null,
        userId: dto.userId,
        role: dto.role,
        permissions: dto.permissions ? (dto.permissions as unknown as Prisma.InputJsonValue) : Prisma.JsonNull,
        status: "INVITED",
        joinedAt: null
      }
    });

    return staff;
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
    await this.findById(ctx, id);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return this.prisma.restaurantStaff.update({ where: { id }, data: { ...dto } as any });
  }

  async remove(ctx: AuthUserContext, id: string) {
    await this.findById(ctx, id);
    return this.prisma.restaurantStaff.update({ where: { id }, data: { deletedAt: new Date() } });
  }
}
