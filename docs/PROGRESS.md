# PROGRESS.md

> Live state tracker for the UniThrift redesign. `CLAUDE.md` §6: any session — a fresh
> one with zero memory of this one included — reads `CLAUDE.md`, then this file, then the
> current phase file, and resumes from **Next concrete step**. Keep it current after every
> meaningful unit of work, not just at phase boundaries.

## Current phase
Phase 0 — Baseline Audit (in progress)

Branch: `redesign/phase-0-audit`

## Completed phases
_None yet._

## Current phase checklist status

### §0.0 Playwright — DONE (committed on its own, per the phase file's last §0.0 item)
- [x] Folder scaffold created: `docs/`, `docs/reports/`, `docs/decisions/`,
      `design/templates/`, `design/baselines/`, `design/screenshots/`, `design/qa-report/`
- [x] `docs/PROGRESS.md` created (this file)
- [x] `@playwright/test` installed — **at the repo root, not in one app**. There are three
      deployed Next.js apps; the suite must boot all of them. See
      `docs/decisions/client-app-topology.md`
- [x] `npx playwright install --with-deps chromium` — Playwright 1.62.1
- [x] `playwright.config.ts` with `webServer` (3 apps), `snapshotDir: design/baselines`,
      `outputDir: design/screenshots/test-runs`, HTML reporter → `design/qa-report`,
      and projects `shop-desktop` / `admin-desktop` / `kiosk` (1080×1920 PLACEHOLDER) /
      `api-audit`
- [x] `.gitignore`: `design/screenshots/` + `design/qa-report/` ignored;
      `design/templates/` + `design/baselines/` confirmed NOT ignored (`git check-ignore`)
- [x] `qa/tests/smoke.spec.ts` — **run and passing, 3/3**, screenshots captured and
      visually reviewed
- [x] `npm run screenshot -- <url> [path]` (`qa/scripts/screenshot.ts`)
- [x] `NEXT_PUBLIC_QA_MODE` read by all three apps (`lib/qa-mode.ts` → `data-qa-mode` on
      `<html>` → CSS animation freeze in `styles/globals.css`)
- [x] Committed on its own before 0.1–0.6

### §0.0b Local/staging DB — NOT STARTED
### §0.1 Repo & dependency audit — partially done (drift findings recorded below)
### §0.2 Full API audit — NOT STARTED
### §0.3 WebSocket audit — NOT STARTED
### §0.4 Server/infra audit (Render) — NOT STARTED
### §0.5 Target server PC audit (`desktop-gklhcri`) — partially done
- [x] `tailscale status` — `desktop-gklhcri` ONLINE at `100.122.239.125`
- [ ] SSH in and record OS/Node/Python/MySQL/disk/RAM/always-on
### §0.6 ESP32 / camera hardware audit — NOT STARTED

## Known blockers / waiting on human
_None._ One decision was taken to the human before Phase 0 began (three-app topology,
`docs/decisions/client-app-topology.md`) and is now resolved. Nothing is currently blocked.

Two things to be aware of but NOT blocking:
- **No PayMongo API key.** The owner does not have one. Phase 6 §6.4's webhook-updater is
  built to read it from env and no-op loudly when absent; the admin System Status card
  makes the manual dashboard edit a copy-paste. Not a blocker.
