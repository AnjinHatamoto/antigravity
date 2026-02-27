# PZ Zeiterfassung – Claude Code Projektkontext

> Diese Datei wird von Claude Code automatisch in jeder Session geladen.
> Detailliertes Projektgedächtnis: `/Users/andreasenns/.claude/projects/-Users-andreasenns-AiSpace/memory/MEMORY.md`

## Projekt-Kurzübersicht
**Promotion Zone Zeiterfassung** – internes Zeiterfassungs-Tool für Mitarbeiter.

- **GitHub:** https://github.com/AnjinHatamoto/promotion-zone-timetracker
- **Live:** https://promotion-zone-timetracker.vercel.app
- **Lokal:** `/Users/andreasenns/AiSpace/promotion-zone-timetracker`

## Tech Stack
- Next.js 14 + TypeScript + Tailwind CSS
- Prisma 5.22 + Neon PostgreSQL (`plain-moon-22956843`, US, 8 Mitarbeiter)
- NextAuth.js v5 beta (JWT, Credentials)
- Sentry Error Monitoring (`@sentry/nextjs`)
- Vercel (Auto-Deploy via GitHub)

## Workflow
Nach jeder Änderung: `git add ... && git commit && git push origin main` → Vercel deployt automatisch.

## Login-Flow (wichtig!)
```
signIn("credentials", { redirect: false })
→ window.location.href = "/"        ← NICHT /dashboard oder /admin!
→ Middleware liest Cookie → /admin (ADMIN) oder /dashboard (EMPLOYEE)
→ SSR lädt Daten frisch aus Prisma
```

## Admin-Sidebar Architektur (Final Fix, Commit 76ff265)
- Mitarbeiter kommen **ausschließlich aus SSR** (`admin/page.tsx` → Prisma direkt)
- **KEIN** Server Action im `useEffect` (Anti-Pattern auf Vercel/NextAuth v5)
- Neon-Kaltstart-Fallback: Auto-Reload nach 3s + "Jetzt neu laden"-Button
- `export const dynamic = "force-dynamic"` auf `/admin` und `/dashboard`

## Wichtige Dateipfade
- Auth: `src/auth.ts`
- Middleware (Route-Schutz + Rate-Limit): `src/middleware.ts`
- Admin SSR: `src/app/admin/page.tsx`
- Admin Client: `src/app/admin/AdminClient.tsx`
- Server Action (nicht mehr in useEffect!): `src/app/admin/actions.ts`
- DB-Hilfsfunktionen: `src/lib/db.ts`, `src/lib/utils.ts`, `src/lib/activity.ts`
- API-Routes: `src/app/api/`
- **Design System:** `src/components/ui/` (Button, Input, Select, Modal, Card, Badge, Alert)
- **Tests:** `src/__tests__/` (Unit) + `e2e/` (Playwright)
- **CI/CD:** `.github/workflows/ci.yml` + `.github/workflows/security.yml`
- **Sentry:** `sentry.*.config.ts` + `src/instrumentation.ts` + `src/app/global-error.tsx`

## Rollen
- `ADMIN` → `/admin`
- `EMPLOYEE` → `/dashboard`

## Neon
- Prod-Projekt-ID: `plain-moon-22956843`
- Dev-Branch-ID: `br-curly-math-aepylkwx`
- Für riskante Schema-Änderungen immer den Dev-Branch nutzen!

## Sicherheit (Commits be7ff3c + 11f452a)
- **Content-Security-Policy** in `next.config.js`: `script-src 'self' 'unsafe-inline'`, `style-src 'self' 'unsafe-inline'`, `frame-src 'none'`, `object-src 'none'`
- HTTP Security Headers: X-Frame-Options DENY, HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy
- Rate-Limit 10 Versuche / 15 Min auf Login, Passwort-Änderung & Admin-Reset in `middleware.ts`
- Middleware schützt alle `/api/*`-Routen (Auth-Check) + `/api/admin/*` (ADMIN-Rolle)
- JWT maxAge 8h in `auth.ts`
- Passwort min. 8 Zeichen (API + UI)
- Input-Validierung: Notizen ≤ 500 Zeichen, Typ-Whitelist

## Testing & Quality
- `npm test` → 56 Unit-Tests (utils, API-Validierung, Security, UI-Komponenten)
- `npm run test:e2e` → Playwright E2E (Auth-Flow, Admin-Sidebar Regression, Security Headers)
- `npm run test:coverage` → Coverage-Report
- GitHub Actions CI läuft automatisch bei Push + PR

## Design System
```tsx
import { Button, Input, Modal, Card, Badge, Alert, Select } from "@/components/ui";
```
- Button: `primary | secondary | danger | success | warning | ghost`
- Badge: `blue | green | amber | rose | purple | orange | neutral`
- Alert: `error | warning | info | success` (mit optionalem `onDismiss`)
- Modal: Sizes `sm | md | lg`, ESC-close, Backdrop-click

## Seed-Zugangsdaten
- ⚠️ Siehe `prisma/seed.ts` – Zugangsdaten nicht im Klartext speichern.
- Passwort-Mindestlänge: 8 Zeichen
