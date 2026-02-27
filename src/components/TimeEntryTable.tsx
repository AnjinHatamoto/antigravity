"use client";

import { TimeEntry } from "@/types";
import { calcNetMinutes, formatMinutes, formatDate } from "@/lib/utils";

interface TimeEntryTableProps {
  entries: TimeEntry[];
  showEmployee?: boolean;
  onEdit?: (entry: TimeEntry) => void;
}

export default function TimeEntryTable({ entries, showEmployee = false, onEdit }: TimeEntryTableProps) {
  if (entries.length === 0) {
    return (
      <div className="text-center py-16 text-neutral-500">
        <svg className="w-12 h-12 mx-auto mb-3 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
        <p>Keine Einträge für diesen Zeitraum</p>
      </div>
    );
  }

  const workEntries = entries.filter(e => (e.type ?? "WORK") === "WORK");
  const vacationDays = entries.filter(e => e.type === "VACATION").length;
  const sickDays = entries.filter(e => e.type === "SICK").length;

  const totalMinutes = workEntries.reduce(
    (sum, e) => sum + calcNetMinutes(e.startTime, e.endTime, e.breakMinutes),
    0
  );

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-neutral-800">
              <th className="text-left text-neutral-400 font-medium pb-3 pr-4">Datum</th>
              {showEmployee && <th className="text-left text-neutral-400 font-medium pb-3 pr-4">Mitarbeiter</th>}
              <th className="text-left text-neutral-400 font-medium pb-3 pr-4">Typ</th>
              <th className="text-left text-neutral-400 font-medium pb-3 pr-4">Von</th>
              <th className="text-left text-neutral-400 font-medium pb-3 pr-4">Bis</th>
              <th className="text-left text-neutral-400 font-medium pb-3 pr-4">Pause</th>
              <th className="text-left text-neutral-400 font-medium pb-3 pr-4">Netto</th>
              <th className="text-left text-neutral-400 font-medium pb-3">Notizen</th>
              {onEdit && <th className="pb-3" />}
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800/50">
            {entries.map((entry) => {
              const type = entry.type ?? "WORK";
              const isVacation = type === "VACATION";
              const isSick = type === "SICK";
              const isWork = type === "WORK";
              const net = isWork ? calcNetMinutes(entry.startTime, entry.endTime, entry.breakMinutes) : 0;

              return (
                <tr key={entry.id} className={`transition ${
                  isVacation ? "bg-amber-950/20 hover:bg-amber-950/30" :
                  isSick     ? "bg-rose-950/20 hover:bg-rose-950/30" :
                               "hover:bg-neutral-800/30"
                }`}>
                  <td className="py-3 pr-4 text-white font-medium">{formatDate(entry.date)}</td>
                  {showEmployee && (
                    <td className="py-3 pr-4 text-neutral-300">{entry.user?.name}</td>
                  )}
                  <td className="py-3 pr-4">
                    {isVacation && <span className="inline-flex items-center gap-1 text-amber-400 text-xs font-medium bg-amber-950/50 px-2 py-0.5 rounded-full">🏖️ Urlaub</span>}
                    {isSick     && <span className="inline-flex items-center gap-1 text-rose-400 text-xs font-medium bg-rose-950/50 px-2 py-0.5 rounded-full">🤒 Krank</span>}
                    {isWork     && <span className="inline-flex items-center gap-1 text-blue-400 text-xs font-medium bg-blue-950/50 px-2 py-0.5 rounded-full">💼 Arbeit</span>}
                  </td>
                  <td className="py-3 pr-4 text-neutral-300">{isWork ? entry.startTime : "—"}</td>
                  <td className="py-3 pr-4 text-neutral-300">{isWork ? entry.endTime : "—"}</td>
                  <td className="py-3 pr-4 text-neutral-400">{isWork ? `${entry.breakMinutes} min` : "—"}</td>
                  <td className="py-3 pr-4">
                    {isWork
                      ? <span className="text-green-400 font-medium">{formatMinutes(net)}</span>
                      : <span className="text-neutral-500">—</span>
                    }
                  </td>
                  <td className="py-3 text-neutral-400 text-xs">{entry.notes || "—"}</td>
                  {onEdit && (
                    <td className="py-3 pl-2">
                      <button
                        onClick={() => onEdit(entry)}
                        title="Eintrag bearbeiten"
                        className="p-1.5 rounded-lg text-neutral-500 hover:text-blue-400 hover:bg-blue-950/40 transition"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                            d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Summary */}
      <div className="mt-4 pt-4 border-t border-neutral-800">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-4 text-sm">
            <span className="text-neutral-400">{workEntries.length} Arbeitstage</span>
            {vacationDays > 0 && <span className="text-amber-400">🏖️ {vacationDays} Urlaubstag{vacationDays !== 1 ? "e" : ""}</span>}
            {sickDays > 0    && <span className="text-rose-400">🤒 {sickDays} Kranktag{sickDays !== 1 ? "e" : ""}</span>}
          </div>
          <div className="text-right">
            <span className="text-neutral-400 text-sm">Gesamt: </span>
            <span className="text-white font-semibold">{formatMinutes(totalMinutes)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