- **`desktop-gklhcri` is a Windows box already running EcoCharge.** Phase 6 assumes Linux
  + Docker Compose + `.sh` scripts. Real access: `ssh transfer@desktop-gklhcri`,
  PowerShell shell, apps under `D:\EcoCharge\`, services registered as Scheduled Tasks
  with `/RU SYSTEM /RL HIGHEST` (a bare `Start-Process` over SSH dies with the session).
  Phase 6 will be adapted; §0.5 confirms what's actually installed first.

## Decisions made this session worth remembering
- **The redesign targets `client/shop` + `client/admin` + `client/kiosk`**, the three apps
  `render.yaml` deploys — NOT `client/web`, which every phase file assumed and which is
  deployed by nothing. Confirmed with the owner. Phase 2's route checklist and
  `FOLDER-STRUCTURE.md` rewritten to match. `docs/decisions/client-app-topology.md`
- **Playwright lives at the repo root** with a root `package.json`, since it spans three
  apps. `FOLDER-STRUCTURE.md` updated.
- **Dev ports deconflicted**: shop 3000, API 3001, admin 3002, kiosk 3003. All three apps
  previously shipped `next dev --port 3001`, colliding with each other and with the API.

## Repo-vs-docs drift found so far (CLAUDE.md §8 — the repo wins)
1. **Three deployed Next.js apps, not one.** See above.
2. **17 Prisma models, not the 13 in `Analyzation.md` §4.** New: `CashoutRequest`,
   `PlatformConfig`, `Wishlist`, `Review` — with `routes/cashouts.ts`, `config.ts`,
   `reviews.ts`, `wishlist.ts` to match. `ADMIN-METRICS.md` was derived from the 13-table
   summary and has genuine gaps because of it.
3. **No Prisma migrations exist at all.** `server/src/startup.ts` runs
   `npx prisma db push --accept-data-loss` on every boot. Phase 0 §0.0b's
   `npx prisma migrate deploy` cannot work as written. **Flagged as a data-integrity
   risk** — auto-running `--accept-data-loss` against production on every restart can
   silently drop columns on drift. To be written up in the audit report.
4. **Images are on Supabase Storage, not `/tmp/uploads`.** `render.yaml` sets
   `SUPABASE_BUCKET=unithriftMedia`; `@supabase/supabase-js` is a server dependency.
   Phase 0 §0.4's ghost-image audit and Phase 6's image migration change substantially.
5. **`server/src/cron/`, not `src/jobs/`** — `holdRelease.ts` plus an undocumented
   `subscriptionExpiry.ts`.
6. **`camera_server/` exists** (Python) and appears nowhere in `Analyzation.md` §16.
   Cameras may not be pure browser `getUserMedia` any more — §0.6 must confirm.
7. **`/admin/audit` already exists**, so `ADMIN-METRICS.md` §2.7's proposed
   `/admin/activity` page is a redesign, not a new build.
8. **`client/kiosk` already has a `KioskIdleGuard` component** — Phase 4 §4.1's idle
   timeout may be partly built; check before rebuilding it.
9. **All three apps set `eslint.ignoreDuringBuilds: true`** — lint is not enforced at
   build time anywhere.
10. **No `.env.example` for any of the three client apps** (server, python_server and
    camera_server each have one). Phase 0 §0.1 requires one per service.

## Visual baseline of what exists today (reviewed, not just captured)
- **shop** — Shopee-orange (`#ee4d2d`) on cream, mobile-first bottom tab bar rendered
  full-width at 1440px (a real responsive defect, Phase 2 §2.2). Content area completely
  empty with no empty state.
- **admin** — cool blue-gray, and `/overview` hangs on a bare spinner forever when the API
  is down: no timeout, no error fallback. Exactly the defect Phase 3 §3.1 forbids.
- **kiosk** — dark navy with two large orange BUY/SELL buttons. Touch sizing is fine;
  it is not an attract loop (no rotating content, no ads, no "tap to start").
- Net: three apps, three unrelated visual languages, none of them beige. This is why
  Phase 1's tokens ship as one shared package rather than three copies.

## Next concrete step
Phase 0 §0.0b — stand up local MySQL in Docker (Docker 28.5.1 confirmed present on this
dev machine), point `server/.env` and the three client apps' `.env.local` at it, and
confirm all four services boot against it. Note that schema creation must use
`npx prisma db push` (there is no `prisma/migrations/` directory), then run
`server/src/db/seed.ts`. Everything through Phase 5 runs against this DB; Phase 6 is the
first phase authorized to touch production.
