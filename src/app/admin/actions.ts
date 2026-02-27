"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/db";

/**
 * Server Action: Lädt alle Mitarbeiter (EMPLOYEE).
 * Läuft immer server-seitig – auth() liest die Session-Cookie zuverlässig,
 * auch wenn der Client-Side-Fetch im Route Handler auf Vercel scheitert.
 */
export async function getEmployees() {
  const session = await auth();
  if (!session || session.user?.role !== "ADMIN") {
    throw new Error("Unauthorized");
  }

  return prisma.user.findMany({
    where: { role: "EMPLOYEE" },
    select: { id: true, name: true, email: true, role: true, createdAt: true },
    orderBy: { name: "asc" },
  });
}
