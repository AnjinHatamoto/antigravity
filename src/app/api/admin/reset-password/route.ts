import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { logActivity } from "@/lib/activity";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";

export async function POST(req: Request) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { userId, newPassword } = await req.json();

  if (!userId || !newPassword) {
    return NextResponse.json({ error: "Alle Felder erforderlich" }, { status: 400 });
  }

  if (newPassword.length < 8) {
    return NextResponse.json({ error: "Passwort muss mindestens 8 Zeichen haben" }, { status: 400 });
  }
  if (newPassword.length > 200) {
    return NextResponse.json({ error: "Passwort ist zu lang" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    return NextResponse.json({ error: "Benutzer nicht gefunden" }, { status: 404 });
  }

  // Sicherheits-Check: Admin darf keine anderen Admin-Passwörter zurücksetzen
  if (user.role === "ADMIN") {
    return NextResponse.json(
      { error: "Admin-Passwörter können nicht über diese Funktion zurückgesetzt werden" },
      { status: 403 }
    );
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({ where: { id: userId }, data: { passwordHash } });

  await logActivity(userId, "PASSWORD_RESET", { resetBy: session.user.name || "Admin" });

  return NextResponse.json({ success: true });
}
