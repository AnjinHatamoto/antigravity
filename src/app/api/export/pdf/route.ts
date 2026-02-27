export const runtime = "nodejs";

import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { generateMonthlyPDF } from "@/lib/pdf";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId") ?? session.user.id;
  const month = Number(searchParams.get("month"));
  const year = Number(searchParams.get("year"));

  if (!month || !year) {
    return NextResponse.json({ error: "month and year required" }, { status: 400 });
  }

  if (userId !== session.user.id && session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { name: true },
  });

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0);

  const entries = await prisma.timeEntry.findMany({
    where: { userId, date: { gte: start, lte: end } },
    orderBy: { date: "asc" },
  });

  const pdfBuffer = generateMonthlyPDF(user.name, month, year, entries as any);

  const safeName = user.name.replace(/\s+/g, "-");
  const filename = `zeitnachweis-${safeName}-${year}-${String(month).padStart(2, "0")}.pdf`;

  return new Response(pdfBuffer.buffer as ArrayBuffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
