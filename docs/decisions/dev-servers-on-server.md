# Dev servers on the server PC (owner, 2026-11-09)

Owner: "on future sessions for developing and everything, host the dev servers on the Server PC too to save Memory."

Status: SET UP 2026-11-09 (session 14). How to use it: "Day to day" below.

## Why

The local dev servers exhaust this machine: shop and admin `next dev` grow to about 6 GB each after a few gates, and gates
then time out (memory: dev-server-memory-growth). The server has room: measured 2026-11-09, desktop-gklhcri has 24 GB RAM
(11 GB free with live UniThrift, EngiRent and EcoCharge running), a Ryzen 5 5600GT (12 threads), 96 GB free on E:
(C: has only 13 GB free, so nothing goes on C:).

## The setup

- **A separate dev checkout** on the server: `E:\UniThrift\dev` (its own clone, its own `node_modules`, its own `.env`
  files). Never the live `E:\UniThrift\repo`, which deploys keep clean (deploy.ps1 refuses a dirty tree).
- **A separate dev database**: its own MySQL container (`unithrift-mysql-dev` on the server), seeded the same way as the
  local one. Never the live database, never a second schema inside the live MySQL.
- **Ports**: UniThrift owns 31000-31009 on this shared box. Live uses 31000-31005 (shop, API, admin, kiosk, the vision
  service in Docker). Free: 31006-31009, four ports. The dev stack needs five reachable from the dev machine: API, shop,
  admin, kiosk and MySQL (the works specs read the database directly). **Owner decision needed** (see below).
- **Started and stopped by scheduled tasks** (`UniThriftDevApi`, `UniThriftDevShop`, ...), so they are stopped by task
  name, never by process name or command line (docs/decisions/shared-server-process-safety.md).
- **Memory guard**: each Next dev server runs with `NODE_OPTIONS=--max-old-space-size=3072`, only the app being worked on
  runs, and a dev server is restarted between gates. Live services and the other two projects always come first: if free
  RAM falls under 4 GB, the dev apps are stopped.
- **Editing**: the source has to be on the server for hot reload. Either (a) a Windows share of `E:\UniThrift\dev` mapped
  on this machine, edited in place, or (b) edits made locally and pushed to the dev checkout (git push to a bare repo on
  the server, or a file sync) before each test run. (a) is simpler day to day; it needs a share created on the server.
- **Testing**: Playwright stays on this machine, pointed at the server over Tailscale (`SHOP_URL`, `ADMIN_URL`,
  `KIOSK_URL`, `API_URL`, `DATABASE_URL` env vars, which playwright.config.ts already reads), with `PW_WEB_SERVERS=` empty
  so it does not start local servers.
- QA mode (`NEXT_PUBLIC_QA_MODE=1`) and `RATE_LIMIT_DISABLED=1` are set on the dev tasks only, never on the live ones.

## Owner decision (2026-11-09): UniThrift may use 31010-31014 for dev

Answered: "Allow 31010-31014". UniThrift's range on desktop-gklhcri is now 31000-31014: 31000-31009 as before (live in
31000-31005), 31010-31014 for the dev stack. Planned use: 31010 dev API, 31011 dev shop, 31012 dev admin, 31013 dev kiosk,
31014 dev MySQL. Re-check each port is free just before binding it (a port free on 2026-11-09 may not be later).

## The question as it was asked

The dev stack needs one more port than UniThrift's range has free. Options: allow UniThrift 31010-31014 for dev (checked
free on 2026-11-09; EcoCharge uses 30010-30014, EngiRent 3000/3001/3307/5000/8001), or keep the dev database on this
machine and only the four dev servers on the server (then the dev API on the server must reach this machine's MySQL
over Tailscale, which works only while this machine is on).

## As built (2026-11-09, session 14)

