/** @type {import('next').NextConfig} */
const { withSentryConfig } = require("@sentry/nextjs");

// Content-Security-Policy:
// Next.js 14 braucht 'unsafe-inline' bei script-src für Client-Side Hydration.
// Ohne das blockiert der Browser Next.js Inline-Scripts → React-State geht verloren.
// Für maximalen XSS-Schutz wäre Nonce-basierte CSP nötig (Middleware-Lösung, TODO).
const ContentSecurityPolicy = `
  default-src 'self';
  script-src 'self' 'unsafe-inline';
  style-src 'self' 'unsafe-inline';
  img-src 'self' data: blob:;
  font-src 'self';
  connect-src 'self' *.ingest.de.sentry.io;
  frame-src 'none';
  object-src 'none';
  base-uri 'self';
  form-action 'self';
  frame-ancestors 'none';
  upgrade-insecure-requests;
`.replace(/\n/g, "");

const securityHeaders = [
  // CSP: Kontrolliert welche Ressourcen der Browser laden darf
  {
    key: "Content-Security-Policy",
    value: ContentSecurityPolicy,
  },
  // Verhindert Clickjacking (Einbettung in iframes)
  { key: "X-Frame-Options", value: "DENY" },
  // Verhindert MIME-Type-Sniffing
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Begrenzt Referrer-Informationen
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Deaktiviert unbenötigte Browser-Features
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
  // HSTS: Erzwingt HTTPS für 2 Jahre (nur Produktion relevant)
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  // Verhindert XSS in älteren Browsern
  { key: "X-XSS-Protection", value: "1; mode=block" },
  // DNS-Prefetch erlauben für Performance
  { key: "X-DNS-Prefetch-Control", value: "on" },
];

const nextConfig = {
  // Unterdrückt den pre-existing @types/node Parsing-Fehler im CI/Vercel-Build
  typescript: {
    ignoreBuildErrors: true,
  },
  experimental: {
    serverComponentsExternalPackages: ["@prisma/client", "bcryptjs"],
  },
  async headers() {
    return [
      {
        // Security Headers auf alle Routen anwenden
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

module.exports = withSentryConfig(nextConfig, {
  // Keine Telemetrie, leises Build-Logging
  silent: true,
  telemetry: false,

  // Source Maps nur an Sentry senden, nicht öffentlich machen
  hideSourceMaps: true,

  // Auto-Instrumentation für API-Routes deaktiviert (vermeidet Build-Konflikte)
  autoInstrumentServerFunctions: false,
  autoInstrumentMiddleware: false,
});
