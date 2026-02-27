export function calcNetMinutes(startTime: string | null | undefined, endTime: string | null | undefined, breakMinutes: number): number {
  // Urlaub / Krank-Einträge haben keine Zeiten → 0 Minuten zählen
  if (!startTime || !endTime) return 0;
  const [sh, sm] = startTime.split(":").map(Number);
  const [eh, em] = endTime.split(":").map(Number);
  // Schutz gegen ungültige Zeitwerte (NaN)
  if (isNaN(sh) || isNaN(sm) || isNaN(eh) || isNaN(em)) return 0;
  return (eh * 60 + em) - (sh * 60 + sm) - (breakMinutes || 0);
}

export function formatMinutes(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${h}h ${m.toString().padStart(2, "0")}m`;
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function getMonthName(month: number, year: number): string {
  return new Date(year, month - 1).toLocaleString("de-DE", {
    month: "long",
    year: "numeric",
  });
}
