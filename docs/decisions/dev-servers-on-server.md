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
