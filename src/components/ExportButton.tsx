"use client";

import { useState } from "react";

interface ExportButtonProps {
  userId: string;
  month: number;
  year: number;
  employeeName?: string;
}

export default function ExportButton({ userId, month, year, employeeName }: ExportButtonProps) {
  const [loading, setLoading] = useState(false);

  async function handleExport() {
    setLoading(true);
    try {
      const url = `/api/export/pdf?userId=${userId}&month=${month}&year=${year}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Export fehlgeschlagen");
      const blob = await res.blob();
      const href = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = href;
      const name = (employeeName || "export").replace(/\s+/g, "-");
      a.download = `zeitnachweis-${name}-${year}-${String(month).padStart(2, "0")}.pdf`;
      a.click();
      URL.revokeObjectURL(href);
    } catch {
      alert("PDF konnte nicht erstellt werden.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={handleExport}
      disabled={loading}
      className="flex items-center gap-2 bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50
                 text-white font-medium px-4 py-2 rounded-lg text-sm transition"
    >
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
      {loading ? "Erstelle PDF..." : "PDF Export"}
    </button>
  );
}
