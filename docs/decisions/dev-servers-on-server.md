# Dev servers on the server PC (owner, 2026-11-09)

Owner: "on future sessions for developing and everything, host the dev servers on the Server PC too to save Memory."

Status: DECIDED, setup pending (first task of the next session, after the owner answers the port question below).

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
