# Phase 0 — Baseline Audit Report

**Date:** 2026-08-29
**Branch:** `redesign/phase-0-audit`
**Companion:** [`phase-0-api-audit.md`](./phase-0-api-audit.md) — the endpoint-by-endpoint table

This is the baseline every later phase's "did we break anything" comparison measures
against. It is also, unavoidably, a correction notice: `Analyzation.md` describes a system
meaningfully different from the one in this repository, and three of the eight phase files
were planned against that description.

---

## 0. The five things that change the plan

1. **There are three deployed front-end apps, not one.** Resolved with the owner before
   work started — [`docs/decisions/client-app-topology.md`](../decisions/client-app-topology.md).
2. **The production backend no longer exists.** The Aiven database, the Supabase storage
   bucket, and the Render Python CV service are all gone. Phase 6 is a **fresh deployment**,
   not a migration (§4).
3. **`Analyzation.md` §5 documents 28 endpoints that do not exist**, including four of the
   five report endpoints `ADMIN-METRICS.md` told us not to rebuild (see companion report).
4. **A critical privilege escalation on `/ws/admin`** let any logged-in buyer open any
   physical locker. Fixed (companion report §4.1).
5. **Locker slots are never freed after a completed sale.** Six sales exhaust the fleet.
   Filed, not fixed (companion report §6.1).

---

## 1. §0.0 — Playwright, installed first

Done and committed on its own (`24ddd43`) before any other work, as the phase file requires.

- Root-level install, not per-app: three deployed Next.js apps have to be booted and
  screenshotted by one suite. `FOLDER-STRUCTURE.md` updated to match.
- `playwright.config.ts` redirects `snapshotDir` → `design/baselines`, `outputDir` →
  `design/screenshots/test-runs`, HTML reporter → `design/qa-report`, so Playwright's own
  defaults never coexist with the documented layout.
- Projects: `shop-desktop` (1440×900), `admin-desktop` (1440×900), `kiosk`
  (1080×1920 **placeholder** — see §6.3), `api-audit`, `api-ratelimit`.
- `qa/tests/smoke.spec.ts` passing 3/3; screenshots captured **and reviewed** (§7).
- `npm run screenshot -- <url> [path]` available from here on, waiting for network-idle
  and `document.fonts.ready`.
- `NEXT_PUBLIC_QA_MODE` wired through all three apps via `lib/qa-mode.ts` →
  `data-qa-mode` on `<html>` → a CSS animation freeze. Phase 1's `<AnimatedBackground />`
  only has to read the flag; Phase 5 never has to touch Playwright config.

## 2. §0.0b — Local database

- MySQL 8.0.46 in Docker, port **3309** (3306/3307/3308 were already taken on this machine
  by other projects — checked, not assumed).
  Reproducible via `infra/dev/docker-compose.dev.yml`.
- **The phase file's `prisma migrate deploy` cannot work**: there is no
  `prisma/migrations/` directory at all. `server/src/startup.ts` syncs schema with
  `prisma db push --accept-data-loss` on every boot. Used `db push` to match reality.
- `server/.env` pointed at production Aiven; repointed at local, with the original
  preserved in `server/.env.aiven-production.bak` (gitignored, verified).
- A new deterministic fixture seed (`server/prisma/seed-dev-fixtures.ts`) builds 21 users,
  70 items, 58 orders, 17 refunds, 21 captures, 90 locker events, 60 payments, 9 cashouts,
  reviews, wishlists and 120 audit rows — shaped so that **every** metric in
  `ADMIN-METRICS.md` has something real to report on. Byte-identical across runs
  (verified by hashing), which is what Phase 5's diffs will need.
- Fixed a real seed bug: only 2 of the 5 subscription plans were created, so three plans
  were selectable in the shop UI but absent from the database.

### 2.1 Risk: `prisma db push --accept-data-loss` runs on every production boot

`startup.ts` executes this unconditionally at startup, with a 5×15s retry loop. `db push`
reconciles the database to the schema **without migrations**, and `--accept-data-loss`
suppresses the prompt that would otherwise stop a destructive reconciliation. Any schema
drift — a column renamed in `schema.prisma`, a field removed — silently drops the
corresponding production data on the next restart, with no migration history to audit or
roll back.

