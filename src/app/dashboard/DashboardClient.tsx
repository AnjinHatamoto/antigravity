"use client";

import { useState, useEffect, useCallback } from "react";
import NavBar from "@/components/NavBar";
import TimeEntryTable from "@/components/TimeEntryTable";
import TimeEntryForm from "@/components/TimeEntryForm";
import MonthPicker from "@/components/MonthPicker";
import ExportButton from "@/components/ExportButton";
import { TimeEntry } from "@/types";

interface Props {
  userId: string;
  userName: string;
  role: "ADMIN" | "EMPLOYEE";
}

export default function DashboardClient({ userId, userName, role }: Props) {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [entries, setEntries] = useState<TimeEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  // Quick entry modal (Urlaub / Krank)
  const [quickType, setQuickType] = useState<"VACATION" | "SICK" | null>(null);
  const [quickDate, setQuickDate] = useState(now.toISOString().slice(0, 10));
  const [quickLoading, setQuickLoading] = useState(false);
  const [quickError, setQuickError] = useState("");

  // Edit modal
  const [editingEntry, setEditingEntry] = useState<TimeEntry | null>(null);
  const [editType, setEditType] = useState<"WORK" | "VACATION" | "SICK">("WORK");
  const [editDate, setEditDate] = useState("");
  const [editStart, setEditStart] = useState("08:00");
  const [editEnd, setEditEnd] = useState("17:00");
  const [editBreak, setEditBreak] = useState(30);
  const [editNotes, setEditNotes] = useState("");
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState("");

  const fetchEntries = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/time-entries?month=${month}&year=${year}`);
      const data = await res.json();
      setEntries(data);
    } catch {
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => { fetchEntries(); }, [fetchEntries]);

  // Populate edit form when an entry is selected
  useEffect(() => {
    if (!editingEntry) return;
    setEditType(editingEntry.type ?? "WORK");
    setEditDate(editingEntry.date.slice(0, 10));
    setEditStart(editingEntry.startTime || "08:00");
    setEditEnd(editingEntry.endTime || "17:00");
    setEditBreak(editingEntry.breakMinutes ?? 0);
    setEditNotes(editingEntry.notes ?? "");
    setEditError("");
  }, [editingEntry]);

  async function handleQuickSubmit(e: React.FormEvent) {
    e.preventDefault();
    setQuickError("");
    setQuickLoading(true);
    try {
      const res = await fetch("/api/time-entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: quickDate, type: quickType }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Eintrag konnte nicht gespeichert werden.");
      }
      setQuickType(null);
      fetchEntries();
    } catch (err: any) {
      setQuickError(err.message || "Eintrag konnte nicht gespeichert werden.");
    } finally {
      setQuickLoading(false);
    }
  }

  async function handleEditSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingEntry) return;
    setEditError("");

    if (editType === "WORK" && editEnd <= editStart) {
      setEditError("Endzeit muss nach der Startzeit liegen.");
      return;
    }

    setEditLoading(true);
    try {
      const res = await fetch(`/api/time-entries/${editingEntry.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: editDate,
          type: editType,
          startTime: editStart,
          endTime: editEnd,
          breakMinutes: editBreak,
          notes: editNotes,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Fehler beim Speichern");
      }
      setEditingEntry(null);
      fetchEntries();
    } catch (err: any) {
      setEditError(err.message || "Eintrag konnte nicht gespeichert werden.");
    } finally {
      setEditLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-neutral-950">
      <NavBar userName={userName} role={role} />

      <main className="max-w-5xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white">Meine Arbeitszeiten</h1>
          <p className="text-neutral-400 mt-1 text-sm">Erfasse und verwalte deine Arbeitszeiten</p>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <MonthPicker month={month} year={year} onChange={(m, y) => { setMonth(m); setYear(y); }} />
          <div className="flex flex-wrap gap-2">
            <ExportButton userId={userId} month={month} year={year} employeeName={userName} />

            {/* Urlaub Button */}
            <button
              onClick={() => { setQuickType("VACATION"); setQuickDate(now.toISOString().slice(0, 10)); setQuickError(""); }}
              className="flex items-center gap-2 bg-amber-600 hover:bg-amber-500
                         text-white font-medium px-4 py-2 rounded-lg text-sm transition"
            >
              🏖️ Urlaubstag
            </button>

            {/* Krank Button */}
            <button
              onClick={() => { setQuickType("SICK"); setQuickDate(now.toISOString().slice(0, 10)); setQuickError(""); }}
              className="flex items-center gap-2 bg-rose-700 hover:bg-rose-600
                         text-white font-medium px-4 py-2 rounded-lg text-sm transition"
            >
              🤒 Kranktag
            </button>

            {/* Arbeit Button */}
            <button
              onClick={() => setShowForm(!showForm)}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500
                         text-white font-medium px-4 py-2 rounded-lg text-sm transition"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              {showForm ? "Schließen" : "Neuer Eintrag"}
            </button>
          </div>
        </div>

        {/* Work Entry Form */}
        {showForm && (
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 mb-6">
            <h2 className="text-white font-semibold mb-4">Neuen Eintrag erfassen</h2>
            <TimeEntryForm
              onSuccess={() => { setShowForm(false); fetchEntries(); }}
              onCancel={() => setShowForm(false)}
            />
          </div>
        )}

        {/* Table */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6">
          {loading ? (
            <div className="text-center py-16 text-neutral-500">Lade Einträge...</div>
          ) : (
            <TimeEntryTable entries={entries} onEdit={setEditingEntry} />
          )}
        </div>
      </main>

      {/* Quick Entry Modal (Urlaub / Krank) */}
      {quickType && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-8 w-full max-w-sm">
            <div className="text-center mb-6">
              <div className="text-4xl mb-3">{quickType === "VACATION" ? "🏖️" : "🤒"}</div>
              <h2 className="text-white font-semibold text-lg">
                {quickType === "VACATION" ? "Urlaubstag eintragen" : "Kranktag eintragen"}
              </h2>
              <p className="text-neutral-400 text-sm mt-1">Wähle das Datum aus</p>
            </div>
            <form onSubmit={handleQuickSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-neutral-300 mb-1.5">Datum</label>
                <input
                  type="date"
                  value={quickDate}
                  onChange={(e) => setQuickDate(e.target.value)}
                  required
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-4 py-2.5
                             text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                />
              </div>
              {quickError && (
                <div className="bg-red-950 border border-red-800 rounded-lg px-4 py-2.5">
                  <p className="text-red-400 text-sm">{quickError}</p>
                </div>
              )}
              <div className="flex gap-3 pt-1">
                <button
                  type="submit"
                  disabled={quickLoading}
                  className={`flex-1 disabled:opacity-50 text-white font-semibold rounded-lg px-4 py-2.5 text-sm transition
                    ${quickType === "VACATION" ? "bg-amber-600 hover:bg-amber-500" : "bg-rose-700 hover:bg-rose-600"}`}
                >
                  {quickLoading ? "Speichern..." : "Eintragen"}
                </button>
                <button
                  type="button"
                  onClick={() => setQuickType(null)}
                  className="flex-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-300
                             font-semibold rounded-lg px-4 py-2.5 text-sm transition"
                >
                  Abbrechen
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Entry Modal */}
      {editingEntry && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-8 w-full max-w-md">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-white font-semibold text-lg">Eintrag bearbeiten</h2>
              <button
                onClick={() => setEditingEntry(null)}
                className="text-neutral-500 hover:text-white transition"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              {/* Typ */}
              <div>
                <label className="block text-sm font-medium text-neutral-300 mb-1.5">Typ</label>
                <div className="flex gap-2">
                  {(["WORK", "VACATION", "SICK"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setEditType(t)}
                      className={`flex-1 py-2 rounded-lg text-sm font-medium transition border ${
                        editType === t
                          ? t === "WORK"     ? "bg-blue-600 border-blue-500 text-white"
                          : t === "VACATION" ? "bg-amber-600 border-amber-500 text-white"
                          :                   "bg-rose-700 border-rose-600 text-white"
                          : "bg-neutral-800 border-neutral-700 text-neutral-400 hover:border-neutral-600"
                      }`}
                    >
                      {t === "WORK" ? "💼 Arbeit" : t === "VACATION" ? "🏖️ Urlaub" : "🤒 Krank"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Datum */}
              <div>
                <label className="block text-sm font-medium text-neutral-300 mb-1.5">Datum</label>
                <input
                  type="date"
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  required
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-4 py-2.5
                             text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                />
              </div>

              {/* Zeit-Felder nur bei Arbeit */}
              {editType === "WORK" && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-neutral-300 mb-1.5">Von</label>
                      <input
                        type="time"
                        value={editStart}
                        onChange={(e) => setEditStart(e.target.value)}
                        required
                        className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-4 py-2.5
                                   text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-neutral-300 mb-1.5">Bis</label>
                      <input
                        type="time"
                        value={editEnd}
                        onChange={(e) => setEditEnd(e.target.value)}
                        required
                        className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-4 py-2.5
                                   text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-neutral-300 mb-1.5">
                      Pause (Minuten)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={480}
                      value={editBreak}
                      onChange={(e) => setEditBreak(Number(e.target.value))}
                      className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-4 py-2.5
                                 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                    />
                  </div>
                </>
              )}

              {/* Notizen */}
              <div>
                <label className="block text-sm font-medium text-neutral-300 mb-1.5">
                  Notizen <span className="text-neutral-500">(optional)</span>
                </label>
                <textarea
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  rows={2}
                  placeholder="z.B. Homeoffice, Außentermin …"
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-4 py-2.5
                             text-white placeholder-neutral-600 focus:outline-none focus:ring-2 focus:ring-blue-500 transition resize-none"
                />
              </div>

              {editError && (
                <div className="bg-red-950 border border-red-800 rounded-lg px-4 py-2.5">
                  <p className="text-red-400 text-sm">{editError}</p>
                </div>
              )}

              <div className="flex gap-3 pt-1">
                <button
                  type="submit"
                  disabled={editLoading}
                  className="flex-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-50
                             text-white font-semibold rounded-lg px-4 py-2.5 text-sm transition"
                >
                  {editLoading ? "Speichern..." : "Änderungen speichern"}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingEntry(null)}
                  className="flex-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-300
                             font-semibold rounded-lg px-4 py-2.5 text-sm transition"
                >
                  Abbrechen
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
