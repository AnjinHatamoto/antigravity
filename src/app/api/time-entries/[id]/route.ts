import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { logActivity } from "@/lib/activity";
import { NextResponse } from "next/server";

export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const entry = await prisma.timeEntry.findUnique({
    where: { id: params.id },
  });

  if (!entry) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (entry.userId !== session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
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

  // Duplikat-Check: prüfen ob ein anderer Eintrag am selben Tag existiert
  const dayStart = new Date(date);
  const dayEnd = new Date(date);
  dayEnd.setUTCDate(dayEnd.getUTCDate() + 1);

  const existing = await prisma.timeEntry.findFirst({
    where: {
      userId: session.user.id,
      date: { gte: dayStart, lt: dayEnd },
      NOT: { id: params.id },
    },
  });

  if (existing) {
    return NextResponse.json(
      { error: "Für diesen Tag existiert bereits ein Eintrag." },
      { status: 409 }
    );
  }

  // Änderungen ermitteln für den Log
  const changes: string[] = [];
  const prevDate = entry.date.toISOString().slice(0, 10);
  const newDate = new Date(date).toISOString().slice(0, 10);
  if (prevDate !== newDate) changes.push("Datum");
  if (entry.type !== type) changes.push("Typ");
  if (entry.startTime !== (isWork ? startTime : "")) changes.push("Startzeit");
  if (entry.endTime !== (isWork ? endTime : "")) changes.push("Endzeit");
  if (entry.breakMinutes !== (isWork ? parsedBreak : 0)) changes.push("Pause");
  if ((entry.notes || "") !== (notes || "")) changes.push("Notizen");

  const updated = await prisma.timeEntry.update({
    where: { id: params.id },
    data: {
      date: new Date(date),
      type,
      startTime: isWork ? startTime : "",
      endTime: isWork ? endTime : "",
      breakMinutes: isWork ? parsedBreak : 0,
      notes: notes || null,
    },
  });

  await logActivity(session.user.id, "ENTRY_UPDATED", {
    date,
    type,
    startTime: isWork ? startTime : null,
    endTime: isWork ? endTime : null,
    changes,
  });

  return NextResponse.json(updated);
}
