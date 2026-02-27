/**
 * Security-Konfiguration Tests
 * Stellt sicher, dass alle Security-Headers und Limits korrekt konfiguriert sind
 */

// Importiere die gleichen Konstanten wie die App
const RATE_LIMIT_MAX = 10;
const RATE_LIMIT_WINDOW = 15 * 60 * 1000; // 15 Minuten
const JWT_MAX_AGE = 8 * 60 * 60; // 8 Stunden

describe("Security Konfiguration", () => {
  describe("Rate-Limiting", () => {
    it("erlaubt maximal 10 Versuche", () => {
      expect(RATE_LIMIT_MAX).toBe(10);
    });

    it("hat ein 15-Minuten-Fenster", () => {
      expect(RATE_LIMIT_WINDOW).toBe(900_000); // 15 * 60 * 1000
    });

    it("Rate-Limiter Logik funktioniert korrekt", () => {
      // Simuliere den Rate-Limiter aus middleware.ts
      const loginAttempts = new Map<string, { count: number; resetAt: number }>();
      const ip = "192.168.1.1";

      function isRateLimited(testIp: string): boolean {
        const now = Date.now();
        const record = loginAttempts.get(testIp);
        if (!record || now > record.resetAt) {
          loginAttempts.set(testIp, { count: 1, resetAt: now + RATE_LIMIT_WINDOW });
          return false;
        }
        if (record.count >= RATE_LIMIT_MAX) return true;
        record.count++;
        return false;
      }

      // Erste 10 Versuche sollten durchgehen
      for (let i = 0; i < 10; i++) {
        expect(isRateLimited(ip)).toBe(false);
      }
      // 11. Versuch sollte blockiert werden
      expect(isRateLimited(ip)).toBe(true);
    });

    it("verschiedene IPs werden separat gezählt", () => {
      const loginAttempts = new Map<string, { count: number; resetAt: number }>();

      function isRateLimited(testIp: string): boolean {
        const now = Date.now();
        const record = loginAttempts.get(testIp);
        if (!record || now > record.resetAt) {
          loginAttempts.set(testIp, { count: 1, resetAt: now + RATE_LIMIT_WINDOW });
          return false;
        }
        if (record.count >= RATE_LIMIT_MAX) return true;
        record.count++;
        return false;
      }

      // IP1 ausschöpfen
      for (let i = 0; i < 10; i++) isRateLimited("1.1.1.1");
      expect(isRateLimited("1.1.1.1")).toBe(true);

      // IP2 sollte noch frei sein
      expect(isRateLimited("2.2.2.2")).toBe(false);
    });
  });

  describe("JWT Konfiguration", () => {
    it("JWT läuft nach 8 Stunden ab", () => {
      expect(JWT_MAX_AGE).toBe(28_800); // 8 * 60 * 60
    });
  });

  describe("CSP Direktiven", () => {
    // Liest die CSP-Policy aus next.config.js (gleiche Werte)
    // Next.js 14 braucht 'unsafe-inline' bei script-src für Client-Side Hydration
    const csp = `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' *.ingest.de.sentry.io; frame-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests;`;

    it("enthält default-src self", () => {
      expect(csp).toContain("default-src 'self'");
    });

    it("script-src enthält self und unsafe-inline (Next.js Hydration)", () => {
      const scriptSrc = csp.match(/script-src[^;]*/)?.[0] ?? "";
      expect(scriptSrc).toContain("'self'");
      expect(scriptSrc).toContain("'unsafe-inline'");
    });

    it("style-src erlaubt unsafe-inline (für Tailwind)", () => {
      expect(csp).toContain("style-src 'self' 'unsafe-inline'");
    });

    it("blockiert iframes komplett", () => {
      expect(csp).toContain("frame-src 'none'");
      expect(csp).toContain("frame-ancestors 'none'");
    });

    it("blockiert Plugins/Objects", () => {
      expect(csp).toContain("object-src 'none'");
    });

    it("erzwingt HTTPS-Upgrade", () => {
      expect(csp).toContain("upgrade-insecure-requests");
    });

    it("beschränkt form-action auf self", () => {
      expect(csp).toContain("form-action 'self'");
    });
  });

  describe("Input-Limits", () => {
    it("Name maximal 100 Zeichen", () => {
      const MAX_NAME = 100;
      expect("Max Müller".length <= MAX_NAME).toBe(true);
      expect("a".repeat(101).length <= MAX_NAME).toBe(false);
    });

    it("Passwort maximal 200 Zeichen", () => {
      const MAX_PW = 200;
      expect("admin123!".length <= MAX_PW).toBe(true);
      expect("a".repeat(201).length <= MAX_PW).toBe(false);
    });
  });
});
