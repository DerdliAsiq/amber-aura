import { PrismaClient } from "@prisma/client";

let prisma: PrismaClient | null = null;
let dbAvailable = false;

if (process.env.DATABASE_URL) {
  try {
    prisma = new PrismaClient();
    dbAvailable = true;
  } catch {
    prisma = null;
    dbAvailable = false;
  }
}

export { prisma, dbAvailable };

export async function checkDb(): Promise<boolean> {
  if (!prisma) return false;
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbAvailable = true;
    return true;
  } catch {
    dbAvailable = false;
    return false;
  }
}
