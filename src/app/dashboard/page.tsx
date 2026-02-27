import { auth } from "@/auth";
import { redirect } from "next/navigation";
import DashboardClient from "./DashboardClient";

// Kein Caching: immer aktuelle Session laden
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await auth();
  if (!session) redirect("/");

  return (
    <DashboardClient
      userId={session.user.id}
      userName={session.user.name ?? ""}
      role={session.user.role}
    />
  );
}
