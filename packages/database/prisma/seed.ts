import { PrismaClient, AccountStatus, StaffStatus, UserRole } from "@prisma/client";
import * as argon2 from "argon2";

const prisma = new PrismaClient();

const password = "ChangeMe123!";

async function ensureUser(email: string, firstName: string, lastName: string, role: UserRole) {
  const passwordHash = await argon2.hash(password);

  return prisma.user.upsert({
    where: { email },
    update: {
      firstName,
      lastName,
      globalRole: role,
      accountStatus: AccountStatus.ACTIVE,
      emailVerifiedAt: new Date()
    },
    create: {
      email,
      passwordHash,
      firstName,
      lastName,
      globalRole: role,
      accountStatus: AccountStatus.ACTIVE,
      emailVerifiedAt: new Date()
    }
  });
}

async function main(): Promise<void> {
  const superAdmin = await ensureUser("superadmin@demo-restaurant.com", "Super", "Admin", UserRole.SUPER_ADMIN);
  const owner = await ensureUser("owner@demo-restaurant.com", "Demo", "Owner", UserRole.RESTAURANT_OWNER);
  const manager = await ensureUser("manager@demo-restaurant.com", "Demo", "Manager", UserRole.MANAGER);
  const staff = await ensureUser("staff@demo-restaurant.com", "Demo", "Staff", UserRole.FOH);
  const customer = await ensureUser("customer@demo-restaurant.com", "Demo", "Customer", UserRole.CUSTOMER);

  const restaurant = await prisma.restaurant.upsert({
    where: { slug: "demo-restaurant" },
    update: {},
    create: {
      name: "Demo Restaurant",
      slug: "demo-restaurant",
      ownerId: owner.id,
      currency: "GBP",
      timezone: "Europe/London"
    }
  });

  const branch = await prisma.branch.upsert({
    where: {
      restaurantId_code: {
        restaurantId: restaurant.id,
        code: "MAIN"
      }
    },
    update: {},
    create: {
      restaurantId: restaurant.id,
      name: "Main Branch",
      code: "MAIN",
      city: "London",
      country: "UK"
    }
  });

  await prisma.restaurantStaff.upsert({
    where: {
      restaurantId_userId_branchId: {
        restaurantId: restaurant.id,
        userId: owner.id,
        branchId: branch.id
      }
    },
    update: {},
    create: {
      restaurantId: restaurant.id,
      branchId: branch.id,
      userId: owner.id,
      role: UserRole.RESTAURANT_OWNER,
      status: StaffStatus.ACTIVE,
      joinedAt: new Date(),
      permissions: { canManageRestaurant: true, canManageStaff: true, canManageOrders: true }
    }
  });

  await prisma.restaurantStaff.upsert({
    where: {
      restaurantId_userId_branchId: {
        restaurantId: restaurant.id,
        userId: manager.id,
        branchId: branch.id
      }
    },
    update: {},
    create: {
      restaurantId: restaurant.id,
      branchId: branch.id,
      userId: manager.id,
      role: UserRole.MANAGER,
      status: StaffStatus.ACTIVE,
      joinedAt: new Date(),
      permissions: { canScheduleStaff: true, canReviewMetrics: true, canManageReservations: true }
    }
  });

  await prisma.restaurantStaff.upsert({
    where: {
      restaurantId_userId_branchId: {
        restaurantId: restaurant.id,
        userId: staff.id,
        branchId: branch.id
      }
    },
    update: {},
    create: {
      restaurantId: restaurant.id,
      branchId: branch.id,
      userId: staff.id,
      role: UserRole.FOH,
      status: StaffStatus.ACTIVE,
      joinedAt: new Date(),
      permissions: { canServeCustomers: true, canManageOrders: true }
    }
  });

  const category = await prisma.menuCategory.upsert({
    where: { restaurantId_slug: { restaurantId: restaurant.id, slug: "starters" } },
    update: {},
    create: {
      restaurantId: restaurant.id,
      branchId: branch.id,
      name: "Starters",
      slug: "starters",
      description: "Popular starters and small plates"
    }
  });

  const modifier = await prisma.menuModifier.upsert({
    where: { restaurantId_slug: { restaurantId: restaurant.id, slug: "extra-cheese" } },
    update: {},
    create: {
      restaurantId: restaurant.id,
      branchId: branch.id,
      name: "Extra Cheese",
      slug: "extra-cheese",
      description: "Add extra cheese",
      price: 1.5,
      isRequired: false,
      minSelections: 0,
      maxSelections: 1
    }
  });

  const menuItem = await prisma.menuItem.upsert({
    where: { restaurantId_slug: { restaurantId: restaurant.id, slug: "margherita-pizza" } },
    update: {},
    create: {
      restaurantId: restaurant.id,
      branchId: branch.id,
      categoryId: category.id,
      name: "Margherita Pizza",
      slug: "margherita-pizza",
      description: "Classic tomato, basil and mozzarella",
      price: 12.5,
      tags: ["pizza", "vegetarian"],
      allergens: ["milk"]
    }
  });

  await prisma.menuItemModifier.upsert({
    where: { menuItemId_modifierId: { menuItemId: menuItem.id, modifierId: modifier.id } },
    update: {},
    create: {
      menuItemId: menuItem.id,
      modifierId: modifier.id
    }
  });

  console.log("Seeded demo users:", {
    superAdmin: superAdmin.email,
    owner: owner.email,
    manager: manager.email,
    staff: staff.email,
    customer: customer.email,
    password
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error: unknown) => {
    // eslint-disable-next-line no-console
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
