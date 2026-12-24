import { PrismaClient, AccountStatus, StaffStatus, UserRole, ReservationStatus } from "@prisma/client";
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

async function createCustomers() {
  const customerEmails = [
    { email: "john.smith@example.com", firstName: "John", lastName: "Smith" },
    { email: "sarah.johnson@example.com", firstName: "Sarah", lastName: "Johnson" },
    { email: "mike.williams@example.com", firstName: "Mike", lastName: "Williams" },
    { email: "emma.brown@example.com", firstName: "Emma", lastName: "Brown" },
    { email: "david.taylor@example.com", firstName: "David", lastName: "Taylor" }
  ];

  const customers = [];
  for (const { email, firstName, lastName } of customerEmails) {
    const user = await ensureUser(email, firstName, lastName, UserRole.CUSTOMER);
    customers.push(user);
  }
  return customers;
}

async function main(): Promise<void> {
  // Create users
  const superAdmin = await ensureUser("superadmin@demo-restaurant.com", "Super", "Admin", UserRole.SUPER_ADMIN);
  const owner = await ensureUser("owner@demo-restaurant.com", "Demo", "Owner", UserRole.RESTAURANT_OWNER);
  const manager = await ensureUser("manager@demo-restaurant.com", "Demo", "Manager", UserRole.MANAGER);
  const chef = await ensureUser("chef@demo-restaurant.com", "Marco", "Chef", UserRole.KITCHEN);
  const fohStaff = await ensureUser("staff@demo-restaurant.com", "Demo", "Staff", UserRole.FOH);
  const driver = await ensureUser("driver@demo-restaurant.com", "Alex", "Driver", UserRole.DRIVER);
  const customer = await ensureUser("customer@demo-restaurant.com", "Demo", "Customer", UserRole.CUSTOMER);
  const customers = await createCustomers();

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

  // Create multiple branches
  const mainBranch = await prisma.branch.upsert({
    where: {
      restaurantId_code: {
        restaurantId: restaurant.id,
        code: "MAIN"
      }
    },
    update: {},
    create: {
      restaurantId: restaurant.id,
      name: "Main Branch - Central London",
      code: "MAIN",
      city: "London",
      country: "UK"
    }
  });

  const secondaryBranch = await prisma.branch.upsert({
    where: {
      restaurantId_code: {
        restaurantId: restaurant.id,
        code: "WEST"
      }
    },
    update: {},
    create: {
      restaurantId: restaurant.id,
      name: "Secondary Branch - West London",
      code: "WEST",
      city: "West London",
      country: "UK"
    }
  });

  // Assign staff to branches
  const staffMembers = [
    { user: owner, role: UserRole.RESTAURANT_OWNER, perms: { canManageRestaurant: true, canManageStaff: true, canManageOrders: true } },
    { user: manager, role: UserRole.MANAGER, perms: { canScheduleStaff: true, canReviewMetrics: true, canManageReservations: true } },
    { user: chef, role: UserRole.KITCHEN, perms: { canManageOrders: true, canManagePrepStation: true } },
    { user: fohStaff, role: UserRole.FOH, perms: { canServeCustomers: true, canManageOrders: true } },
    { user: driver, role: UserRole.DRIVER, perms: { canDeliverOrders: true } }
  ];

  for (const { user, role, perms } of staffMembers) {
    await prisma.restaurantStaff.upsert({
      where: {
        restaurantId_userId_branchId: {
          restaurantId: restaurant.id,
          userId: user.id,
          branchId: mainBranch.id
        }
      },
      update: {},
      create: {
        restaurantId: restaurant.id,
        branchId: mainBranch.id,
        userId: user.id,
        role,
        status: StaffStatus.ACTIVE,
        joinedAt: new Date(),
        permissions: perms as any
      }
    });
  }

  // Add additional FOH staff to secondary branch
  const additionalFohStaff = [
    await ensureUser("anna.smith@demo-restaurant.com", "Anna", "Smith", UserRole.FOH),
    await ensureUser("bob.jones@demo-restaurant.com", "Bob", "Jones", UserRole.FOH)
  ];

  for (const staff of additionalFohStaff) {
    await prisma.restaurantStaff.upsert({
      where: {
        restaurantId_userId_branchId: {
          restaurantId: restaurant.id,
          userId: staff.id,
          branchId: secondaryBranch.id
        }
      },
      update: {},
      create: {
        restaurantId: restaurant.id,
        branchId: secondaryBranch.id,
        userId: staff.id,
        role: UserRole.FOH,
        status: StaffStatus.ACTIVE,
        joinedAt: new Date(),
        permissions: { canServeCustomers: true, canManageOrders: true }
      }
    });
  }

  // Create menu categories
  const categories = await Promise.all([
    prisma.menuCategory.upsert({
      where: { restaurantId_slug: { restaurantId: restaurant.id, slug: "starters" } },
      update: {},
      create: {
        restaurantId: restaurant.id,
        branchId: mainBranch.id,
        name: "Starters",
        slug: "starters",
        description: "Popular starters and small plates",
        sortOrder: 1
      }
    }),
    prisma.menuCategory.upsert({
      where: { restaurantId_slug: { restaurantId: restaurant.id, slug: "mains" } },
      update: {},
      create: {
        restaurantId: restaurant.id,
        branchId: mainBranch.id,
        name: "Main Courses",
        slug: "mains",
        description: "Classic and contemporary main dishes",
        sortOrder: 2
      }
    }),
    prisma.menuCategory.upsert({
      where: { restaurantId_slug: { restaurantId: restaurant.id, slug: "pizza" } },
      update: {},
      create: {
        restaurantId: restaurant.id,
        branchId: mainBranch.id,
        name: "Pizza",
        slug: "pizza",
        description: "Wood-fired pizzas",
        sortOrder: 3
      }
    }),
    prisma.menuCategory.upsert({
      where: { restaurantId_slug: { restaurantId: restaurant.id, slug: "desserts" } },
      update: {},
      create: {
        restaurantId: restaurant.id,
        branchId: mainBranch.id,
        name: "Desserts",
        slug: "desserts",
        description: "Sweet treats and desserts",
        sortOrder: 4
      }
    }),
    prisma.menuCategory.upsert({
      where: { restaurantId_slug: { restaurantId: restaurant.id, slug: "drinks" } },
      update: {},
      create: {
        restaurantId: restaurant.id,
        branchId: mainBranch.id,
        name: "Beverages",
        slug: "drinks",
        description: "Soft drinks, wines, and cocktails",
        sortOrder: 5
      }
    })
  ]);

  // Create modifiers
  const modifiers = await Promise.all([
    prisma.menuModifier.upsert({
      where: { restaurantId_slug: { restaurantId: restaurant.id, slug: "extra-cheese" } },
      update: {},
      create: {
        restaurantId: restaurant.id,
        branchId: mainBranch.id,
        name: "Extra Cheese",
        slug: "extra-cheese",
        description: "Add extra cheese",
        price: 1.5,
        isRequired: false,
        minSelections: 0,
        maxSelections: 1
      }
    }),
    prisma.menuModifier.upsert({
      where: { restaurantId_slug: { restaurantId: restaurant.id, slug: "no-sauce" } },
      update: {},
      create: {
        restaurantId: restaurant.id,
        branchId: mainBranch.id,
        name: "No Sauce",
        slug: "no-sauce",
        description: "Remove sauce",
        price: 0,
        isRequired: false,
        minSelections: 0,
        maxSelections: 1
      }
    }),
    prisma.menuModifier.upsert({
      where: { restaurantId_slug: { restaurantId: restaurant.id, slug: "protein-choice" } },
      update: {},
      create: {
        restaurantId: restaurant.id,
        branchId: mainBranch.id,
        name: "Protein Choice",
        slug: "protein-choice",
        description: "Choose your protein",
        price: 0,
        isRequired: true,
        minSelections: 1,
        maxSelections: 1
      }
    })
  ]);

  // Create menu items
  const startersCategory = categories[0];
  const mainsCategory = categories[1];
  const pizzaCategory = categories[2];
  const dessertsCategory = categories[3];
  const drinksCategory = categories[4];

  const menuItems = await Promise.all([
    // Starters
    prisma.menuItem.upsert({
      where: { restaurantId_slug: { restaurantId: restaurant.id, slug: "bruschetta" } },
      update: {},
      create: {
        restaurantId: restaurant.id,
        branchId: mainBranch.id,
        categoryId: startersCategory.id,
        name: "Bruschetta al Pomodoro",
        slug: "bruschetta",
        description: "Toasted bread with tomato, garlic, and basil",
        price: 8.5,
        cost: 2.5,
        isFeatured: true,
        allergens: ["gluten"],
        tags: ["vegetarian", "appetizer"]
      }
    }),
    prisma.menuItem.upsert({
      where: { restaurantId_slug: { restaurantId: restaurant.id, slug: "calamari" } },
      update: {},
      create: {
        restaurantId: restaurant.id,
        branchId: mainBranch.id,
        categoryId: startersCategory.id,
        name: "Calamari Fritti",
        slug: "calamari",
        description: "Crispy fried squid with lemon",
        price: 10.5,
        cost: 4.0,
        allergens: ["gluten", "seafood"],
        tags: ["seafood", "appetizer"]
      }
    }),
    // Mains
    prisma.menuItem.upsert({
      where: { restaurantId_slug: { restaurantId: restaurant.id, slug: "spaghetti-carbonara" } },
      update: {},
      create: {
        restaurantId: restaurant.id,
        branchId: mainBranch.id,
        categoryId: mainsCategory.id,
        name: "Spaghetti Carbonara",
        slug: "spaghetti-carbonara",
        description: "Classic Italian pasta with eggs, cheese, and pancetta",
        price: 14.5,
        cost: 5.0,
        isFeatured: true,
        allergens: ["gluten", "eggs", "dairy"],
        tags: ["pasta", "italian"]
      }
    }),
    prisma.menuItem.upsert({
      where: { restaurantId_slug: { restaurantId: restaurant.id, slug: "risotto-mushroom" } },
      update: {},
      create: {
        restaurantId: restaurant.id,
        branchId: mainBranch.id,
        categoryId: mainsCategory.id,
        name: "Risotto ai Funghi",
        slug: "risotto-mushroom",
        description: "Creamy mushroom risotto with truffle oil",
        price: 16.0,
        cost: 6.0,
        allergens: ["dairy"],
        tags: ["vegetarian", "risotto"]
      }
    }),
    // Pizza
    prisma.menuItem.upsert({
      where: { restaurantId_slug: { restaurantId: restaurant.id, slug: "margherita-pizza" } },
      update: {},
      create: {
        restaurantId: restaurant.id,
        branchId: mainBranch.id,
        categoryId: pizzaCategory.id,
        name: "Margherita Pizza",
        slug: "margherita-pizza",
        description: "Classic tomato, basil and mozzarella",
        price: 12.5,
        cost: 4.0,
        isFeatured: true,
        allergens: ["gluten", "dairy"],
        tags: ["pizza", "vegetarian"]
      }
    }),
    prisma.menuItem.upsert({
      where: { restaurantId_slug: { restaurantId: restaurant.id, slug: "quattro-formaggi" } },
      update: {},
      create: {
        restaurantId: restaurant.id,
        branchId: mainBranch.id,
        categoryId: pizzaCategory.id,
        name: "Quattro Formaggi",
        slug: "quattro-formaggi",
        description: "Four cheese pizza with gorgonzola, mozzarella, fontina, and parmesan",
        price: 15.0,
        cost: 5.5,
        allergens: ["gluten", "dairy"],
        tags: ["pizza", "vegetarian"]
      }
    }),
    // Desserts
    prisma.menuItem.upsert({
      where: { restaurantId_slug: { restaurantId: restaurant.id, slug: "tiramisu" } },
      update: {},
      create: {
        restaurantId: restaurant.id,
        branchId: mainBranch.id,
        categoryId: dessertsCategory.id,
        name: "Tiramisu",
        slug: "tiramisu",
        description: "Classic Italian layered dessert with mascarpone and coffee",
        price: 7.5,
        cost: 2.0,
        allergens: ["eggs", "dairy", "gluten"],
        tags: ["dessert", "italian"]
      }
    }),
    prisma.menuItem.upsert({
      where: { restaurantId_slug: { restaurantId: restaurant.id, slug: "panna-cotta" } },
      update: {},
      create: {
        restaurantId: restaurant.id,
        branchId: mainBranch.id,
        categoryId: dessertsCategory.id,
        name: "Panna Cotta",
        slug: "panna-cotta",
        description: "Creamy panna cotta with berry coulis",
        price: 6.5,
        cost: 1.8,
        allergens: ["dairy"],
        tags: ["dessert", "italian"]
      }
    }),
    // Drinks
    prisma.menuItem.upsert({
      where: { restaurantId_slug: { restaurantId: restaurant.id, slug: "espresso" } },
      update: {},
      create: {
        restaurantId: restaurant.id,
        branchId: mainBranch.id,
        categoryId: drinksCategory.id,
        name: "Espresso",
        slug: "espresso",
        description: "Strong Italian coffee",
        price: 3.0,
        cost: 0.5,
        tags: ["coffee", "hot"]
      }
    }),
    prisma.menuItem.upsert({
      where: { restaurantId_slug: { restaurantId: restaurant.id, slug: "cappuccino" } },
      update: {},
      create: {
        restaurantId: restaurant.id,
        branchId: mainBranch.id,
        categoryId: drinksCategory.id,
        name: "Cappuccino",
        slug: "cappuccino",
        description: "Espresso with steamed milk and foam",
        price: 4.0,
        cost: 0.8,
        allergens: ["dairy"],
        tags: ["coffee", "hot"]
      }
    })
  ]);

  // Link menu items with modifiers
  const extraCheeseModifier = modifiers[0];
  const pizzaItem = menuItems[4];
  await prisma.menuItemModifier.upsert({
    where: { menuItemId_modifierId: { menuItemId: pizzaItem.id, modifierId: extraCheeseModifier.id } },
    update: {},
    create: {
      menuItemId: pizzaItem.id,
      modifierId: extraCheeseModifier.id
    }
  });

  // Create floor plans
  // First delete existing floor plans and tables for this restaurant
  await prisma.restaurantTable.deleteMany({
    where: { restaurantId: restaurant.id }
  });

  await prisma.floorPlan.deleteMany({
    where: { restaurantId: restaurant.id }
  });

  const mainFloor = await prisma.floorPlan.create({
    data: {
      restaurantId: restaurant.id,
      branchId: mainBranch.id,
      name: "Main Dining Area",
      description: "Ground floor - main dining room with bay windows",
      width: 1200,
      height: 800
    }
  });

  const barFloor = await prisma.floorPlan.create({
    data: {
      restaurantId: restaurant.id,
      branchId: mainBranch.id,
      name: "Bar Area",
      description: "Private bar and lounge",
      width: 600,
      height: 400
    }
  });

  // Create tables for Main Dining Area
  const tables = [
    { name: "Table A", tableNumber: "1", capacity: 2, x: 100, y: 100, status: "AVAILABLE" as const },
    { name: "Table B", tableNumber: "2", capacity: 2, x: 300, y: 100, status: "AVAILABLE" as const },
    { name: "Table C", tableNumber: "3", capacity: 4, x: 500, y: 100, status: "OCCUPIED" as const },
    { name: "Table D", tableNumber: "4", capacity: 4, x: 700, y: 100, status: "RESERVED" as const },
    { name: "Table E", tableNumber: "5", capacity: 6, x: 100, y: 300, status: "AVAILABLE" as const },
    { name: "Table F", tableNumber: "6", capacity: 6, x: 300, y: 300, status: "AVAILABLE" as const },
    { name: "Table G", tableNumber: "7", capacity: 4, x: 500, y: 300, status: "OCCUPIED" as const },
    { name: "Table H", tableNumber: "8", capacity: 2, x: 700, y: 300, status: "CLEANING" as const },
    { name: "Table I", tableNumber: "9", capacity: 8, x: 200, y: 550, status: "AVAILABLE" as const },
    { name: "Table J", tableNumber: "10", capacity: 8, x: 600, y: 550, status: "AVAILABLE" as const }
  ];

  const createdTables: any[] = [];
  for (const tableData of tables) {
    const createdTable = await prisma.restaurantTable.create({
      data: {
        restaurantId: restaurant.id,
        branchId: mainBranch.id,
        floorPlanId: mainFloor.id,
        name: tableData.name,
        tableNumber: tableData.tableNumber,
        capacity: tableData.capacity,
        status: tableData.status,
        x: tableData.x,
        y: tableData.y,
        width: 80,
        height: 80,
        rotation: 0,
        shape: "RECTANGLE"
      }
    });
    createdTables.push(createdTable);
  }

  // Create tables for Bar Area
  const barTables = [
    { name: "Bar Seat 1", tableNumber: "B1", capacity: 1, x: 50, y: 50 },
    { name: "Bar Seat 2", tableNumber: "B2", capacity: 1, x: 150, y: 50 },
    { name: "Bar Seat 3", tableNumber: "B3", capacity: 1, x: 250, y: 50 },
    { name: "Lounge Corner", tableNumber: "L1", capacity: 4, x: 50, y: 200 },
    { name: "VIP Booth", tableNumber: "V1", capacity: 6, x: 350, y: 200 }
  ];

  for (const tableData of barTables) {
    await prisma.restaurantTable.create({
      data: {
        restaurantId: restaurant.id,
        branchId: mainBranch.id,
        floorPlanId: barFloor.id,
        name: tableData.name,
        tableNumber: tableData.tableNumber,
        capacity: tableData.capacity,
        status: "AVAILABLE",
        x: tableData.x,
        y: tableData.y,
        width: 80,
        height: 80,
        rotation: 0,
        shape: "RECTANGLE"
      }
    });
  }

  // Create reservations with various statuses
  const now = new Date();
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const reservations = [
    {
      customerName: "John Smith",
      customerEmail: "john@example.com",
      customerPhone: "+44 123 456 7890",
      partySize: 2,
      reservationDate: tomorrow,
      durationMinutes: 90,
      status: "CONFIRMED" as ReservationStatus,
      tableId: createdTables[0]?.id,
      notes: "Window table preferred"
    },
    {
      customerName: "Sarah Johnson",
      customerEmail: "sarah@example.com",
      customerPhone: "+44 987 654 3210",
      partySize: 4,
      reservationDate: nextWeek,
      durationMinutes: 120,
      status: "PENDING" as ReservationStatus,
      tableId: createdTables[2]?.id,
      notes: "Birthday celebration"
    },
    {
      customerName: "Mike Williams",
      customerEmail: "mike@example.com",
      customerPhone: "+44 555 123 4567",
      partySize: 6,
      reservationDate: new Date(nextWeek.getTime() + 2 * 24 * 60 * 60 * 1000),
      durationMinutes: 150,
      status: "CONFIRMED" as ReservationStatus,
      tableId: createdTables[4]?.id,
      notes: "Group dinner"
    },
    {
      customerName: "Emma Brown",
      customerEmail: "emma@example.com",
      customerPhone: "+44 777 999 1111",
      partySize: 2,
      reservationDate: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000),
      durationMinutes: 90,
      status: "COMPLETED" as ReservationStatus,
      tableId: createdTables[1]?.id,
      notes: "Previous reservation"
    },
    {
      customerName: "David Taylor",
      customerEmail: "david@example.com",
      customerPhone: "+44 444 888 2222",
      partySize: 3,
      reservationDate: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
      durationMinutes: 90,
      status: "NO_SHOW" as ReservationStatus,
      tableId: createdTables[5]?.id,
      notes: "Did not show"
    }
  ];

  await prisma.reservation.deleteMany({
    where: { restaurantId: restaurant.id }
  });

  for (const res of reservations) {
    await prisma.reservation.create({
      data: {
        restaurantId: restaurant.id,
        branchId: mainBranch.id,
        tableId: res.tableId,
        customerName: res.customerName,
        customerEmail: res.customerEmail,
        customerPhone: res.customerPhone,
        partySize: res.partySize,
        reservationDate: res.reservationDate,
        durationMinutes: res.durationMinutes,
        status: res.status,
        notes: res.notes
      }
    });
  }

  console.log("\n✅ DATABASE SEEDING COMPLETED\n");
  console.log("📊 SEEDED DATA SUMMARY:", {
    users: {
      superAdmin: superAdmin.email,
      owner: owner.email,
      manager: manager.email,
      chef: chef.email,
      fohStaff: fohStaff.email,
      driver: driver.email,
      customer: customer.email,
      additionalCustomers: customers.length,
      password
    },
    restaurants: {
      name: restaurant.name,
      id: restaurant.id,
      branches: 2,
      mainBranch: mainBranch.name,
      secondaryBranch: secondaryBranch.name
    },
    staff: {
      mainBranchStaff: 5,
      secondaryBranchStaff: 2
    },
    menu: {
      categories: 5,
      items: menuItems.length,
      modifiers: modifiers.length
    },
    floorPlans: {
      total: 2,
      floors: [
        { name: mainFloor.name, tables: tables.length },
        { name: barFloor.name, tables: barTables.length }
      ]
    },
    reservations: {
      total: reservations.length,
      statuses: "CONFIRMED, PENDING, COMPLETED, NO_SHOW"
    }
  });
  console.log("\n🔐 Demo Credentials:");
  console.log(`   Owner:    ${owner.email} / ${password}`);
  console.log(`   Manager:  ${manager.email} / ${password}`);
  console.log(`   Staff:    ${fohStaff.email} / ${password}`);
  console.log("\n✨ Ready for testing!\n");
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