| Piece | Where | Notes |
|---|---|---|
| Dev checkout | `E:\UniThrift\dev` | `git clone --no-hardlinks` of the live checkout (read only), then fed by `npm run dev:sync`. Its own `node_modules` (npm cache `E:\UniThrift\npm-cache`), its own `server\.env` and `client\kiosk\.env.local` (gitignored). |
| Dev MySQL | container `unithrift-mysql-dev`, `0.0.0.0:31014`, volume `unithrift-mysql-dev-data` | mysql:8.0, `--restart no`, `innodb_flush_log_at_trx_commit=2` + `sync_binlog=0` (dev only: commits were 1.4 s on the Docker disk, now 6 ms), loaded from a dump of the dev machine's dev DB (the rows the baselines were taken on). Docker's data disk is on C: (13 GB free); the dev data is small. Never the live `unithrift-mysql` (31005). |
| Dev API | task `UniThriftDevApi` -> `infra/server/run-dev-api.bat`, port 31010 | ts-node-dev (respawns on synced edits), `RATE_LIMIT_DISABLED=1`, `PYTHON_SERVER_URL=http://127.0.0.1:9` (no vision service in dev; 8001 on this box is EngiRent's ML). |
| Dev shop / admin / kiosk | tasks `UniThriftDevShop` / `Admin` / `Kiosk` -> `run-dev-web.bat <app> <port>`, 31011 / 31012 / 31013 | `next dev --turbopack --hostname 0.0.0.0`, `NEXT_PUBLIC_QA_MODE=1`, `API_INTERNAL_URL=http://127.0.0.1:31010` (the apps' same-origin proxy: the browser only talks to the app's origin), `NODE_OPTIONS=--max-old-space-size=3072`. `NEXT_PUBLIC_API_URL` is unset there. |
| Memory guard | task `UniThriftDevWatchdog` -> `dev-watchdog.ps1`, every minute | Restarts a dev app's task when the process on its port passes 3 GB working set (the V8 cap does not cover Turbopack's native memory); stops all dev apps when free RAM < 4 GB. Log: `E:\UniThrift\logs\dev-watchdog.log`. |
| Firewall | `firewall.ps1`, ports 31000-31014 | Public profile blocked, tailnet allowed. |
| Registration | `register-dev-tasks.ps1` | No triggers: nothing dev starts at boot. SYSTEM principal (Logon Mode checked). |

Logs: `E:\UniThrift\logs\dev-{api,shop,admin,kiosk,mysql}.log`.

## Day to day (on the dev machine)

1. `npm run dev:server -- start db api shop` (only what the task needs; `status` shows ports, memory, free RAM).
2. Edit here, then `npm run dev:sync` before every test run (the working tree, uncommitted and untracked files
   included, goes to `refs/sync/wip` in the dev checkout and is checked out there; only changed files reload).
3. Tests, PREFERRED: `npm run on-server -- npm run gate -- <item>` or `npm run on-server -- npx playwright test ...`:
   syncs, runs on the server against 127.0.0.1, and writes back every tracked file the run changed (GATE.md, review
   captures, baselines), unstaged. Playwright 1.62.1 and Chromium live in the dev checkout (browsers in
   `E:\UniThrift\pw-browsers`). Measured 2026-11-09: when Tailscale falls back to a DERP relay (hkg, ~200 ms, low
   bandwidth; "direct connection not established"), a warm `next dev` /sell took 42-72 s to load from here and a gate
   timed out in its 30 s waits; on the server the same spec ran in 1.9 min. Pixel parity: 31 of 33 pages-sell baselines
   taken on the dev machine matched on the server; the other 2 were a spec race (fixed). It also keeps Chromium's memory
   off the dev machine.
   Alternative, for a direct link only: `DEV_REMOTE=1 npx playwright test ...` (or `DEV_REMOTE=1 npm run gate -- <item>`). The config loads the
   gitignored `.env.devserver` (URLs, `DATABASE_URL` with the dev DB password, `PW_WEB_SERVERS=none`) and tells
   Chromium to treat the dev origins as secure contexts (clipboard, `crypto.randomUUID`).
   The works helper accepts exactly one non-loopback DB: the dev server's 31014.
4. `npm run dev:server -- stop shop` when done. The database and API are light and may stay up.
5. A new migration: sync, then `npm run dev:server -- restart api`; the API applies migrations on start, as live does.
6. A dependency change: `npm ci` in that package inside `E:\UniThrift\dev` with that app's task stopped.

Known gaps: the kiosk camera works specs set their own `launchOptions` (fake camera flags), which replace the
secure-origin flag; merge the two when kiosk work (E10) resumes. `npm run gate`'s typecheck and `next build`
steps still run on the dev machine (one-off processes, not long-lived servers).

## Gating faster: `gate:batch` (2026-11-09)

