import { auth } from "@/auth";
import { NextResponse } from "next/server";

// ── Brute-Force-Schutz ──────────────────────────────────────────────────────
// In-Memory Rate-Limiter (pro Serverinstanz auf Vercel).
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

const RATE_LIMIT_MAX    = 10;              // max. Versuche
const RATE_LIMIT_WINDOW = 15 * 60 * 1000; // 15 Minuten

// Cleanup: Abgelaufene Einträge regelmäßig entfernen (Memory-Leak-Schutz)
let lastCleanup = Date.now();
function cleanupExpired() {
  const now = Date.now();
  if (now - lastCleanup < 60_000) return; // max. 1x pro Minute
  lastCleanup = now;
  for (const [key, record] of rateLimitMap) {
    if (now > record.resetAt) rateLimitMap.delete(key);
  }
}

function isRateLimited(key: string): boolean {
  cleanupExpired();
  const now    = Date.now();
  const record = rateLimitMap.get(key);

  if (!record || now > record.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW });
    return false;
  }
  if (record.count >= RATE_LIMIT_MAX) return true;
  record.count++;
  return false;
}

// Vercel setzt x-real-ip zuverlässig – nicht x-forwarded-for (kann gespooft werden)
function getClientIp(req: { headers: Headers }): string {
  return (
    req.headers.get("x-real-ip") ||
    req.headers.get("x-forwarded-for")?.split(",").pop()?.trim() ||
    "unknown"
  );
}

// ── Rate-limitierte Endpunkte ────────────────────────────────────────────────
const RATE_LIMITED_PATHS = new Set([
  "/api/auth/callback/credentials",  // Login
  "/api/change-password",            // Passwort ändern
  "/api/admin/reset-password",       // Admin: Passwort zurücksetzen
]);

// ── Middleware ───────────────────────────────────────────────────────────────
export default auth((req) => {
  const { pathname } = req.nextUrl;
  const session = req.auth;

  // Rate Limiting auf sicherheitskritische POST-Endpunkte
  if (req.method === "POST" && RATE_LIMITED_PATHS.has(pathname)) {
    const ip = getClientIp(req);
    // Rate-Limit per IP + Endpoint (separate Budgets)
    const key = `${ip}:${pathname}`;

    if (isRateLimited(key)) {
      return new NextResponse(
        JSON.stringify({
          error: "Zu viele Versuche. Bitte warte 15 Minuten.",
        }),
        { status: 429, headers: { "Content-Type": "application/json" } }
      );
    }
  }

  // API-Route-Schutz: Alle /api/ Routen (außer Auth) brauchen eine Session
  if (pathname.startsWith("/api/") && !pathname.startsWith("/api/auth/")) {
    if (!session) {
      return new NextResponse(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    }

    // Admin-API-Routen nur für Admins
    if (pathname.startsWith("/api/admin/") && session.user?.role !== "ADMIN") {
      return new NextResponse(
        JSON.stringify({ error: "Forbidden" }),
        { status: 403, headers: { "Content-Type": "application/json" } }
      );
    }
  }

  // Route-Schutz: /dashboard nur für eingeloggte Nutzer
  if (pathname.startsWith("/dashboard") && !session) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  // Route-Schutz: /admin nur für Admins
  if (pathname.startsWith("/admin")) {
    if (!session) return NextResponse.redirect(new URL("/", req.url));
    if (session.user?.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
  }

  // Eingeloggte Nutzer von der Login-Seite wegleiten
  if (pathname === "/" && session) {
    const dest = session.user?.role === "ADMIN" ? "/admin" : "/dashboard";
    return NextResponse.redirect(new URL(dest, req.url));
  }
});

export const config = {
  matcher: [
    "/",
    "/dashboard/:path*",
    "/admin/:path*",
    "/api/:path*",
  ],
};
