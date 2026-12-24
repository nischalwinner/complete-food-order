/** Makes the first platform admin. Usage: ADMIN_PASSWORD=... pnpm admin:create you@company.com "Your Name" */
import { AccountStatus, PrismaClient, UserRole } from "@prisma/client";
import * as argon2 from "argon2";

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const email = process.argv[2]?.trim().toLowerCase();
  const [firstName, ...rest] = (process.argv[3] ?? "").trim().split(/\s+/);
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (!email?.includes("@") || !firstName) throw new Error('Give an email and a name: admin:create you@company.com "Your Name"');
  if (password.length < 12) throw new Error("Set ADMIN_PASSWORD to a password of at least 12 characters.");
  if (await prisma.user.findUnique({ where: { email } })) throw new Error(`${email} already has an account.`);
  await prisma.user.create({
    data: { email, firstName, lastName: rest.join(" "), passwordHash: await argon2.hash(password), globalRole: UserRole.SUPER_ADMIN, accountStatus: AccountStatus.ACTIVE }
  });
  console.log(`${email} can sign in as a platform admin.`);
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => void prisma.$disconnect());
