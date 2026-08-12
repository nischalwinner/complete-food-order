import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findById(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        globalRole: true,
        accountStatus: true,
        staffMemberships: {
          where: { deletedAt: null },
          select: {
            id: true,
            role: true,
            restaurantId: true,
            branchId: true,
            status: true
          }
        }
      }
    });
  }
}
