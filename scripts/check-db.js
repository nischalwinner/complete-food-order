const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  try {
    const res = await prisma.$queryRaw`SHOW TABLES`;
    console.log('DB response:', res);
  } catch (err) {
    console.error('DB error:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
