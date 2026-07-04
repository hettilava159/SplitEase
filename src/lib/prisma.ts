import { PrismaClient } from "@prisma/client";

// Next.js reloads modules in dev, which would normally create a new
// PrismaClient (and a new DB connection) on every file save.
// Stashing the client on `globalThis` avoids that.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
