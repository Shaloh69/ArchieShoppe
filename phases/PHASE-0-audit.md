# PHASE 0 — Baseline Audit (System, API, Server)

**Goal:** know exactly what exists and what actually works before redesigning anything.
No design or infra change happens until this phase's audit report exists and is committed.

## 0.0 Install Playwright NOW — before any other work in this project

Playwright is not a Phase 5 thing. It gets installed and wired up in this very first
session so every phase from here on — Phase 1 through Phase 7 — can take a real
screenshot of real running pages at any time, not just at the end. Do this before 0.1.
Folder/naming conventions here follow `FOLDER-STRUCTURE.md` exactly — read that file
first if you haven't already.

- [x] Create `docs/`, `docs/reports/`, `docs/decisions/`, `design/templates/`,
      `design/baselines/`, `design/screenshots/`, `design/qa-report/` per
      `FOLDER-STRUCTURE.md` — these are the only locations documentation and screenshots
      ever get written to for the rest of this project
- [x] Create `docs/PROGRESS.md` using the exact structure specified in
      `FOLDER-STRUCTURE.md` §2, with "Current phase: Phase 0 — Audit (in progress)" —
      this file is what lets later sessions resume without you re-briefing them; keep it
      updated from this point forward, not just at phase boundaries
- [x] `cd client/web && npm install -D @playwright/test`
- [x] `npx playwright install --with-deps chromium` (add firefox/webkit only if this
      project later needs true cross-browser checks — for a kiosk running one fixed
      browser, Chromium alone is sufficient for now)
- [x] Create `playwright.config.ts` with:
      - a `webServer` block that boots the dev/build server automatically so
        `npx playwright test` works without a human manually starting the app first
      - `snapshotDir` explicitly set to `../design/baselines` (this is what makes
        Playwright's own `toHaveScreenshot()` mechanism use the committed baseline folder
        directly, rather than its own default location — see `FOLDER-STRUCTURE.md` §1)
      - `outputDir` set to `../design/screenshots/test-runs`
      - HTML `reporter` output directed to `../design/qa-report`
      - two viewport projects: `desktop-1440` (1440×900) and `kiosk` (fill in the real
        kiosk screen resolution once confirmed in §0.5 below — use 1080×1920 portrait as
        a placeholder until then)
- [x] Add `design/screenshots/` and `design/qa-report/` to `.gitignore`; confirm
      `design/templates/` and `design/baselines/` are NOT gitignored (they're committed —
      `FOLDER-STRUCTURE.md` §1)
- [x] Add a tiny smoke spec, `tests/smoke.spec.ts`, that just visits `/` and calls
      `page.screenshot({ path: '../design/screenshots/smoke.png' })` — run it now to
      prove the whole pipeline (install → config → boot → screenshot) actually works end
      to end before relying on it for anything else
- [x] Add `npm run screenshot -- <url> <output-path>` as a reusable script
      (`scripts/screenshot.ts` per `FOLDER-STRUCTURE.md`, a thin wrapper around
      Playwright's `page.goto` + `page.screenshot`, defaulting output into
      `design/screenshots/<today's date>/`) — this is what you'll reach for constantly
      from Phase 1 onward to check "does this actually look like what I just built," not
      just in the formal Phase 5 regression suite
- [x] Confirm `NEXT_PUBLIC_QA_MODE` env var is read by the app (even as a no-op stub for
      now — Phase 1's `<AnimatedBackground />` will hook into it later to freeze motion
      for deterministic screenshots; wiring the env var through now means Phase 1 doesn't
      have to touch Playwright config at all)
- [x] Commit this Playwright setup on its own, before touching anything else in 0.1–0.6,
      so it's unambiguously available for the rest of the project from this point forward

## 0.0b Local/staging database — set up before any redesign work touches data

Per `CLAUDE.md` §2, phases 0 through 5 must never run against the real production Aiven
MySQL instance.
- [x] Stand up a local MySQL via Docker (or your infra tool of choice) on your dev
      machine
- [x] Run `npx prisma migrate deploy` against it, then the existing seed script
      (`Analyzation.md` §13) to populate realistic-but-fake data — 6 locker slots, a
      handful of demo items/orders/users
