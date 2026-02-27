import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

  // Edge Runtime (Middleware) – minimales Sampling
  tracesSampleRate: 0.1,

  enabled: process.env.NODE_ENV === "production",

  debug: false,
});