`npm run on-server -- npm run gate:batch -- [--with=admin] <item> <item> ...` gates several items with ONE run of the app's
full visual suite (step 7, ~16 of each gate's ~20 min), which each item's gate takes through `gate.ts --suite-from` (refused
unless it ran at the same commit with no tracked change since, other than the batch's own review/ evidence). Every other step
runs per item. Order the items so a reused item comes first (step 1 needs its passing GATE.md). On the server the suite runs
with 4 workers (`GATE_SUITE_WORKERS`), ~9 min for the shop's 674 captures; 3 gates went from ~60 to ~17 min.
Memory: during the shared suite only that app runs (`dev-app-ctl.ps1` stops the others): shop + admin + 4 Chromium workers
took free RAM to 3,957 MB and the watchdog's 4 GB floor stopped both apps mid-suite. `--with=admin` starts the apps the
per-item steps need afterwards (theming/iconography's works spec visits admin).

## Memory floor 3 GB, test browsers on the dev machine when the server PC is busy (owner, 2026-11-09)

The server PC is also someone's desktop. With Office, Edge and Discord open it had ~5.7 GB free, and the dev shop alone (~2 GB)
took it under the watchdog's 4 GB floor, so the shop was stopped every time it started. Owner's choices: (1) the floor is now
**3 GB** (`dev-watchdog.ps1`); (2) the test browsers run on the dev machine: `npm run tunneled -- <command>` opens an SSH tunnel
(localhost 3000-3003 and 3309 -> the server's 31010-31014) and runs the command here, so every page is http://localhost, the
origin the baselines were taken on (the clipboard test failed on the server's Tailscale URL even with Chromium's
insecure-origin flag). The dev servers and the dev database stay on the server. `npm run on-server` remains for when the server
PC is idle.

## The kiosk PC, and nothing dev on the dev PC (owner, 2026-11-10)

Owner: "I dont want the dev servers to be here on this pc Spread them to the kiosk pc and server pc on the next future
sessions." This supersedes the section above for the dev PC: no `next dev`, no API, no MySQL and no test browser on the dev PC,
not even for one gate. `LOCAL_APPS` and `npm run tunneled` are retired (both scripts now refuse and point here). The dev PC
keeps editing, git and ssh.

### Measured before deciding (2026-11-10, ~20:00)

| | server PC desktop-gklhcri | kiosk PC desktop-plnv8vd |
|---|---|---|
| CPU | Ryzen 5 5600GT, 6 cores / 12 threads | i3-4150, 2 cores / 4 threads |
| RAM | 24 GB, 8.3 GB free (dev MySQL + API up; someone's desktop, has fallen to ~5.7 GB) | 12 GB, 8.8 GB free |
| Disk | E: 96 GB free | C: 171 GB free |
| Already running | live UniThrift (31000-31005), EcoCharge, dev MySQL + API | the LIVE kiosk: UniThriftKioskDisplay (Edge), UniThriftBridge (+ watchdog), UniThriftCameraServer |
| Link | | to the server: direct LAN path (tailscale ping 4 ms via 192.168.1.18), dev API health in ~0.1 s |

### Decision: which app lives where

- **Server PC: dev MySQL (31014), dev API (31010), shop (31011), admin (31012).** The shop is the big one (674 visual captures,
  most gates) and needs the 12 threads; admin stays beside it because every gate's suite also runs admin's suite and shop
  works specs visit admin. As before: stopped by task name only, 3 GB watchdog cap, 3 GB free-RAM floor.
- **Kiosk PC: the dev kiosk app (31013) and every kiosk test run.** The kiosk specs need only the kiosk app, the API and the
  database (their admin steps are API calls, not the admin app), so a kiosk gate runs entirely on the kiosk PC, with the API
  and MySQL reached over the LAN. The kiosk suite is small (82 captures) and its 1080x1920 pages are what this machine is for.
  The i3 is the limit, not memory: the dev app and the tests run at **below-normal priority** so the live kiosk screen keeps
  the CPU, with 2 Playwright workers.
- The server keeps its `UniThriftDevKiosk` task registered as a fallback: `DEV_KIOSK_ON=server` puts the kiosk back there when
  the kiosk PC is away (as on 2026-11-08).

### As built on the kiosk PC

| Piece | Where | Notes |
|---|---|---|
| Node | `C:\Program Files\nodejs` | v24.13.0 (the server's version), official MSI, SHA-256 checked against nodejs.org's SHASUMS256.txt, `msiexec /qn` (winget does not work over ssh there). |
| Dev checkout | `C:\UniThrift\dev` | Its own repo, fed only by `npm run dev:sync -- kiosk` (git bundles over scp, see below). Its own `node_modules` in root, `client/kiosk`, `packages/design-system`, `server` (the works helper loads `@prisma/client` from there). Never `C:\UniThrift\bridge` or `camera_server` (live). |
| Dev kiosk | task `UniThriftDevKiosk` -> `infra/kiosk/dev/run-dev-kiosk.bat`, **127.0.0.1:31013** | SYSTEM, no trigger, Priority 7 (below normal, inherited by node). `next dev --turbopack`, QA mode, `API_INTERNAL_URL=http://100.122.239.125:31010`, V8 heap 2 GB, `client\kiosk\.env.local` = the server's (`NEXT_PUBLIC_SHOP_URL=http://localhost:3000`, what the QR baselines encode). Loopback only: nothing is exposed, no firewall change. |
| Watchdog | task `UniThriftDevWatchdog` -> `infra/kiosk/dev/dev-watchdog.ps1`, every minute | Restarts the dev kiosk past 2.5 GB working set; stops it when free RAM < 3 GB. Log `C:\UniThrift\logs\dev-watchdog.log`. |
| Start / stop / reset | `infra/kiosk/dev/dev-app.ps1` | By the exact task name and the PID on 31013 only. `reset` restarts past 1.2 GB between gate steps. The live tasks are only read (status line). |
| Browsers | `C:\UniThrift\pw-browsers` | Playwright's Chromium for the repo's Playwright version. Camera specs use Chromium's fake devices; no test opens a real camera (the live camera server holds them). |
| Registration | `infra/kiosk/dev/register-dev-tasks.ps1` | Run over ssh (ssh sessions there carry the full admin token). |

**Why bundles for the kiosk PC:** its OpenSSH login shell is cmd.exe, which keeps the single quotes git puts around the remote
path (`fatal: ''C:/UniThrift/dev'' does not appear to be a git repository`). `dev-sync` therefore writes a git bundle of
only what the kiosk's `refs/sync/wip` lacks, copies it with scp and fetches it there; `on-kiosk` brings results back the same
way. The first bundle carries the whole history (~356 MB), later ones the delta. Changing that PC's default ssh shell would
also change it for the live kiosk's maintenance scripts, so it was left alone.

### Proven (2026-11-10, session 17)

Install over ssh (npm ci in root, packages/design-system, client/kiosk, server; prisma generate; Playwright 1.62.1 Chromium; tasks
registered SYSTEM, priority 7) took 56 min on the i3 (npm ci of client/kiosk alone ~45 min, Defender scanning; at below-normal
priority the CPU stayed ~5 %). `npm run dev:server -- start kiosk`: ready, 1.0 GB, 6.7 GB free, live tasks Running. **The kiosk
visual suites (visual-kiosk + rd-kiosk-1080) passed 83/83 there against the existing baselines** (3.3 min, 2 workers): pixel
parity holds. A delta sync after that: 3.7 MB in 5 s.

Measured the same evening on the server: with someone using it, free RAM fell to ~3.0 GB and the 3 GB floor stopped the dev
admin twice mid-gate. If that keeps happening, the next move is the dev admin to the kiosk PC too (6+ GB free there), with an
`APP_HOST.admin` switch like the kiosk's.

### Day to day (replaces "Day to day" above for anything that starts a process)

1. `npm run dev:server -- start db api shop` (shop work) or `start db api kiosk` (kiosk work: the kiosk app starts on the
   kiosk PC). `status` shows both PCs.
2. Edit here. Tests only through:
   - `npm run on-server -- npm run gate -- <shop or admin item>` (or any `npx playwright test ...`), and
   - `npm run on-kiosk -- npm run gate -- <kiosk item>`.
   Both sync first (on-kiosk syncs the server too: the API runs the synced server code), set `UNITHRIFT_TEST_HOST`, and bring
   back what the run wrote. `playwright.config.ts` refuses to run without `UNITHRIFT_TEST_HOST`, and starts no webServer
   unless `PW_WEB_SERVERS` names one, so a habit cannot start anything on the dev PC.
3. `npm run dev:server -- stop kiosk` when done (always, on the kiosk PC: it is the live kiosk's machine).
4. bridge-e2e runs ON THE SERVER (`npm run on-server -- npx playwright test qa/tests/api-audit/bridge-e2e.spec.ts
   --project=api-audit`): on-server sets `PYTHON` to a dev-only venv `E:\UniThrift\venv-bridge` (Python 3.12, pyserial 3.5,
   websocket-client 1.9.2; made 2026-11-10 because the server's own Python lacks pyserial). **Never on the kiosk PC**: the
   bridge takes a one-per-machine named mutex, which the LIVE bridge there holds; a test bridge would either refuse to start or,
   worse, race the live one.