**FIXED at the start of Phase 2.** With the owner confirming the database is being created
from scratch, there is no legacy state to reconcile against a baseline — so the baseline
simply *is* the schema. `prisma/migrations/00000000000000_init/` now captures all 17 models
unchanged, and `startup.ts` runs `prisma migrate deploy`, which applies only versioned
migrations and refuses to run against a drifted database rather than "fixing" it. Verified
end to end against a genuinely empty database. This is what `Analyzation.md` §13 always
claimed happened. See `docs/decisions/schema-from-scratch.md`.

## 3. §0.1 — Repo & dependency audit

### 3.1 Structure drift from `Analyzation.md` §16

| Documented | Actual |
|---|---|
| one app at `client/web` | `client/shop`, `client/admin`, `client/kiosk` deployed; `client/web` is a dead monolith still named `next-app-template` |
| 13 Prisma models | **17** — adds `CashoutRequest`, `PlatformConfig`, `Wishlist`, `Review` |
| 9 route files | **13** — adds `cashouts`, `config`, `reviews`, `wishlist` |
| `server/src/jobs/holdRelease.ts` | `server/src/cron/` — `holdRelease.ts` **and** an undocumented `subscriptionExpiry.ts` |
| no camera service | **`camera_server/`** exists (Python + OpenCV) and appears nowhere in §16 |
| `prisma/migrations/` implied by §13 | does not exist |
| kiosk uses browser `getUserMedia` | replaced by `camera_server` over `/ws/camera` (§6.2) |

### 3.2 Dependency vulnerabilities — all HIGH fixed

Detail in the companion report §4.4. **Server is now at 0 vulnerabilities**, typechecks
clean, and boots with both crons running. Clients went 4 HIGH each → 1 HIGH + 1 moderate,
the remainder deferred with rationale.

### 3.3 `.env.example` files were never tracked

`.gitignore`'s `.env.*` and `*.env` patterns swallowed every one of them, so a fresh clone
had **no record of which environment variables any service needs**. Added `!.env.example`
negations and committed all six (three pre-existing, three new for the client apps).
Verified real `.env` files and the new `.bak` remain ignored, and that every committed
example contains placeholders only.

### 3.4 Lint is disabled at build time

All three client apps set `eslint: { ignoreDuringBuilds: true }`. Noted, not changed —
turning it on mid-redesign would surface a backlog unrelated to this work. Worth revisiting
in Phase 7.

### 3.5 Pages still render from mock data

`client/shop/lib/unithrift-mocks.ts` is imported by `shop/browse`, `shop/sell` and
`kiosk/buy/browse`. Phase 2 §2.0 step 4 requires real API data on every rebuilt page; these
three are where that work actually bites.

## 4. §0.4 — Current hosting: the production backend is gone

Probed 2026-08-29. This is the most consequential infrastructure finding.

| Service | State |
|---|---|
| `unithrift-shop.onrender.com` | **alive** (307 → `/browse`) |
| `unithrift-admin.onrender.com` | **alive** (200 once warm, ~43s cold start) |
| `unithrift-kiosk.onrender.com` | **alive** (307 → `/welcome`) |
| `unithrift-api.onrender.com` | **no response after 300s** — cannot start |
| `unithrift-classify.onrender.com` | **deleted** — Render returns `x-render-routing: no-server` |
| `unithrift.onrender.com` (old monolith) | no response |
| Aiven MySQL | **deleted** — hostname returns NXDOMAIN |
| Supabase storage | **deleted** — project hostname returns NXDOMAIN |

DNS was verified as working (`aivencloud.com` and `supabase.co` both resolve; only the
specific instance hostnames do not), so these are genuine deletions, not a local resolver
fault. The API's failure to start is consistent: it retries the vanished database 5×15s at
boot and then cannot proceed.

**Net: production UniThrift is non-functional.** Three front-ends load and every API call
behind them fails.

### 4.1 What this changes

- **Phase 6 is a fresh deployment, not a migration.** §6.2's `mysqldump` export/import and
  §6.2's image migration have nothing to operate on.
