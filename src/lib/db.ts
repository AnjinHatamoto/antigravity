import { PrismaClient } from "@prisma/client";

// Singleton-Pattern: gleiche Instanz wiederverwenden (auch in Production/Serverless)
// Verhindert zu viele simultane Verbindungen bei Hot-Reloads oder Lambda-Reuse
const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

globalForPrisma.prisma = prisma;