- [x] Point `client/web` and `server`'s local `.env` at this local DB; confirm the app
      boots against it before moving on
- [x] Note in `docs/PROGRESS.md` that all subsequent phases through Phase 5 run against
      this local DB, and that Phase 6 is the first phase authorized to touch production

## 0.1 Repo & dependency audit
- [x] Walk `client/`, `server/`, `python_server/`, `camera_server/`, `esp32/unithrift_kiosk/`
      and confirm the structure still matches `Analyzation.md` §16 — note any drift.
- [x] `npm ls` / `pip freeze` in each service, record actual installed versions vs. what's
      declared, flag anything outdated or vulnerable (`npm audit`, `pip-audit`).
- [x] Confirm `.env.example` exists and is current for every service; confirm real
      `.env` files are gitignored (never commit secrets — `CLAUDE.md` §1.5).

## 0.2 Full API audit (every endpoint in `Analyzation.md` §5)
Build `server/tests/api-audit/` with one automated check per endpoint using Playwright's
`request` fixture (or Newman against a Postman collection if you prefer — pick one and
be consistent). For each endpoint, verify:
- [x] Correct status code for: valid request, missing auth, wrong role, malformed body
      (Zod validation should reject cleanly, not 500)
- [x] Response shape matches what the client actually consumes (grep `client/` for each
      call site, diff against actual response)
- [x] Rate limiting on `/api/auth/*` actually triggers at 5 req/15min as documented
- [x] `/api/webhooks/paymongo` correctly rejects an unsigned/bad-HMAC payload
- [x] Auto-hold-release cron job (`server/src/jobs/holdRelease.ts`) — write an integration
      test that fast-forwards a fake `holdEndsAt` and confirms the full effect chain:
      order → COMPLETED, wallet credited at 90%, item → SOLD, slot → EMPTY, audit log
      written, `ORDER_COMPLETED` broadcast fires
- [x] Produce `docs/reports/phase-0-api-audit.md` — a table of every endpoint, its test
      status, and any bugs found (file bugs as GitHub issues, don't silently fix business
      logic in this phase — that's out of scope for a redesign project unless it's a
      security issue, which gets fixed immediately regardless of phase)

## 0.3 WebSocket audit
- [x] Test `/ws/esp` and `/ws/admin` connect/reconnect/backoff behavior against the state
      machine documented in `Analyzation.md` §11 (5s→10s→20s→60s backoff)
- [x] Confirm every message type in `Analyzation.md` §6 has a corresponding handler in
      `server/src/ws/` — flag any documented-but-unimplemented or implemented-but-
      undocumented message types

## 0.4 Server/infra audit (current Render setup)
- [x] Confirm which services are actually still on Render vs. already moved
- [x] Check Aiven MySQL current size/row counts against the 5GB free tier ceiling
- [x] Audit `/tmp/uploads` — since Render's ephemeral filesystem wipes on redeploy
      (`Analyzation.md` §15), determine how many `items.imageUrl` / `camera_captures.imagePath`
      rows point to files that no longer exist. This number matters directly for Phase 6
      (image migration) — you need to know what's actually recoverable vs. what has to be
      re-uploaded/backfilled as broken-image placeholders.
- [x] Confirm UptimeRobot (or whatever keep-alive is active) — note it, it becomes
      irrelevant after Phase 6 but shouldn't be silently left running against a dead URL.

## 0.5 Target server PC audit (`desktop-gklhcri`)
- [x] From your dev machine: `tailscale ping desktop-gklhcri` and `tailscale status` —
      confirm reachability and note the Tailscale IP (100.x.x.x)
- [x] SSH into it (set this up now if not already — this is how Claude Code should drive
      later infra work, not manual RDP clicking)
- [x] Record actual installed versions: OS, Node, Python, MySQL/MariaDB (or decide it'll
      run in Docker — see Phase 6), available disk space, RAM, whether it's always-on or
      sleeps
