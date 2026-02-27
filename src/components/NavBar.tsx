"use client";

import { signOut } from "next-auth/react";
import { useState, useEffect, useRef } from "react";

const IDLE_WARN_MS  = 9 * 60 * 1000;  // nach 9 Min → Warnung
const IDLE_LIMIT_MS = 10 * 60 * 1000; // nach 10 Min → automatisch ausloggen

interface NavBarProps {
  userName: string;
  role: "ADMIN" | "EMPLOYEE";
}

export default function NavBar({ userName, role }: NavBarProps) {
  // ── Auto-Logout bei Inaktivität ───────────────────────────────────────────
  const [showIdleWarning, setShowIdleWarning] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const warnTimer    = useRef<NodeJS.Timeout | null>(null);
  const logoutTimer  = useRef<NodeJS.Timeout | null>(null);
  const countdownRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Nur Mitarbeiter sind vom Auto-Logout betroffen, nicht Admins
    if (role !== "EMPLOYEE") return;

    function clearAll() {
      if (warnTimer.current)    clearTimeout(warnTimer.current);
      if (logoutTimer.current)  clearTimeout(logoutTimer.current);
      if (countdownRef.current) clearInterval(countdownRef.current);
    }

    function resetIdle() {
      clearAll();
      setShowIdleWarning(false);
      setCountdown(60);

      warnTimer.current = setTimeout(() => {
        setShowIdleWarning(true);
        setCountdown(60);
        countdownRef.current = setInterval(() => {
          setCountdown((prev) => (prev > 1 ? prev - 1 : 0));
        }, 1000);
      }, IDLE_WARN_MS);

      logoutTimer.current = setTimeout(() => {
        signOut({ callbackUrl: "/" });
      }, IDLE_LIMIT_MS);
    }

    const events = ["mousemove", "mousedown", "keydown", "touchstart", "scroll"];
    events.forEach((ev) => window.addEventListener(ev, resetIdle, { passive: true }));
    resetIdle();

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, resetIdle));
      clearAll();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role]);

  // ── Passwort-Modal ────────────────────────────────────────────────────────
  const [showPwModal, setShowPwModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwError, setPwError] = useState("");
  const [pwSuccess, setPwSuccess] = useState(false);
  const [pwLoading, setPwLoading] = useState(false);

  function openModal() {
    setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
    setPwError(""); setPwSuccess(false);
    setShowPwModal(true);
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwError("");
    if (newPassword.length < 8) {
      setPwError("Das neue Passwort muss mindestens 8 Zeichen haben.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError("Die neuen Passwörter stimmen nicht überein.");
      return;
    }
    setPwLoading(true);
    try {
      const res = await fetch("/api/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Fehler");
      setPwSuccess(true);
      setTimeout(() => setShowPwModal(false), 1500);
    } catch (err: any) {
      setPwError(err.message);
    } finally {
      setPwLoading(false);
    }
  }

  return (
    <>
      <nav className="bg-neutral-900 border-b border-neutral-800 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-white rounded-lg p-1 flex items-center justify-center">
              <img
                src="/logo.png"
                alt="Promotion-Zone"
                className="h-7 w-auto"
              />
            </div>
            <span className="text-neutral-500 text-xs">Zeiterfassung</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-white text-sm font-medium">{userName}</p>
              <p className="text-neutral-400 text-xs">{role === "ADMIN" ? "Administrator" : "Mitarbeiter"}</p>
            </div>

            {/* Password Change Button */}
            <button
              onClick={openModal}
              title="Passwort ändern"
              className="bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white
                         p-1.5 rounded-lg transition"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
              </svg>
            </button>

            <button
              onClick={() => signOut({ callbackUrl: "/" })}
              className="bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white
                         text-sm px-3 py-1.5 rounded-lg transition"
            >
              Abmelden
            </button>
          </div>
        </div>
      </nav>

      {/* Inaktivitäts-Warnung (nur für Mitarbeiter, kein Ausweg) */}
      {showIdleWarning && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60] p-4">
          <div className="bg-neutral-900 border border-amber-700 rounded-2xl p-8 w-full max-w-sm text-center shadow-2xl">
            <div className="w-14 h-14 rounded-full bg-amber-950 flex items-center justify-center mx-auto mb-4">
              <svg className="w-7 h-7 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h2 className="text-white font-semibold text-lg mb-2">Sitzung läuft ab</h2>
            <p className="text-neutral-400 text-sm mb-1">
              Du wirst aus Sicherheitsgründen automatisch abgemeldet.
            </p>
            <p className="text-amber-400 text-5xl font-bold my-6">{countdown}s</p>
          </div>
        </div>
      )}

      {/* Password Change Modal */}
      {showPwModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-8 w-full max-w-sm">
            <h2 className="text-white font-semibold text-lg mb-1">Passwort ändern</h2>
            <p className="text-neutral-400 text-sm mb-6">Bitte gib dein aktuelles und neues Passwort ein.</p>

            {pwSuccess ? (
              <div className="text-center py-4">
                <div className="w-12 h-12 rounded-full bg-green-900 flex items-center justify-center mx-auto mb-3">
                  <svg className="w-6 h-6 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <p className="text-green-400 font-medium">Passwort erfolgreich geändert!</p>
              </div>
            ) : (
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-neutral-300 mb-1.5">Aktuelles Passwort</label>
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                    className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-4 py-2.5
                               text-white placeholder-neutral-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                    placeholder="••••••••"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-300 mb-1.5">Neues Passwort</label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    minLength={8}
                    className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-4 py-2.5
                               text-white placeholder-neutral-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                    placeholder="••••••••"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-300 mb-1.5">Neues Passwort bestätigen</label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-4 py-2.5
                               text-white placeholder-neutral-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                    placeholder="••••••••"
                  />
                </div>
                {pwError && (
                  <div className="bg-red-950 border border-red-800 rounded-lg px-4 py-2.5">
                    <p className="text-red-400 text-sm">{pwError}</p>
                  </div>
                )}
                <div className="flex gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={pwLoading}
                    className="flex-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white
                               font-semibold rounded-lg px-4 py-2.5 text-sm transition"
                  >
                    {pwLoading ? "Speichern..." : "Ändern"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPwModal(false)}
                    className="flex-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-300
                               font-semibold rounded-lg px-4 py-2.5 text-sm transition"
                  >
                    Abbrechen
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
