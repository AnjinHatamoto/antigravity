"use client";

import { useState, useEffect } from "react";

const DRAFT_KEY = "timeentry_draft";

interface TimeEntryFormProps {
  onSuccess: () => void;
  onCancel: () => void;
}

export default function TimeEntryForm({ onSuccess, onCancel }: TimeEntryFormProps) {
  const today = new Date().toISOString().split("T")[0];
  const [date, setDate] = useState(today);
  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("17:00");
  const [breakMinutes, setBreakMinutes] = useState("30");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [hasDraft, setHasDraft] = useState(false);

  // Beim Laden: gespeicherten Entwurf wiederherstellen
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d.date)         setDate(d.date);
      if (d.startTime)    setStartTime(d.startTime);
      if (d.endTime)      setEndTime(d.endTime);
      if (d.breakMinutes !== undefined) setBreakMinutes(String(d.breakMinutes));
      if (d.notes)        setNotes(d.notes);
      setHasDraft(true);
    } catch {}
  }, []);

  // Bei jeder Änderung: Entwurf in localStorage sichern
  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ date, startTime, endTime, breakMinutes, notes }));
    } catch {}
  }, [date, startTime, endTime, breakMinutes, notes]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const [sh, sm] = startTime.split(":").map(Number);
    const [eh, em] = endTime.split(":").map(Number);
    if (eh * 60 + em <= sh * 60 + sm) {
      setError("Endzeit muss nach der Startzeit liegen.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/time-entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, startTime, endTime, breakMinutes: Number(breakMinutes), notes }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Eintrag konnte nicht gespeichert werden.");
      }
      localStorage.removeItem(DRAFT_KEY);
      onSuccess();
    } catch (err: any) {
      setError(err.message || "Eintrag konnte nicht gespeichert werden.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Draft-Hinweis */}
      {hasDraft && (
        <div className="flex items-center gap-2 bg-blue-950 border border-blue-800 rounded-lg px-3 py-2">
          <svg className="w-4 h-4 text-blue-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
          </svg>
          <span className="text-blue-300 text-xs flex-1">Entwurf wiederhergestellt</span>
          <button
            type="button"
            onClick={() => {
              localStorage.removeItem(DRAFT_KEY);
              setDate(today); setStartTime("08:00"); setEndTime("17:00");
              setBreakMinutes("30"); setNotes("");
              setHasDraft(false);
            }}
            className="text-blue-400 hover:text-blue-200 text-xs underline transition"
          >
            Verwerfen
          </button>
        </div>
      )}
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className="block text-sm font-medium text-neutral-300 mb-1.5">Datum</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-4 py-2.5
                       text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-neutral-300 mb-1.5">Startzeit</label>
          <input
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            required
            className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-4 py-2.5
                       text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-neutral-300 mb-1.5">Endzeit</label>
          <input
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            required
            className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-4 py-2.5
                       text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
          />
        </div>
        <div className="col-span-2">
          <label className="block text-sm font-medium text-neutral-300 mb-1.5">Pause (Minuten)</label>
          <input
            type="number"
            value={breakMinutes}
            onChange={(e) => setBreakMinutes(e.target.value)}
            min="0"
            max="480"
            className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-4 py-2.5
                       text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
          />
        </div>
        <div className="col-span-2">
          <label className="block text-sm font-medium text-neutral-300 mb-1.5">Notizen (optional)</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-4 py-2.5
                       text-white placeholder-neutral-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition resize-none"
            placeholder="z.B. Homeoffice, Dienstreise..."
          />
        </div>
      </div>

      {error && (
        <div className="bg-red-950 border border-red-800 rounded-lg px-4 py-2.5">
          <p className="text-red-400 text-sm">{error}</p>
        </div>
      )}

      <div className="flex gap-3 pt-1">
        <button
          type="submit"
          disabled={loading}
          className="flex-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-50
                     text-white font-semibold rounded-lg py-2.5 transition"
        >
          {loading ? "Speichern..." : "Eintrag speichern"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-300
                     font-semibold rounded-lg py-2.5 transition"
        >
          Abbrechen
        </button>
      </div>
    </form>
  );
}
