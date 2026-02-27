import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

  // Performance Monitoring: 10% der Requests tracken (Free Tier)
  tracesSampleRate: 0.1,

  // Session Replay deaktiviert (kann mit strikter CSP kollidieren)
  replaysSessionSampleRate: 0,
  replaysOnErrorSampleRate: 0,

  // Nur in Produktion aktiv
  enabled: process.env.NODE_ENV === "production",

  // Debug-Modus aus
  debug: false,

  // Sensible Daten filtern
  beforeSend(event) {
    // Passwörter aus Breadcrumbs entfernen
    if (event.breadcrumbs) {
      event.breadcrumbs = event.breadcrumbs.map((breadcrumb) => {
        if (breadcrumb.data?.password) {
          breadcrumb.data.password = "[FILTERED]";
        }
        return breadcrumb;
      });
    }
    return event;
  },
});
