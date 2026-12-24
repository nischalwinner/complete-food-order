/**
 * Loads the Taco Paco menu into a restaurant, replacing whatever menu it has.
 * Old dishes are only marked as deleted, so past orders keep their details.
 *
 *   pnpm --filter @restaurant-platform/database menu:taco-paco <current-restaurant-slug>
 *
 * Safe to run again: it finds the restaurant by the slug you give, or by "taco-paco".
 * Running it again resets dishes, prices and online settings to what is listed here.
 */
import { PrismaClient } from "@prisma/client";

const SLUG = "taco-paco";

type Dish = { name: string; price: number; description?: string; extras?: string[]; inStoreOnly?: boolean };
type Section = { name: string; description?: string; alcohol?: boolean; extras?: string[]; dishes: Dish[] };

const EXTRAS: Record<string, { name: string; price: number }> = {
  beef: { name: "Add beef", price: 9 },
  chicken: { name: "Add chicken", price: 8 },
  guacamole: { name: "Add guacamole", price: 3 },
  creamQuesadilla: { name: "Add sour cream (quesadillas)", price: 2 },
  creamFajita: { name: "Add sour cream (fajitas)", price: 3 },
  fiestaFish: { name: "Fish tacos", price: 0 },
  fiestaBeef: { name: "Beef tacos", price: 0 }
};

const FIESTA = "Nachos, chef's special mini taco, ceviche of the day, fish or beef tacos, pulled pork quesadillas, chicken fajitas, and churros with chocolate sauce";
const FIESTA_TACOS = ["fiestaFish", "fiestaBeef"];
const FAJITA = "Sautéed with onions, capsicum, butter and cilantro, served with flour tortillas";

/** A wine sold by the glass, the bottle or both. */
function wine(name: string, glass: number | null, bottle: number, description?: string): Dish[] {
  const details = description ? { description } : {};
  return [
    ...(glass === null ? [] : [{ name: `${name} (glass)`, price: glass, ...details }]),
    { name: `${name} (bottle)`, price: bottle, ...details }
  ];
}

const FIVE_GEESE = "Savoury bouquet, perfumed with red cherry, light bodied";

