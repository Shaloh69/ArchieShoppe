# PROGRESS.md

> Live state tracker for the UniThrift redesign. `CLAUDE.md` §6: any session — a fresh
> one with zero memory of this one included — reads `CLAUDE.md`, then this file, then the
> current phase file, and resumes from **Next concrete step**. Keep it current after every
> meaningful unit of work, not just at phase boundaries.

## Current phase
Phase 1 — Design System Foundation (not started)

Branch: `redesign/phase-1-design-system` (to be created off `redesign/integration`)

## Completed phases
- [x] **Phase 0 — Baseline Audit.** All 41 checklist items done, both reports committed,
      merged to `redesign/integration`. 170 automated checks passing (157 API + 8 WebSocket
      + 2 rate-limit + 3 smoke).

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

### §0.0b Local/staging DB — DONE
- [x] MySQL 8.0.46 in Docker on port 3309 (`infra/dev/docker-compose.dev.yml`)
- [x] Schema created with `prisma db push` — there is no `prisma/migrations/`, so the
      phase file's `migrate deploy` could not work; matched what `startup.ts` really does
- [x] `server/.env` repointed at local; production Aiven URL preserved in
      `server/.env.aiven-production.bak` (gitignored, verified)
- [x] Production seed run, plus a new deterministic dev-fixture seed
      (`server/prisma/seed-dev-fixtures.ts`) — 21 users, 70 items, 58 orders, 17 refunds
- [x] API confirmed booting against it; both crons start; `/api/health` ok

### §0.1 Repo & dependency audit — DONE
- [x] Structure walked; drift recorded below
- [x] `npm audit` on all four Node services; every HIGH fixed (see security section)
- [x] `.env.example` now exists AND is tracked for all six services

### §0.2 Full API audit — DONE
- [x] 62 real endpoints inventoried from the code (not from Analyzation.md)
- [x] Table-driven suite: 157 checks, all passing
- [x] Rate limiting verified separately (20/15min on /api/auth/*, not the documented 5)
- [x] Webhook HMAC: unsigned, malformed, forged, and wrong-body payloads all rejected
- [x] Hold-release cron integration test — confirms the chain and two real gaps
- [x] 28 documented-but-absent endpoints asserted absent

### §0.3 WebSocket audit — DONE
- [x] All three paths audited (/ws/esp, /ws/admin, /ws/camera — the doc lists two)
- [x] CRITICAL privilege escalation on /ws/admin found and FIXED (see security section)
- [x] Message vocabulary compared against Analyzation.md §6 — wrong in both directions
- [x] 8 WS tests passing
### §0.4 Server/infra audit (Render) — NOT STARTED
### §0.5 Target server PC audit (`desktop-gklhcri`) — partially done
- [x] `tailscale status` — `desktop-gklhcri` ONLINE at `100.122.239.125`
- [ ] SSH in and record OS/Node/Python/MySQL/disk/RAM/always-on
### §0.6 ESP32 / camera hardware audit — NOT STARTED

## SECURITY FINDINGS — all fixed unless stated (CLAUDE.md §7.3)

1. **CRITICAL — privilege escalation on `/ws/admin`. FIXED (commit c89c9ff).**
   The handler verified the JWT was valid but never checked `role === 'ADMIN'`, and
   `adminHandler.ts` does no authorisation of its own. Any authenticated BUYER could open
   the admin socket and send `UNLOCK_SLOT` / `LOCK_SLOT` / `REBOOT_ESP` /
   `TEST_SOLENOID_UNLOCK` — i.e. open any physical locker holding someone else's property.
   **The fix is in the repo but NOT deployed to Render.** Production is still exposed
   until this branch reaches the live API.

2. **OPEN, scheduled to Phase 6 — `/ws/esp` has no authentication at all.**
   deviceId is attacker-chosen; connecting as `Kiosk-1` also evicts the real board from
   `espConnections`, a DoS against the locker hardware. Closing it needs a coordinated
   firmware change (present a shared secret, as `/ws/camera` already does). Phase 6 is
   already reflashing the ESP32 and moving hardware traffic onto Tailscale only, which is
   the structural mitigation. Pinned by a test that asserts the current exposure.

3. **Timing-unsafe secret comparisons. FIXED.** PayMongo webhook HMAC (§0.2) and the
   `/ws/camera` shared secret (§0.3) both used `!==`. Now `crypto.timingSafeEqual`.

4. **Dependency CVEs. FIXED.** Server: `ws` HIGH (memory disclosure + DoS — the library
   carrying the locker-control sockets), `axios` HIGH, `form-data` HIGH, `node-cron`
   moderate. Server is now at 0 vulnerabilities. Clients: `next` 15.5.9 -> 15.5.24,
   `nanoid`, `sharp`. Remaining per client: 1 HIGH `postcss` + 1 moderate `next`, fixable
   only by a Next 16 major upgrade — deliberately deferred, rationale in the audit report.

5. **Concurrent-login failure. FIXED.** Not a vulnerability but an auth availability bug:
   5 of 6 simultaneous logins for one account returned 409, because refresh-token JWTs
   were byte-identical within a second and collided on a unique index.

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

## Non-security bugs found, deliberately NOT fixed (§0.2 says file, don't fix)

- **Locker slots leak on every completed sale.** `releaseExpiredHolds()` never returns the
  slot to EMPTY, and nothing else does either — `subscriptionExpiry.ts` is the only code
  path in the repo that sets EMPTY. With six physical slots, each auto-completed order
  permanently consumes one until the seller's subscription lapses (up to 90 days).
  Confirmed by measurement in `server/tests/holdRelease.integration.ts`, not inferred.
- **No AuditLog row on auto-completion**, though Analyzation.md §9 documents one.
- **`PATCH /users/me` field-whitelists instead of validating** — a malformed email
  returns 200 and is silently ignored rather than rejected.
- **Payout formula is `amount/(1+feeRate)`**, a buyer-pays-fee model: a ₱500 order pays
  the seller ₱462.96. Analyzation.md §8 documents `amount * 0.90`. The doc is wrong.

## Next concrete step
Phase 0 §0.4 — audit the current Render/Aiven setup (what is still deployed, Aiven size
vs. the 5GB ceiling, and the image-storage reality now that uploads are on Supabase
rather than Render's /tmp). Then §0.5 (`ssh transfer@desktop-gklhcri`, record OS/Node/
Python/Docker/disk/RAM) and §0.6 (ESP32 firmware + the undocumented camera_server).
Then write `docs/reports/phase-0-audit-report.md` and `docs/reports/phase-0-api-audit.md`
and close the phase.
