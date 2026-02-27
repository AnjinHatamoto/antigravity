"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";

export default function LoginPage() {
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const result = await signIn("credentials", {
      name,
      password,
      redirect: false,
    });
    setLoading(false);
    if (result?.error) {
      // 429 Rate-Limit erkennen (NextAuth gibt den Code als error-String weiter)
      if (result.error.includes("429") || result.error.toLowerCase().includes("rate")) {
        setError("Zu viele Anmeldeversuche. Bitte warte 15 Minuten und versuche es erneut.");
      } else {
        setError("Ungültiger Name oder Passwort.");
      }
    } else {
      // Zur Root navigieren → Middleware liest die neue Session-Cookie und
      // leitet Admins zu /admin, Employees zu /dashboard weiter.
      // Wichtig: window.location (Hard Nav) statt router.push → kein Router-Cache,
      // garantiert frisches SSR mit korrekter Session.
      window.location.href = "/";
    }
  }

  return (
    <main className="min-h-screen bg-neutral-950 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <div className="bg-white rounded-xl p-3 inline-flex items-center justify-center">
              <img
                src="/logo.png"
                alt="Promotion-Zone Logo"
                className="h-20 w-auto"
              />
            </div>
          </div>
          <p className="text-neutral-400 mt-1 text-sm">Zeiterfassung</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-neutral-900 rounded-2xl p-8 border border-neutral-800 shadow-2xl space-y-5"
        >
          <div>
            <label className="block text-sm font-medium text-neutral-300 mb-1.5">
              Vor- und Nachname
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={100}
              autoComplete="name"
              className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-4 py-2.5
                         text-white placeholder-neutral-500 focus:outline-none
                         focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
              placeholder="Max Mustermann"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-300 mb-1.5">
              Passwort
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-4 py-2.5
                         text-white placeholder-neutral-500 focus:outline-none
                         focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <div className="bg-red-950 border border-red-800 rounded-lg px-4 py-2.5">
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50
                       text-white font-semibold rounded-lg py-2.5 transition cursor-pointer"
          >
            {loading ? "Anmelden..." : "Anmelden"}
          </button>
        </form>
      </div>
    </main>
  );
}