const MENU: Section[] = [
  { name: "Salads", dishes: [
    { name: "Mexican Style Corn Salad", price: 16, description: "Roasted corn with chili lime, mayonnaise and cilantro dressing" },
    { name: "Taco Paco Salad", price: 19, description: "Lettuce, chili con carne beef, guacamole, pico de gallo, beans, pickled cabbage and lime vinaigrette" }
  ] },
  { name: "Ceviche", dishes: [
    { name: "Ceviche of the Day", price: 24, description: "Fresh fish marinated with aji amarillo, lime juice, avocado, onion and cilantro, served with corn chips" }
  ] },
  { name: "Corn", dishes: [
    { name: "Corn Ribs", price: 13, description: "Fire-roasted corn ribs seasoned with salt, pepper, butter, garlic and cilantro" }
  ] },
  { name: "Tostadas", dishes: [
    { name: "Shrimp Tostadas", price: 23, description: "Cajun spiced shrimp, avocado and salsa on fried corn tortillas" }
  ] },
  { name: "Nachos", dishes: [
    { name: "Nachos", price: 16, description: "Corn chips, melted cheese sauce, beans, jalapeños, pico de gallo, guacamole and sour cream", extras: ["beef", "chicken"] },
    { name: "Guacamole & Chips", price: 13 },
    { name: "Chips & Salsa", price: 12 }
  ] },
  { name: "Chicken Wings", description: "Served with veggie sticks", dishes: [
    { name: "Buffalo Chicken Wings", price: 21, description: "Marinated and fried wings tossed with buffalo sauce" },
    { name: "BBQ Chicken Wings", price: 21, description: "Marinated and fried chicken wings tossed with BBQ sauce" }
  ] },
  { name: "Tacos", dishes: [
    { name: "Pulled Pork Taco (2 tacos) GF", price: 21, description: "BBQ pulled pork, lettuce, pickled onions and pineapple salsa on soft corn tortillas" },
    { name: "Beef Taco (2 tacos) GF", price: 19, description: "Chili con carne, Oaxaca cheese, avocado and pickled jalapeños" },
    { name: "Salmon Taco (1 taco)", price: 21, description: "Pan-seared salmon, lettuce, avocado and tartar sauce on a soft tortilla" },
    { name: "Shrimp Taco (2 tacos)", price: 19, description: "Panko shrimp, shredded lettuce, pineapple salsa and chipotle aioli on soft tortillas" },
    { name: "Fish Taco (2 tacos)", price: 21, description: "Panko breaded fried whitefish, lettuce, avocado, pickled onion and tartar sauce on flour tortillas" },
    { name: "Korean Chicken Taco (2 tacos)", price: 21, description: "Panko breaded fried chicken, lettuce, kimchi and gochujang aioli" },
    { name: "Lamb Gyros Taco (2 tacos)", price: 23, description: "Greek style lamb with lettuce, onion and mint yogurt tzatziki on flour tortillas" }
  ] },
  { name: "Quesadillas", extras: ["guacamole", "creamQuesadilla"], dishes: [
    { name: "Cheese Quesadillas", price: 14 },
    { name: "Shrimp Quesadilla", price: 29, description: "Tortilla filled with shrimp, peppers, onion, corn, beans and mixed cheese, cooked on the griddle" },
    { name: "Chicken Quesadilla", price: 24, description: "Tortilla filled with chicken, peppers, onion, corn, beans and mixed cheese, cooked on the griddle" },
    { name: "Veg Quesadilla", price: 21, description: "Tortilla filled with peppers, onion, corn, beans and mixed cheese, cooked on the griddle" },
    { name: "Pulled Pork Quesadilla", price: 26, description: "BBQ pulled pork, onion, peppers, corn, beans and cheese filled into tortillas, cooked on the griddle" }
  ] },
  { name: "Fajitas", description: FAJITA, extras: ["guacamole", "creamFajita"], dishes: [
    { name: "Chicken Fajitas", price: 31, description: FAJITA },
    { name: "Shrimp Fajitas", price: 34, description: FAJITA },
    { name: "Beef Steak Fajitas", price: 36, description: FAJITA },
    { name: "King Oyster Mushroom Fajitas", price: 29, description: FAJITA }
  ] },
  { name: "Sides", dishes: [
    { name: "Tortillas", price: 5 },
    { name: "Guacamole", price: 3 },
    { name: "Sour Cream", price: 3 },
    { name: "Salsa", price: 2 }
  ] },
  { name: "Desserts", dishes: [
    { name: "Classic Churros", price: 13, description: "Cinnamon and sugar dusted churros with chocolate sauce" },
    { name: "Vanilla Ice Cream (scoop)", price: 4 },
    { name: "Chocolate Ice Cream (scoop)", price: 4 }
  ] },
  { name: "Family Fiesta", description: "2 people $59 each, 4 people $55 each, 6 or more $49 each", dishes: [
    { name: "Family Fiesta for 2", price: 118, description: FIESTA, extras: FIESTA_TACOS },
    { name: "Family Fiesta for 4", price: 220, description: FIESTA, extras: FIESTA_TACOS },
    { name: "Family Fiesta for 6", price: 294, description: FIESTA, extras: FIESTA_TACOS },
    { name: "Family Fiesta extra person (groups over 6)", price: 49, description: "Add to Family Fiesta for 6, once for each extra person", inStoreOnly: true }
  ] },
  { name: "Combos", dishes: [
    { name: "Sapporo Beer and Chicken Taco (1 pc)", price: 17, inStoreOnly: true },
    { name: "Corona Beer and Fish Taco (1 pc)", price: 19, inStoreOnly: true },
    { name: "Spicy Margarita and Shrimp Taco (1 pc)", price: 29, inStoreOnly: true },
    { name: "Any 2 Tacos with Jarritos", price: 24, description: "Tell us which tacos and which Jarritos flavour in the note" }
  ] },
  { name: "White & Rosé Wine", alcohol: true, dishes: [
    ...wine("Vidal Sauvignon Blanc, Marlborough NZ", 13, 49, "Crunchy melon and citrus characters enhance the deep refreshment and crisp acidity that is classically Marlborough"),
    ...wine("Rileys of Eden Valley Riesling, SA", 15, 55, "Flavours of citrus blossom, passion fruit and other tropical fruits, with the dry summer giving it a steely structure with high natural acid"),
    ...wine("Terres de Saint Louis Rosé, Provence France", null, 58, "An expressive, harmonious rosé wine"),
    ...wine("Moscato Cargo Road", 12, 45)
  ] },
  { name: "Red Wine", alcohol: true, dishes: [
    ...wine("Anvers Brabo Shiraz, South Australia", 12, 45, "Youthful nose with aromas of freshly crushed blackberries, dark ripe cherries and plum juice, followed by some subtle liquorice. Medium weight with simple juicy flavours of inky freshly crushed blackberries, dark raspberries and toasty oak"),
    ...wine("Five Geese Shiraz, McLaren Vale", 16, 65, FIVE_GEESE),
    ...wine("Five Geese \"La Volpe\" Nero d'Avola, McLaren Vale SA", null, 60, FIVE_GEESE),
    ...wine("Atze's Corner A Label Cabernet Sauvignon, Barossa Valley SA", null, 65, "Approachable on opening, with compelling aromas of juniper, black pepper and mint along with flavours of dark chocolate, plum and blackcurrant"),
    ...wine("Steels Gate Home Block Pinot Noir, Yarra Valley VIC", null, 85)
  ] },
  { name: "Cocktails", alcohol: true, dishes: [
    { name: "Caprioska", price: 23, description: "Vodka, lime wedge, yuzu syrup and ice" },
    { name: "Classic Margarita", price: 25, description: "Tequila, Cointreau and lime syrup" },
    { name: "Spicy Margarita", price: 25, description: "Tequila, Cointreau, lime syrup and jalapeños" },
    { name: "Old Fashioned", price: 22, description: "Maker's Mark, syrup, bitters and orange skin" },
    { name: "Classic Bellini", price: 23, description: "Peach purée and sparkling wine" },
    { name: "Jade Margarita", price: 24, description: "Midori, Cointreau and lime juice" }
  ] },
  { name: "Mocktails", dishes: [{ name: "Orange Mojito", price: 14, description: "Orange juice, Sprite, mint leaves, lime wedge and syrup" }] },
  { name: "Tequila", alcohol: true, dishes: [{ name: "Silver Patrón", price: 17 }, { name: "Epsilon Blanco", price: 17 }] },
  { name: "Spirits", alcohol: true, dishes: [
    { name: "Johnnie Walker Black Label", price: 17 },
    { name: "The Tottori (Japanese whisky)", price: 17 },
    { name: "Maker's Mark", price: 14 },
    { name: "Absolut Vodka", price: 13 },
    { name: "Bacardi Rum", price: 12 },
    { name: "Bombay Gin", price: 14 }
  ] },
  { name: "Beer", alcohol: true, dishes: [
    { name: "Asahi", price: 11 },
    { name: "Sapporo", price: 11 },
    { name: "Corona", price: 12 },
    { name: "Modelo", price: 13 }
  ] },
  { name: "Soft Drinks", dishes: [
    { name: "Orange Juice", price: 9 },
    { name: "Cranberry Juice", price: 9 },
    { name: "Coke", price: 7 },
    { name: "Coke Zero", price: 7 },
    { name: "Fanta", price: 7 },
    { name: "Sprite", price: 7 },
    { name: "Sparkling Water 750ml", price: 10 },
    { name: "Still Water 750ml", price: 10 }
  ] },
  { name: "Jarritos", description: "Mexican soft drinks", dishes: [
    { name: "Jarritos Cola", price: 9 },
    { name: "Jarritos Lime", price: 9 },
    { name: "Jarritos Mango", price: 9 },
    { name: "Jarritos Pineapple", price: 9 }
  ] }
];

