import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { logActivity } from "@/lib/activity";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const month = searchParams.get("month");
  const year = searchParams.get("year");

  const where: any = { userId: session.user.id };
  if (month && year) {
    const start = new Date(Number(year), Number(month) - 1, 1);
    const end = new Date(Number(year), Number(month), 0);
    where.date = { gte: start, lte: end };
  }

  const entries = await prisma.timeEntry.findMany({
    where,
    orderBy: { date: "desc" },
  });

  return NextResponse.json(entries);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { date, type = "WORK", startTime, endTime, breakMinutes, notes } = body;

  if (!date) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  // Datum-Validierung: muss gültiges ISO-Datum sein
  const parsedDate = new Date(date);
  if (isNaN(parsedDate.getTime())) {
    return NextResponse.json({ error: "Ungültiges Datum" }, { status: 400 });
  }

  // Eingabe-Validierung: Typ und Längen prüfen
  const validTypes = ["WORK", "VACATION", "SICK"];
  if (!validTypes.includes(type)) {
    return NextResponse.json({ error: "Ungültiger Eintragstyp" }, { status: 400 });
  }
  if (notes && typeof notes === "string" && notes.length > 500) {
    return NextResponse.json({ error: "Notiz ist zu lang (max. 500 Zeichen)" }, { status: 400 });
  }

  const isWork = type === "WORK";
  if (isWork && (!startTime || !endTime)) {
    return NextResponse.json({ error: "Missing start/end time" }, { status: 400 });
  }

  // Zeit-Format-Validierung: HH:MM
  const timeRegex = /^\d{2}:\d{2}$/;
  if (isWork) {
    if (!timeRegex.test(startTime) || !timeRegex.test(endTime)) {
      return NextResponse.json({ error: "Zeitformat muss HH:MM sein" }, { status: 400 });
    }
  }

  // breakMinutes-Validierung: 0–480 (max. 8 Stunden)
  const parsedBreak = Number(breakMinutes) || 0;
  if (parsedBreak < 0 || parsedBreak > 480 || !Number.isInteger(parsedBreak)) {
    return NextResponse.json({ error: "Pause muss zwischen 0 und 480 Minuten liegen" }, { status: 400 });
  }

  // Duplikat-Check: nur ein Eintrag pro Tag erlaubt
  const dayStart = new Date(date);
  const dayEnd = new Date(date);
  dayEnd.setUTCDate(dayEnd.getUTCDate() + 1);

  const existing = await prisma.timeEntry.findFirst({
    where: {
      userId: session.user.id,
      date: { gte: dayStart, lt: dayEnd },
    },
  });

  if (existing) {
    return NextResponse.json(
      { error: "Für diesen Tag existiert bereits ein Eintrag." },
      { status: 409 }
    );
  }

  const entry = await prisma.timeEntry.create({
    data: {
      userId: session.user.id,
      date: new Date(date),
      type,
      startTime: startTime || "",
      endTime: endTime || "",
      breakMinutes: parsedBreak,
      notes: notes || null,
    },
  });

  await logActivity(session.user.id, "ENTRY_CREATED", {
    date,
    type,
    startTime: startTime || null,
    endTime: endTime || null,
    breakMinutes: parsedBreak,
  });

  return NextResponse.json(entry, { status: 201 });
}
