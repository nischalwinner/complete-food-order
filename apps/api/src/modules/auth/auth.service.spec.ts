import { UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { PrismaService } from "../prisma/prisma.service";
import { AuthService } from "./auth.service";

function setup(accountStatus: string) {
  const findUnique = jest.fn().mockResolvedValue({
    id: "u1",
    email: "u@example.com",
    globalRole: "MANAGER",
    accountStatus,
    staffMemberships: [{ restaurantId: "r1", branchId: "b1" }],
    restaurantsOwned: [{ id: "r1" }, { id: "r2" }]
  });
  return { service: new AuthService({ user: { findUnique } } as unknown as PrismaService, new JwtService()), findUnique };
}

describe("AuthService.buildUserContext", () => {
  it("combines memberships and owned restaurants without duplicates", async () => {
    const context = await setup("ACTIVE").service.buildUserContext("u1");
    expect(context.restaurantIds).toEqual(["r1", "r2"]);
    expect(context.branchIds).toEqual(["b1"]);
  });

  it("only loads active memberships", async () => {
    const { service, findUnique } = setup("ACTIVE");
    await service.buildUserContext("u1");
    expect(findUnique.mock.calls[0][0].include.staffMemberships.where.status).toBe("ACTIVE");
  });

  it("rejects suspended accounts even with a valid token", async () => {
    await expect(setup("SUSPENDED").service.buildUserContext("u1")).rejects.toThrow(UnauthorizedException);
  });
});