function slugOf(name: string): string {
  return name.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const from = process.argv[2];
  const restaurant = await prisma.restaurant.findFirst({ where: { slug: { in: [SLUG, ...(from ? [from] : [])] }, deletedAt: null } });
  if (!restaurant) throw new Error(`No restaurant has the slug "${from ?? SLUG}". Give the slug of the restaurant to update.`);
  const { id: restaurantId } = restaurant;
  const firstRun = restaurant.slug !== SLUG;

  await prisma.$transaction(async (tx) => {
    if (firstRun) {
      // Settings are only filled in once, so later runs keep what the owner has changed.
      await tx.restaurant.update({
        where: { id: restaurantId },
        data: {
          name: "Taco Paco",
          slug: SLUG,
          currency: "AUD",
          timezone: "Australia/Sydney",
          phone: "02 8021 1010",
          onlineOrderingEnabled: true,
          onlineBookingEnabled: true,
          // Groups of more than 6 leave a card: $15 each for a no-show or under 8 hours' notice.
          cardGuaranteeOver: 6,
          noShowFee: 1500,
          cancelNoticeHours: 8,
          // From the menu cover: 10% on Sundays and public holidays. Dates are for New South Wales.
          surchargeRate: 1000,
          surchargeSundays: true,
          surchargeDates: ["2026-12-25", "2026-12-26", "2026-12-28", "2027-01-01", "2027-01-26", "2027-03-26", "2027-03-27", "2027-03-29"]
        }
      });
    }

    const now = new Date();
    const old = { where: { restaurantId, deletedAt: null }, data: { deletedAt: now } };
    await tx.menuItem.updateMany(old);
    await tx.menuCategory.updateMany(old);
    await tx.menuModifier.updateMany(old);

    const extraIds = new Map<string, string>();
    for (const [sortOrder, [key, extra]] of Object.entries(EXTRAS).entries()) {
      const slug = slugOf(extra.name);
      const data = { ...extra, sortOrder, branchId: null, isActive: true, deletedAt: null };
      const saved = await tx.menuModifier.upsert({
        where: { restaurantId_slug: { restaurantId, slug } },
        update: data,
        create: { ...data, restaurantId, slug }
      });
      extraIds.set(key, saved.id);
    }

    for (const [sortOrder, section] of MENU.entries()) {
      const slug = slugOf(section.name);
      const data = { name: section.name, description: section.description ?? null, sortOrder, branchId: null, isActive: true, deletedAt: null };
      const category = await tx.menuCategory.upsert({
        where: { restaurantId_slug: { restaurantId, slug } },
        update: data,
        create: { ...data, restaurantId, slug }
      });
      for (const [position, dish] of section.dishes.entries()) {
        const dishSlug = slugOf(dish.name);
        const details = {
          name: dish.name,
          description: dish.description ?? null,
          price: dish.price,
          categoryId: category.id,
          sortOrder: position,
          branchId: null,
          isActive: true,
          availableOnline: !section.alcohol && !dish.inStoreOnly,
          deletedAt: null
        };
        const item = await tx.menuItem.upsert({
          where: { restaurantId_slug: { restaurantId, slug: dishSlug } },
          update: details,
          create: { ...details, restaurantId, slug: dishSlug }
        });
        const modifierIds = (dish.extras ?? section.extras ?? []).map((key) => {
          const id = extraIds.get(key);
          if (!id) throw new Error(`Unknown extra "${key}" on ${dish.name}`);
          return id;
        });
        await tx.menuItemModifier.deleteMany({ where: { menuItemId: item.id } });
        await tx.menuItemModifier.createMany({ data: modifierIds.map((modifierId) => ({ menuItemId: item.id, modifierId })) });
      }
    }
  }, { timeout: 60_000 });

  const dishes = MENU.reduce((sum, section) => sum + section.dishes.length, 0);
  console.log(`Taco Paco: ${MENU.length} categories, ${dishes} items, ${Object.keys(EXTRAS).length} extras.`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
