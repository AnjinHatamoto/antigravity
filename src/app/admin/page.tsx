import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import AdminClient from "./AdminClient";

// Kein Caching: Seite immer frisch vom Server laden
// → verhindert dass Next.js eine veraltete gecachte Version ausliefert
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") redirect("/");

  // SSR: Mitarbeiter vorladen für sofortiges Rendering (Kaltstart-Fallback = [])
  // Die Client-Komponente lädt IMMER per API nach – sie ist nicht auf diesen Wert angewiesen
  let employees: any[] = [];
  try {
    employees = await prisma.user.findMany({
      where: { role: "EMPLOYEE" },
      select: { id: true, name: true, email: true, role: true, createdAt: true },
      orderBy: { name: "asc" },
    });
  } catch {
    // Kaltstart / Timeout: Client-Komponente holt Daten selbst per API nach
    employees = [];
  }

  return (
    <AdminClient
      userName={session.user.name ?? "Admin"}
      initialEmployees={employees}
    />
  );
}