- [x] Confirm outbound network access for `cloudflared` (needs outbound 443, no inbound
      port-forwarding required — that's the whole point of the tunnel)

## 0.6 ESP32 / camera hardware audit
- [x] Confirm current firmware in `esp32/unithrift_kiosk/` still matches the GPIO map and
      state machine in `Analyzation.md` §11 exactly — this hardware layer is NOT being
      redesigned, only re-pointed at a new server URL in Phase 6
- [x] Note current physical kiosk PC's camera enumeration order (`Analyzation.md` §12) —
      this is fragile (hardcoded `cam[index]`) and worth flagging as a known limitation
      that gets worse once a second Kiosk PC exists (Phase 4/6) — different PC, different
      USB enumeration order, camera map must become per-device config, not a global
      constant

## Deliverable
`docs/reports/phase-0-audit-report.md` summarizing all of the above, plus
`docs/reports/phase-0-api-audit.md` (the endpoint table). Commit both. This is the
baseline every later phase's "did we break anything" comparison is measured against.

## Definition of done
- [x] Playwright installed, configured per `FOLDER-STRUCTURE.md` (snapshotDir, outputDir,
      reporter output all redirected into `design/`), folder structure created, smoke
      screenshot taken and committed (§0.0) — this must be true before any other phase's
      checklist can start being worked, since every later phase assumes it's already there
- [x] Local/staging database stood up and the app confirmed running against it (§0.0b)
- [x] `docs/PROGRESS.md` created and current, marking Phase 0 complete and Phase 1 as
      the next concrete step
- [x] Every other checkbox above is checked
- [x] Both report files exist and are committed
- [x] Any security-relevant finding (not just cosmetic) has been fixed immediately,
      not deferred


---

## Completion note — 2026-08-29

Phase 0 complete. Deliverables: `docs/reports/phase-0-audit-report.md` and
`docs/reports/phase-0-api-audit.md`, both committed. Suite: 157 API checks + 8 WebSocket
checks + 2 rate-limit checks + 3 smoke checks, all passing.

Where reality forced a deviation from this file's instructions (`CLAUDE.md` §8 — the repo
wins, flag the conflict, update the phase file, proceed):

- **§0.0 Playwright lives at the repo root, not in `client/web`.** There are three deployed
  apps; one suite has to boot all of them. `FOLDER-STRUCTURE.md` updated to match. See
  `docs/decisions/client-app-topology.md`.
- **§0.0b used `prisma db push`, not `prisma migrate deploy`.** There is no
  `prisma/migrations/` directory in this repo, so `migrate deploy` has nothing to apply.
  `server/src/startup.ts` uses `db push --accept-data-loss` on every boot — the audit
  report flags that as a data-integrity risk to resolve before Phase 6.
- **§0.2 bugs are filed in `docs/reports/phase-0-api-audit.md` §6, not as GitHub issues.**
  `gh` is not authenticated on this machine and `gh auth login` is an interactive step
  (`CLAUDE.md` §7.1). The bugs are recorded durably and in detail; if you want them as
  GitHub issues, run `gh auth login` and say so, and they can be filed from the report.
- **§0.4's `/tmp/uploads` ghost-image audit was not applicable.** Uploads had already moved
  to Supabase Storage, and that project has since been deleted along with the Aiven
  database — see the audit report §4. There is no production image set to audit.
- **§0.5's "decide if it'll run in Docker" is deferred to Phase 6, deliberately.** The
  target host is Windows with its Docker daemon not running, and the proven pattern on that
  exact machine is Scheduled Tasks rather than Compose. `CLAUDE.md` §7.5 says to make a
  reasoned choice and document it; that choice belongs in Phase 6 with the rest of the
  infra work, not pre-empted here.
- **§0.6's kiosk camera-enumeration note describes `camera_server`, not browser
  `getUserMedia`.** The architecture changed and `Analyzation.md` §12 was never updated.
  The physical kiosk PC was not reachable to enumerate its cameras directly.

Two items in this phase's own framing turned out to be **wrong assumptions rather than
tasks**, and are corrected in the reports: `Analyzation.md` §5's endpoint list (28
documented endpoints do not exist) and §6's WebSocket vocabulary (two of three paths
documented, message types wrong in both directions).