- **`00-START-HERE.md`'s "back up the Aiven DB before Phase 6" is moot** — there is nothing
  to back up. The `/tmp/uploads` ghost-image audit the phase file asks for is also moot:
  uploads had already moved to Supabase, and that bucket is gone too.
- **`CLAUDE.md` §2's production-safety rule is now trivially satisfied** — there is no
  production database left to touch by accident.
- **The §4.1 security fix is not live**, but neither is the vulnerable service. It becomes
  exposed again the moment the API is redeployed on old code.
- The UptimeRobot keep-alive the phase file asks about is pinging a dead URL if it is still
  running. Worth switching off; it costs nothing but noise.

**RESOLVED 2026-08-29: the teardown was deliberate.** The owner confirmed it and directed
that the new self-hosted database be created from scratch — no restore, no migration. That
also unblocked the fix recommended in §2.1: `prisma/migrations/` now holds a real baseline
and `startup.ts` runs `migrate deploy` instead of `db push --accept-data-loss`. See
`docs/decisions/schema-from-scratch.md`.

## 5. §0.5 — Target server `desktop-gklhcri`

Reachable and usable. `ssh transfer@100.122.239.125` works with key auth, no password.

| | |
|---|---|
| Tailscale | `100.122.239.125`, online |
| OS | Windows 11 Pro 10.0.26200 |
| RAM | 23.9 GB |
| Disks | C: 21.3 GB free (**tight**) · D: 640.9 GB free · E: 67.2 GB free |
| Node | v24.13.0 |
| Python | 3.12.9 |
| Docker | CLI 29.6.2 — **daemon NOT running** |
| cloudflared | **2026.3.0, already installed** |
| MySQL | `mysqld` running natively on **3306** (EcoCharge's) |
| Ports in use | 2179, 3306, 5040, 5357, 6463, 7680, 20241-20245, 30011-30014, 33060 |
| Ports in use | 2179, 3306, 5040, 5357, 6463, 7680, 20241-20245, 30011-30014, 33060 **at the time of this scan** — see the correction in §5.1a |

### 5.1a CORRECTION (2026-09-13): that port scan was misleading

The original scan concluded "80, 3000, 3001, 3002, 3003, 8000 — all clear for UniThrift".
**That was wrong.** It was taken on 2026-08-29 while EngiRent's stack happened to be down.

`desktop-gklhcri` hosts **three** thesis projects, not two. Re-measured on the live server
2026-09-13 with everything up:

| Owner | Ports |
|---|---|
| **EngiRent** | 3000 web · 3001 admin · **5000 API** · 8001 ML · 3307 MySQL |
| **EcoCharge** | 20241-20245 · 30010-30014 |
| Windows / MySQL | 2179 · 3306 · 5040 · 5357 · 7680 · 13306 · 33060 |

So 3000, 3001 and 8001 — three of the six ports the original scan declared free — are
owned by EngiRent and were merely idle.

**The general lesson, which matters more than the specific ports:** on a shared box, a port
scan tells you who is *running*, not who *owns* what. EngiRent's stack goes down often
enough that its project keeps a "stack down workflow" note. Check the other projects'
configs before claiming a port.

**UniThrift is allocated 31000-31004**, deliberately outside all three existing ranges
rather than squeezed into a gap that only looked free.

### 5.1 The machine already hosts EcoCharge

Scheduled tasks present: `EcoChargeAPI`, `EcoChargeAIServer`, `EcoChargeAdminConsole`,
`EcoChargeKioskWeb`, `EcoChargeMySQLUp`, `EcoChargeTrain`, `EcoChargeTunnelAdmin`,
`EcoChargeTunnelAI`. Application data lives under `D:\EcoCharge\`.

Consequences for Phase 6:

- **Port 3306 is taken.** UniThrift's MySQL must not publish there. Since only the `api`
  container needs it, it can stay unpublished on the Docker network entirely.
- **Deploy to `D:\UniThrift\`**, not `C:` — C: has 21 GB free and this stack plus a
  database and media will not sit comfortably in that.
- **cloudflared is already installed**, so Phase 6 §6.3's install step is a no-op.

### 5.2 Phase 6 will need an architecture decision: Docker vs. the established pattern

`phases/PHASE-6-infrastructure-selfhost.md` specifies Docker Compose with `nginx` and
`cloudflared` as containers, and a `.sh` webhook-updater script. This host is **Windows**,
its Docker daemon is **not running**, and Docker Desktop on Windows wants an interactive
user session — which is a poor fit for a machine that must survive unattended reboots.

The proven pattern on this exact box (from the EcoCharge deployment) is native processes
launched by `.bat` files registered as Scheduled Tasks with `/RU SYSTEM /RL HIGHEST`; a
bare `Start-Process` over SSH dies with the session, and neither NSSM nor PM2 is installed.

Not decided here — it is a Phase 6 decision, and `CLAUDE.md` §7.5 says to make a reasoned
choice, document it in `docs/decisions/`, and keep going. Flagged now so Phase 6 starts
from reality rather than from the phase file's Linux assumptions.

### 5.3 The kiosk PC — identified 2026-09-13 (after this report was first written)

`desktop-plnv8vd` at **`100.127.67.64`**, Windows, Tailscale account
`albertarche11@gmail.com`. Confirmed by the owner. Reachable at 5ms over a direct path, so
it shares a LAN with the dev machine rather than relaying.

**Neither SSH (22) nor RDP (3389) is open**, so it cannot be driven remotely yet. Phase 4
§4.4 and Phase 6 §6.1 both need that. Enabling OpenSSH Server is interactive
(`CLAUDE.md` §7.1); on Windows, in an elevated PowerShell on that machine:

```powershell
Add-WindowsCapability -Online -Name OpenSSH.Server~~~~0.0.1.0
Start-Service sshd
Set-Service -Name sshd -StartupType Automatic
```

SSH rather than RDP: Claude Code can drive the former and not the latter.

Everything else about the box is still unknown — local account name, whether Node/Python/
git are installed, USB camera enumeration order, whether an ESP32 is attached. The sibling
EcoCharge kiosk had none of node/git/PlatformIO and only a Windows Store python stub, so
this one gets the same §0.5-style audit rather than any assumption.

## 6. §0.6 — Hardware and camera layer

### 6.1 ESP32 firmware

**GPIO map matches `Analyzation.md` §11 exactly** — relays 4/5/16/17/18/19, doors
32/33/34/35/36/39. That part of the documentation is accurate.

Everything around it has drifted:

- **The project is PlatformIO** (`platformio.ini`, `src/main.cpp`, `include/`), not the
  flat `.ino` + headers layout §16 shows.
- **There are two copies of every header.** The root-level `config.h`, `door_sensor.h`,
  `relay_control.h`, `ws_client.h` and `unithrift_kiosk.ino` are stale duplicates of the
  real ones in `include/` and `src/`, and they **disagree**: root `config.h` has
  `WS_HOST "your-server.onrender.com"` and `WS_RECONNECT_DELAY_MS 5000`; `include/config.h`
  has `unithrift-api.onrender.com` and `10000`. Editing the wrong one is a trap that will
  cost someone an afternoon. Recommend deleting the root copies in Phase 6.
- **WiFi credentials are provisioned via a WiFiManager captive portal into NVS**, not
  hardcoded — good news the documentation omits. The board can be re-pointed at a new
  network without a reflash.
- **Heartbeat is 15s**, not the documented 25s. Server pings at 30s and terminates on a
  missed pong, so the margin is comfortable — this resolves the question Phase 7 §7.1 asks.
- **There is no exponential backoff.** §11 documents 5s→10s→20s→60s; the firmware retries
  on a fixed 10s interval. No backoff state machine exists.

**Hardware gap — S-05 and S-06 have no working door sensors.** `platformio.ini` sets
`-DDOOR_SKIP_FLOATING` with the comment *"skip GPIO 36/39 (no pull-up resistors yet)"*, and
`include/door_sensor.h` compiles those two inputs out. GPIO 34–39 are input-only with no
internal pull-ups, so they need the external 10 kΩ resistors §11 describes — which have not
been fitted.

**Two of the six lockers cannot detect whether their door is open or closed.** Any Phase 3
or Phase 4 UI that waits on a door-state event will hang forever on those slots. This needs
either the resistors fitted or an explicit per-slot capability flag in the UI.

### 6.2 The camera layer is not what §12 describes

§12 documents browser `getUserMedia()` on the kiosk PC with a hardcoded
`SLOT_CAMERA_MAP` constant. Reality:

- A standalone Python **`camera_server`** service (`camera_manager.py`, `main.py`) uses
  OpenCV `cv2.VideoCapture(idx, cv2.CAP_DSHOW)`, connects out to the API over
  **`/ws/camera?key=<shared secret>`**, and returns base64 JPEG frames on demand.
- `CAP_DSHOW` is DirectShow — **Windows-only**. This constrains the kiosk PC's OS.
- The slot→camera mapping is **already a database column** (`LockerSlot.cameraIndex`) with
  admin endpoints (`GET`/`PATCH /api/lockers/camera-assignments`).

**This substantially reduces Phase 4 §4.4's scope, and changes what remains.** "Make camera
mapping per-device config rather than a hardcoded constant" is mostly already done — but it
is per-*slot*, not per-*device*. With a second kiosk PC, both machines would still share one
`cameraIndex` per slot, which is exactly the collision §4.4 is worried about. The remaining
work is narrower and more specific than the phase file assumes: key the mapping by device.

The ESP32 `deviceId` is still hardcoded to `Kiosk-1` in `include/config.h`, so §4.4's
device-registry item stands as written.

## 7. §0.0 — What the three apps look like today

Screenshots captured and reviewed, not merely taken.

- **shop** — Shopee-orange (`#ee4d2d`) on cream, with a mobile-first bottom tab bar
  stretched full width at 1440px. Content area completely empty, with no empty state.
- **admin** — cool blue-grey; `/overview` hangs on a bare spinner **forever** when the API
  is unreachable. No timeout, no error fallback. Exactly the failure Phase 3 §3.1 forbids.
- **kiosk** — dark navy, two large orange BUY/SELL buttons. Touch sizing is reasonable; it
  is not an attract loop (no rotating content, no ads, no "tap to start").

Three apps, three unrelated visual languages, none of them beige. This is the strongest
argument for Phase 1 shipping tokens as **one shared package** rather than three
`theme.css` copies that would drift apart before Phase 3 ends.

Two defects worth carrying into Phase 2/3 as concrete work items: the admin infinite
spinner, and shop's mobile-only navigation at desktop widths.

---

## 8. Phase 0 checklist status

| Section | Status |
|---|---|
| §0.0 Playwright installed, configured, smoke-tested, committed separately | done |
| §0.0b Local DB stood up, app confirmed running against it | done |
| §0.1 Repo/dependency audit, `.env.example` per service | done |
| §0.2 Full API audit — 157 checks passing | done |
| §0.3 WebSocket audit — 8 checks passing | done |
| §0.4 Render/Aiven audit | done — backend found deleted |
| §0.5 `desktop-gklhcri` audit | done |
| §0.6 ESP32 / camera audit | done |
| Security findings fixed immediately | done — see companion §4 |
| Both reports committed | this file + companion |

## 9. Recommended follow-ups, in priority order

1. **Deploy the `/ws/admin` role fix** before the API service is ever brought back up.
2. **Fix the slot leak** (companion §6.1). Six completed sales exhaust the fleet, and there
   is no reconcile endpoint to recover without a manual database edit.
3. **Fit the pull-up resistors on GPIO 36/39**, or make S-05/S-06's missing door sensing
   explicit in the UI. Two of six lockers are currently blind.
4. ~~Replace `db push --accept-data-loss` on startup with a real migration.~~ **Done** at
   the start of Phase 2 (§2.1).
5. **Delete the duplicate ESP32 headers** at `esp32/unithrift_kiosk/*.h` (§6.1).
6. **Decide the payout model** — the code and the documentation describe different business
   arrangements (companion §6.4).
7. **Update `Analyzation.md`.** Phase 7 §7.5 requires this anyway; the gap is much wider
   than that phase assumes and is worth chipping at as each phase touches its area.
