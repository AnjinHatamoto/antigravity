import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as fs from "fs";
import * as path from "path";
import { calcNetMinutes } from "./utils";

interface TimeEntry {
  date: string | Date;
  type?: string;
  startTime: string;
  endTime: string;
  breakMinutes: number;
  notes?: string | null;
  createdAt?: string | Date;
}

/** Liest das Logo aus /public/logo.png als base64-String (nur server-side) */
function getLogoBase64(): string | null {
  try {
    const logoPath = path.join(process.cwd(), "public", "logo.png");
    return fs.readFileSync(logoPath).toString("base64");
  } catch {
    return null;
  }
}

/** Minuten → "HH:MM" (z.B. 90 → "01:30") */
function minsToHHMM(mins: number): string {
  if (mins <= 0) return "00:00";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`;
}

/** "DD.MM.YYYY" aus Date-Objekt */
function formatDE(d: Date): string {
  return d.toLocaleDateString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

const DOW_DE = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];

export function generateMonthlyPDF(
  employeeName: string,
  month: number,
  year: number,
  entries: TimeEntry[]
): Uint8Array {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  // ── Wochentag-Check ──────────────────────────────────────────────────
  const daysInMonth = new Date(year, month, 0).getDate();

  // Eintrags-Lookup: key = "YYYY-MM-DD"
  const entryMap = new Map<string, TimeEntry>();
  for (const e of entries) {
    const d = new Date(e.date);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    entryMap.set(key, e);
  }

  // ── Logo ─────────────────────────────────────────────────────────────
  const logoB64 = getLogoBase64();

  // ── Kopfbereich ──────────────────────────────────────────────────────
  const marginL = 14;
  const marginR = 14;
  const pageW = 210;

  // Logo oben rechts (ca. 28x18mm)
  if (logoB64) {
    doc.addImage(logoB64, "PNG", pageW - marginR - 30, 8, 30, 20);
  }

  // Titel oben links
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(15, 15, 15);
  doc.text("Promotion-Zone", marginL, 17);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(100, 100, 100);
  doc.text("Nachweis der täglichen Arbeitszeit", marginL, 24);

  // Info-Block (Name | Monat)
  const monthName = new Date(year, month - 1).toLocaleString("de-DE", {
    month: "long",
    year: "numeric",
  });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(20, 20, 20);
  doc.text(`Name: ${employeeName}`, marginL, 34);
  doc.text(`Monat: ${monthName}`, pageW / 2, 34);

  // Trennlinie
  doc.setDrawColor(180, 180, 180);
  doc.line(marginL, 38, pageW - marginR, 38);

  // ── Haupttabelle ─────────────────────────────────────────────────────
  const tableRows: { cells: string[]; fillColor?: [number, number, number] }[] = [];

  let totalNetMins = 0;
  let workDays = 0;
  let vacationDays = 0;
  let sickDays = 0;

  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month - 1, day);
    const dow = date.getDay(); // 0=So, 6=Sa
    const isWeekend = dow === 0 || dow === 6;
    const dayLabel = `${String(day).padStart(2, "0")} ${DOW_DE[dow]}`;
    const dateKey = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const entry = entryMap.get(dateKey);

    let beginn = "";
    let pause = "";
    let ende = "";
    let netto = "";
    let code = "";
    let erfasstAm = "";
    let bemerkungen = "";
    let fillColor: [number, number, number] | undefined;

    if (isWeekend) {
      fillColor = [235, 235, 235];
    }

    if (entry) {
      const type = entry.type ?? "WORK";

      if (entry.createdAt) {
        erfasstAm = formatDE(new Date(entry.createdAt));
      }
      bemerkungen = entry.notes ?? "";

      if (type === "WORK") {
        beginn = entry.startTime || "";
        pause = entry.breakMinutes > 0 ? minsToHHMM(entry.breakMinutes) : "";
        ende = entry.endTime || "";
        const netMins = calcNetMinutes(entry.startTime, entry.endTime, entry.breakMinutes);
        netto = netMins > 0 ? minsToHHMM(netMins) : "";
        totalNetMins += netMins > 0 ? netMins : 0;
        workDays++;
        if (!isWeekend) fillColor = [255, 255, 255];
      } else if (type === "VACATION") {
        code = "U";
        vacationDays++;
        if (!isWeekend) fillColor = [255, 253, 230];
      } else if (type === "SICK") {
        code = "K";
        sickDays++;
        if (!isWeekend) fillColor = [255, 242, 242];
      }
    }

    tableRows.push({
      cells: [dayLabel, beginn, pause, ende, netto, code, erfasstAm, bemerkungen],
      fillColor,
    });
  }

  // autoTable body
  const body = tableRows.map((row) => row.cells);
  const bodyStyles = tableRows.map((row) => ({
    fillColor: row.fillColor ?? [255, 255, 255],
  }));

  autoTable(doc, {
    startY: 43,
    head: [["Tag", "Beginn", "Pause", "Ende", "Netto", "*", "Erfasst am", "Bemerkungen"]],
    body,
    styles: {
      fontSize: 8,
      cellPadding: 1.8,
      font: "helvetica",
      textColor: [20, 20, 20],
      lineColor: [200, 200, 200],
      lineWidth: 0.1,
    },
    headStyles: {
      fillColor: [30, 30, 30],
      textColor: 255,
      fontStyle: "bold",
      fontSize: 8,
    },
    alternateRowStyles: { fillColor: undefined }, // manuelle Farben unten
    columnStyles: {
      0: { cellWidth: 20, fontStyle: "bold" },
      1: { cellWidth: 20, halign: "center" },
      2: { cellWidth: 20, halign: "center" },
      3: { cellWidth: 20, halign: "center" },
      4: { cellWidth: 20, halign: "center", textColor: [0, 100, 0], fontStyle: "bold" },
      5: { cellWidth: 12, halign: "center", fontStyle: "bold", textColor: [150, 0, 0] },
      6: { cellWidth: 26, halign: "center", textColor: [100, 100, 100] },
      7: { cellWidth: "auto" },
    },
    margin: { left: marginL, right: marginR },
    // Manuelle Zeilenfarben
    didParseCell: (data) => {
      if (data.section === "body") {
        const rowStyle = bodyStyles[data.row.index];
        if (rowStyle?.fillColor) {
          data.cell.styles.fillColor = rowStyle.fillColor;
        }
      }
    },
  });

  let finalY = (doc as any).lastAutoTable.finalY + 6;

  // ── Summenzeile ──────────────────────────────────────────────────────
  doc.setDrawColor(150, 150, 150);
  doc.line(marginL, finalY, pageW - marginR, finalY);
  finalY += 6;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(20, 20, 20);
  doc.text(`Gesamtstunden: ${minsToHHMM(totalNetMins)}`, marginL, finalY);
  doc.text(`Arbeitstage: ${workDays}`, 80, finalY);
  if (vacationDays > 0) doc.text(`Urlaubstage: ${vacationDays}`, 125, finalY);
  if (sickDays > 0) doc.text(`Kranktage: ${sickDays}`, 165, finalY);

  finalY += 7;

  // ── Schlüssel-Legende ────────────────────────────────────────────────
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(80, 80, 80);
  doc.setDrawColor(180, 180, 180);
  doc.setFillColor(248, 248, 248);
  doc.roundedRect(marginL, finalY, pageW - marginL - marginR, 8, 1, 1, "FD");
  doc.text(
    "* Schlüssel:  K = Krank  |  U = Urlaub  |  UU = Unbez. Urlaub  |  F = Feiertag  |  SA = Std.weise abwesend  |  SU = Std.weise Urlaub",
    marginL + 3,
    finalY + 5
  );

  finalY += 14;

  // ── Unterschriftszeilen ──────────────────────────────────────────────
  doc.setDrawColor(100, 100, 100);
  doc.line(marginL, finalY, marginL + 70, finalY);
  doc.line(pageW - marginR - 70, finalY, pageW - marginR, finalY);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(100, 100, 100);
  doc.text("Datum, Unterschrift Mitarbeiter/in", marginL, finalY + 5);
  doc.text("Datum, Unterschrift Vorgesetzte/r", pageW - marginR - 70, finalY + 5);

  // ── Fußzeile ─────────────────────────────────────────────────────────
  const pageH = doc.internal.pageSize.height;
  doc.setFontSize(7);
  doc.setTextColor(160, 160, 160);
  doc.text(
    `Erstellt am ${new Date().toLocaleDateString("de-DE")} | Promotion-Zone Zeiterfassung`,
    marginL,
    pageH - 8
  );

  const arrayBuffer = doc.output("arraybuffer");
  return new Uint8Array(arrayBuffer);
}
