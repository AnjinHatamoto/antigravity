"use client";

import { useState, useEffect, useCallback } from "react";
import NavBar from "@/components/NavBar";
import TimeEntryTable from "@/components/TimeEntryTable";
import MonthPicker from "@/components/MonthPicker";
import ExportButton from "@/components/ExportButton";
import { User, TimeEntry } from "@/types";
import { calcNetMinutes, formatMinutes } from "@/lib/utils";

interface ActivityLog {
  id: string;
  userId: string;
  action: string;
  details: string | null;
  createdAt: string;
  user: { id: string; name: string };
}

interface Props {
  userName: string;
  initialEmployees: User[];
}

const MONTHS = [
  "Januar", "Februar", "März", "April", "Mai", "Juni",
  "Juli", "August", "September", "Oktober", "November", "Dezember",
];

function formatTimestamp(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const today = now.toDateString();
  const yesterday = new Date(now.getTime() - 86400000).toDateString();
  const time = d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
  if (d.toDateString() === today) return `Heute ${time}`;
  if (d.toDateString() === yesterday) return `Gestern ${time}`;
  return d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" }) + ` ${time}`;
}

function formatEntryDate(iso: string) {
  return new Date(iso).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function parseDetails(raw: string | null): Record<string, any> {
  if (!raw) return {};
  try { return JSON.parse(raw); } catch { return {}; }
}

function ActionBadge({ action }: { action: string }) {
  const map: Record<string, { label: string; color: string; icon: string }> = {
    LOGIN:            { label: "Angemeldet",           color: "bg-blue-950 text-blue-300 border-blue-800",    icon: "🔑" },
    ENTRY_CREATED:    { label: "Eintrag erstellt",     color: "bg-green-950 text-green-300 border-green-800", icon: "➕" },
    ENTRY_UPDATED:    { label: "Eintrag bearbeitet",   color: "bg-amber-950 text-amber-300 border-amber-800", icon: "✏️" },
    PASSWORD_CHANGED: { label: "Passwort geändert",    color: "bg-purple-950 text-purple-300 border-purple-800", icon: "🔒" },
    PASSWORD_RESET:   { label: "Passwort zurückgesetzt", color: "bg-orange-950 text-orange-300 border-orange-800", icon: "🔄" },
  };
  const cfg = map[action] ?? { label: action, color: "bg-neutral-800 text-neutral-300 border-neutral-700", icon: "•" };
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full border ${cfg.color}`}>
      {cfg.icon} {cfg.label}
    </span>
  );
}

function ActivityDetail({ action, details }: { action: string; details: string | null }) {
  const d = parseDetails(details);

  if (action === "LOGIN") return <span className="text-neutral-400 text-xs">Hat sich erfolgreich angemeldet</span>;

  if (action === "ENTRY_CREATED") {
    const typeLabel = d.type === "VACATION" ? "Urlaubstag" : d.type === "SICK" ? "Krankmeldung" : "Arbeitseintrag";
    const dateStr = d.date ? formatEntryDate(d.date) : "";
    const times = d.type === "WORK" && d.startTime ? ` · ${d.startTime}–${d.endTime}` : "";
    const pause = d.type === "WORK" && d.breakMinutes ? ` · ${d.breakMinutes} min Pause` : "";
    return <span className="text-neutral-400 text-xs">{typeLabel} für {dateStr}{times}{pause}</span>;
  }

  if (action === "ENTRY_UPDATED") {
    const dateStr = d.date ? formatEntryDate(d.date) : "";
    const changes = Array.isArray(d.changes) && d.changes.length > 0 ? ` · Geändert: ${d.changes.join(", ")}` : "";
    return <span className="text-neutral-400 text-xs">Eintrag vom {dateStr} bearbeitet{changes}</span>;
  }

  if (action === "PASSWORD_CHANGED") return <span className="text-neutral-400 text-xs">Hat sein Passwort selbst geändert</span>;

  if (action === "PASSWORD_RESET") {
    return <span className="text-neutral-400 text-xs">Passwort zurückgesetzt durch {d.resetBy || "Admin"}</span>;
  }

  return null;
}

export default function AdminClient({ userName, initialEmployees }: Props) {
  const now = new Date();
  const [activeTab, setActiveTab] = useState<"entries" | "activity">("entries");
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [employees, setEmployees] = useState<User[]>(initialEmployees);
  // employeesLoading ist false – Mitarbeiter kommen direkt aus SSR (page.tsx → Prisma)
  // Kein async Nachladen per Server Action nötig
  const [employeesLoading] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<User | null>(
    initialEmployees.length > 0 ? initialEmployees[0] : null
  );
  const [entries, setEntries] = useState<TimeEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [showAddEmployee, setShowAddEmployee] = useState(false);

  // Globales Fehler-Banner
  const [apiError, setApiError] = useState<string | null>(null);

  // Activity log state
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityFilter, setActivityFilter] = useState<string>("ALL"); // userId or ALL
  const [actionFilter, setActionFilter] = useState<string>("ALL");

  // Reset password
  const [resetEmployee, setResetEmployee] = useState<User | null>(null);
  const [resetPassword, setResetPassword] = useState("");
  const [resetError, setResetError] = useState("");
  const [resetSuccess, setResetSuccess] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);

  // New employee form
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [addError, setAddError] = useState("");
  const [addLoading, setAddLoading] = useState(false);

  // Mitarbeiter kommen aus SSR (admin/page.tsx → Prisma direkt).
  // Falls SSR beim Neon-Kaltstart leer war: Seite nach kurzer Pause neu laden.
  useEffect(() => {
    if (initialEmployees.length === 0) {
      const t = setTimeout(() => window.location.reload(), 3000);
      return () => clearTimeout(t);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchEntries = useCallback(async () => {
    if (!selectedEmployee) return;
    setLoading(true);
    setApiError(null);
    try {
      const res = await fetch(
        `/api/admin/time-entries?userId=${selectedEmployee.id}&month=${month}&year=${year}`
      );
      if (!res.ok) throw new Error(`Zeiteinträge konnten nicht geladen werden (${res.status})`);
      const data = await res.json();
      setEntries(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setEntries([]);
      setApiError(err?.message ?? "Zeiteinträge konnten nicht geladen werden.");
    } finally {
      setLoading(false);
    }
  }, [selectedEmployee, month, year]);

  useEffect(() => {
    fetchEntries();
  }, [fetchEntries]);

  const fetchActivity = useCallback(async () => {
    setActivityLoading(true);
    setApiError(null);
    try {
      const url = activityFilter !== "ALL"
        ? `/api/admin/activity?userId=${activityFilter}`
        : `/api/admin/activity`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Aktivitäten konnten nicht geladen werden (${res.status})`);
      const data = await res.json();
      setActivityLogs(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setActivityLogs([]);
      setApiError(err?.message ?? "Aktivitäten konnten nicht geladen werden.");
    } finally {
      setActivityLoading(false);
    }
  }, [activityFilter]);

  useEffect(() => {
    if (activeTab === "activity") fetchActivity();
  }, [activeTab, fetchActivity]);

  const filteredLogs = actionFilter === "ALL"
    ? activityLogs
    : activityLogs.filter((l) => l.action === actionFilter);

  const totalMinutes = entries.reduce(
    (sum, e) => sum + calcNetMinutes(e.startTime, e.endTime, e.breakMinutes),
    0
  );

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    setResetError("");
    setResetLoading(true);
    try {
      const res = await fetch("/api/admin/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: resetEmployee?.id, newPassword: resetPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Fehler");
      setResetSuccess(true);
      setTimeout(() => { setResetEmployee(null); setResetSuccess(false); setResetPassword(""); }, 1500);
    } catch (err: any) {
      setResetError(err.message);
    } finally {
      setResetLoading(false);
    }
  }

  async function handleAddEmployee(e: React.FormEvent) {
    e.preventDefault();
    setAddError("");
    setAddLoading(true);
    try {
      const res = await fetch("/api/admin/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName, email: newEmail, password: newPassword }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Fehler");
      }
      const newEmp = await res.json();
      setEmployees((prev) => [...prev, newEmp].sort((a, b) => a.name.localeCompare(b.name)));
      setNewName(""); setNewEmail(""); setNewPassword("");
      setShowAddEmployee(false);
    } catch (err: any) {
      setAddError(err.message || "Mitarbeiter konnte nicht erstellt werden.");
    } finally {
      setAddLoading(false);
    }
  }

  return (
    <div className="h-screen flex flex-col bg-neutral-950">
      <NavBar userName={userName} role="ADMIN" />

      {/* Fehler-Banner */}
      {apiError && (
        <div className="flex items-center gap-3 bg-red-950 border-b border-red-800 px-6 py-3">
          <svg className="w-4 h-4 text-red-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
          </svg>
          <span className="text-red-300 text-sm flex-1">{apiError}</span>
          <button
            onClick={() => setApiError(null)}
            className="text-red-400 hover:text-red-200 transition ml-2"
            aria-label="Schließen"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      <div className="flex flex-1 overflow-hidden">

        {/* ── SIDEBAR ── */}
        <aside className="w-72 shrink-0 bg-neutral-900 border-r border-neutral-800 flex flex-col">
          <div className="px-5 py-5 border-b border-neutral-800">
            <h2 className="text-white font-semibold text-base">Mitarbeiter</h2>
            <p className="text-neutral-400 text-xs mt-0.5">{employees.length} Personen</p>
          </div>

          <div className="flex-1 overflow-y-auto py-3 px-3">
            {employees.length === 0 ? (
              <div className="flex flex-col items-center py-10 gap-3 text-neutral-500 text-sm px-3 text-center">
                <svg className="w-5 h-5 animate-spin text-neutral-400" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                </svg>
                <span>Wird geladen…</span>
                <button
                  onClick={() => window.location.reload()}
                  className="mt-1 text-xs text-blue-400 hover:text-blue-300 underline"
                >
                  Jetzt neu laden
                </button>
              </div>
            ) : (
              <div className="space-y-1.5">
                {employees.map((emp) => {
                  const isSelected = selectedEmployee?.id === emp.id;
                  return (
                    <div
                      key={emp.id}
                      className={`rounded-xl transition-all duration-150 group ${
                        isSelected
                          ? "bg-blue-600 shadow-lg shadow-blue-900/30"
                          : "hover:bg-neutral-800 border border-transparent hover:border-neutral-700"
                      }`}
                    >
                      <button
                        onClick={() => setSelectedEmployee(emp)}
                        className="w-full text-left px-4 pt-3.5 pb-2"
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${
                            isSelected ? "bg-blue-500 text-white" : "bg-neutral-700 text-neutral-300"
                          }`}>
                            {emp.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className={`font-medium text-sm truncate ${isSelected ? "text-white" : "text-neutral-200"}`}>
                              {emp.name}
                            </p>
                          </div>
                          <svg
                            className={`w-4 h-4 ml-auto shrink-0 transition-opacity ${isSelected ? "opacity-100 text-white" : "opacity-0 group-hover:opacity-50 text-neutral-400"}`}
                            fill="none" stroke="currentColor" viewBox="0 0 24 24"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </div>
                      </button>
                      <div className="px-4 pb-2.5">
                        <button
                          onClick={(e) => { e.stopPropagation(); setResetEmployee(emp); setResetPassword(""); setResetError(""); setResetSuccess(false); }}
                          className={`flex items-center gap-1.5 text-xs px-2 py-1 rounded-md transition ${
                            isSelected
                              ? "text-blue-200 hover:bg-blue-500"
                              : "text-neutral-500 hover:text-neutral-300 hover:bg-neutral-700"
                          }`}
                        >
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                              d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                          </svg>
                          Passwort zurücksetzen
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="px-3 py-3 border-t border-neutral-800">
            <button
              onClick={() => setShowAddEmployee(true)}
              className="w-full flex items-center justify-center gap-2 bg-neutral-800 hover:bg-neutral-700
                         text-neutral-300 hover:text-white font-medium px-4 py-2.5 rounded-xl text-sm transition"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
              </svg>
              Mitarbeiter hinzufügen
            </button>
          </div>
        </aside>

        {/* ── MAIN CONTENT ── */}
        <main className="flex-1 overflow-y-auto">

          {/* Tab Navigation */}
          <div className="border-b border-neutral-800 px-8 pt-6">
            <div className="flex gap-1">
              <button
                onClick={() => setActiveTab("entries")}
                className={`px-4 py-2 text-sm font-medium rounded-t-lg transition border-b-2 -mb-px ${
                  activeTab === "entries"
                    ? "text-white border-blue-500"
                    : "text-neutral-400 border-transparent hover:text-neutral-200"
                }`}
              >
                📋 Zeiteinträge
              </button>
              <button
                onClick={() => setActiveTab("activity")}
                className={`px-4 py-2 text-sm font-medium rounded-t-lg transition border-b-2 -mb-px ${
                  activeTab === "activity"
                    ? "text-white border-blue-500"
                    : "text-neutral-400 border-transparent hover:text-neutral-200"
                }`}
              >
                🕵️ Aktivitäten
              </button>
            </div>
          </div>

          {/* ── TAB: ZEITEINTRÄGE ── */}
          {activeTab === "entries" && (
            <>
              {selectedEmployee ? (
                <div className="p-8">
                  <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold">
                        {selectedEmployee.name.charAt(0).toUpperCase()}
                      </div>
                      <h1 className="text-2xl font-bold text-white">{selectedEmployee.name}</h1>
                    </div>
                    <div className="flex items-center gap-3">
                      <MonthPicker month={month} year={year} onChange={(m, y) => { setMonth(m); setYear(y); }} />
                      <ExportButton userId={selectedEmployee.id} month={month} year={year} employeeName={selectedEmployee.name} />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4 mb-8">
                    <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
                      <p className="text-neutral-400 text-xs font-medium uppercase tracking-wider mb-1">Monat</p>
                      <p className="text-white text-xl font-bold">{MONTHS[month - 1]} {year}</p>
                    </div>
                    <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
                      <p className="text-neutral-400 text-xs font-medium uppercase tracking-wider mb-1">Einträge</p>
                      <p className="text-white text-xl font-bold">{entries.length} Tage</p>
                    </div>
                    <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
                      <p className="text-neutral-400 text-xs font-medium uppercase tracking-wider mb-1">Gesamtstunden</p>
                      <p className="text-green-400 text-xl font-bold">{formatMinutes(totalMinutes)}</p>
                    </div>
                  </div>

                  <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6">
                    <h2 className="text-white font-semibold mb-5">Zeiteinträge</h2>
                    {loading ? (
                      <div className="text-center py-16 text-neutral-500">Lade Einträge...</div>
                    ) : (
                      <TimeEntryTable entries={entries} />
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <div className="w-16 h-16 rounded-full bg-neutral-800 flex items-center justify-center mx-auto mb-4">
                      <svg className="w-8 h-8 text-neutral-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                          d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    </div>
                    <p className="text-neutral-400">Wähle einen Mitarbeiter aus der Liste</p>
                  </div>
                </div>
              )}
            </>
          )}

          {/* ── TAB: AKTIVITÄTEN ── */}
          {activeTab === "activity" && (
            <div className="p-8">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div>
                  <h1 className="text-2xl font-bold text-white">Aktivitätsprotokoll</h1>
                  <p className="text-neutral-400 text-sm mt-1">Alle Aktionen aller Mitarbeiter im Überblick</p>
                </div>
                <button
                  onClick={fetchActivity}
                  className="flex items-center gap-2 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 px-4 py-2 rounded-lg text-sm transition"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  Aktualisieren
                </button>
              </div>

              {/* Filter */}
              <div className="flex flex-wrap gap-3 mb-6">
                <select
                  value={activityFilter}
                  onChange={(e) => setActivityFilter(e.target.value)}
                  className="bg-neutral-800 border border-neutral-700 text-white text-sm rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="ALL">Alle Mitarbeiter</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>{emp.name}</option>
                  ))}
                </select>

                <select
                  value={actionFilter}
                  onChange={(e) => setActionFilter(e.target.value)}
                  className="bg-neutral-800 border border-neutral-700 text-white text-sm rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="ALL">Alle Aktionen</option>
                  <option value="LOGIN">🔑 Anmeldungen</option>
                  <option value="ENTRY_CREATED">➕ Einträge erstellt</option>
                  <option value="ENTRY_UPDATED">✏️ Einträge bearbeitet</option>
                  <option value="PASSWORD_CHANGED">🔒 Passwort geändert</option>
                  <option value="PASSWORD_RESET">🔄 Passwort zurückgesetzt</option>
                </select>

                <span className="text-neutral-500 text-sm self-center">
                  {filteredLogs.length} Einträge
                </span>
              </div>

              {/* Activity Feed */}
              <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden">
                {activityLoading ? (
                  <div className="text-center py-16 text-neutral-500">Lade Aktivitäten...</div>
                ) : filteredLogs.length === 0 ? (
                  <div className="text-center py-16 text-neutral-500">
                    <p className="text-4xl mb-3">📭</p>
                    <p>Keine Aktivitäten gefunden</p>
                  </div>
                ) : (
                  <div className="divide-y divide-neutral-800">
                    {filteredLogs.map((log) => (
                      <div key={log.id} className="flex items-start gap-4 px-6 py-4 hover:bg-neutral-800/40 transition">
                        {/* Avatar */}
                        <div className="w-8 h-8 rounded-full bg-neutral-700 flex items-center justify-center text-sm font-bold text-neutral-300 shrink-0 mt-0.5">
                          {log.user.name.charAt(0).toUpperCase()}
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span className="text-white text-sm font-medium">{log.user.name}</span>
                            <ActionBadge action={log.action} />
                          </div>
                          <ActivityDetail action={log.action} details={log.details} />
                        </div>

                        {/* Timestamp */}
                        <div className="text-neutral-500 text-xs shrink-0 mt-1 text-right">
                          {formatTimestamp(log.createdAt)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ── RESET PASSWORD MODAL ── */}
      {resetEmployee && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-8 w-full max-w-sm">
            <h2 className="text-white font-semibold text-lg mb-1">Passwort zurücksetzen</h2>
            <p className="text-neutral-400 text-sm mb-6">Neues Passwort für <strong className="text-white">{resetEmployee.name}</strong></p>
            {resetSuccess ? (
              <div className="text-center py-4">
                <div className="w-12 h-12 rounded-full bg-green-900 flex items-center justify-center mx-auto mb-3">
                  <svg className="w-6 h-6 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <p className="text-green-400 font-medium">Passwort erfolgreich geändert!</p>
              </div>
            ) : (
              <form onSubmit={handleResetPassword} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-neutral-300 mb-1.5">Neues Passwort</label>
                  <input
                    type="text"
                    value={resetPassword}
                    onChange={(e) => setResetPassword(e.target.value)}
                    required
                    minLength={6}
                    className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-4 py-2.5
                               text-white placeholder-neutral-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                    placeholder="Neues Passwort"
                  />
                </div>
                {resetError && (
                  <div className="bg-red-950 border border-red-800 rounded-lg px-4 py-2.5">
                    <p className="text-red-400 text-sm">{resetError}</p>
                  </div>
                )}
                <div className="flex gap-3 pt-1">
                  <button type="submit" disabled={resetLoading}
                    className="flex-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold rounded-lg px-4 py-2.5 text-sm transition">
                    {resetLoading ? "Speichern..." : "Zurücksetzen"}
                  </button>
                  <button type="button" onClick={() => { setResetEmployee(null); setResetError(""); }}
                    className="flex-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-semibold rounded-lg px-4 py-2.5 text-sm transition">
                    Abbrechen
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ── ADD EMPLOYEE MODAL ── */}
      {showAddEmployee && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-8 w-full max-w-md">
            <h2 className="text-white font-semibold text-lg mb-6">Neuen Mitarbeiter anlegen</h2>
            <form onSubmit={handleAddEmployee} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-neutral-300 mb-1.5">Name</label>
                <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)} required
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-4 py-2.5 text-white placeholder-neutral-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                  placeholder="Max Mustermann" />
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-300 mb-1.5">E-Mail</label>
                <input type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} required
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-4 py-2.5 text-white placeholder-neutral-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                  placeholder="max@promotion-zone.com" />
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-300 mb-1.5">Temporäres Passwort</label>
                <input type="text" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-4 py-2.5 text-white placeholder-neutral-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                  placeholder="Temporäres Passwort" />
              </div>
              {addError && (
                <div className="bg-red-950 border border-red-800 rounded-lg px-4 py-2.5">
                  <p className="text-red-400 text-sm">{addError}</p>
                </div>
              )}
              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={addLoading}
                  className="flex-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold rounded-lg px-6 py-2.5 text-sm transition">
                  {addLoading ? "Speichern..." : "Anlegen"}
                </button>
                <button type="button" onClick={() => { setShowAddEmployee(false); setAddError(""); }}
                  className="flex-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-semibold rounded-lg px-6 py-2.5 text-sm transition">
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
