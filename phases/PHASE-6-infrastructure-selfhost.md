# PHASE 6 — Self-Hosting on `desktop-gklhcri` via Tailscale + Cloudflare Quick Tunnel

**Goal:** move Next.js app, Node/Express API + WebSocket server, Python FastAPI CV
service, MySQL database, and all uploaded images off Render/Aiven and onto your own
server PC (`desktop-gklhcri`), reachable over Tailscale for admin/hardware traffic and
over a Cloudflare **Quick Tunnel** for public-facing web/buyer traffic — without opening
any inbound ports on your home/campus network, and without the `cloudflared tunnel
login` interactive step.

**What Quick Tunnel actually is, and the real tradeoff of choosing it (confirmed against
Cloudflare's own docs/blog — read this before building anything):** `cloudflared tunnel
--url http://localhost:PORT` requires no Cloudflare account, no login, and no DNS setup
— it hands you one random hostname like `https://some-random-words.trycloudflare.com`
pointing at exactly one local port. That's the whole feature. The real tradeoffs, stated
plainly:
- **One hostname, one local service, per tunnel process.** Named Tunnels support
  multiple custom hostnames via ingress rules (`shop.yourdomain.com`,
  `api.yourdomain.com`, etc.) — Quick Tunnel does not. This phase solves that by putting
  one reverse proxy in front of everything (§6.3) so a single Quick Tunnel is enough.
- **The hostname changes whenever the `cloudflared` process restarts** (redeploy, host
  reboot, crash) — it does NOT change just because time passes while the process keeps
  running, but you cannot assume it's permanent either. Cloudflare's own tooling
  explicitly warns Quick Tunnels have no uptime guarantee and recommends a Named Tunnel
  for production. You're choosing Quick Tunnel anyway to skip the login step — this
  phase builds real handling for the hostname-churn consequence (§6.4) rather than
  papering over it.
- **No custom domain.** If you later want `shop.yourdomain.com` instead of a random
  `trycloudflare.com` subdomain, that's a Named Tunnel — a clearly separated future
  upgrade noted at the end of this file, not required now.

**Known-risk acknowledgment (per your own request to proceed anyway):** routing a
database-backed production app through a residential/campus connection, a single PC, and
now a tunnel type Cloudflare itself doesn't guarantee uptime on, means real operational
exposure. This phase includes hardening, backups, and hostname-churn handling — it does
not turn a home PC + Quick Tunnel into a redundant, SLA-backed cloud region. Go in with
that understood, same as before.

## 6.1 Tailscale topology
- [ ] Confirm `desktop-gklhcri` shows in `tailscale status` as online, note its
      `100.x.y.z` Tailscale IP — this IP is stable and does NOT change on restart, unlike
      the Quick Tunnel hostname, which is exactly why it's used for anything that can't
      tolerate a changing address (§6.4)
- [~] Your dev machine and (later, per Phase 4) the second Kiosk PC join the same
      Tailscale tailnet — use Tailscale ACLs (Admin console → Access Controls) to scope
      what each device can reach: the Kiosk PC should only need to reach the API server's
      port and nothing else on the tailnet (principle of least access, this is a public-
      facing physical device — treat it as semi-trusted, not fully trusted). Authorizing
      a new device on the tailnet is itself an interactive step (approve it in the
      Tailscale admin console) — this is the one unavoidable human-click moment left in
      this phase now that Quick Tunnel removed the Cloudflare login step.
- [x] SSH key-based access from dev machine to `desktop-gklhcri` over its Tailscale IP —
      confirm this works before doing anything else in this phase, since Claude Code will
      drive most of this remotely over that connection
- [ ] **Decide the traffic split now, it drives everything below:** public/buyer/admin
      web traffic goes out through the Quick Tunnel (§6.3); the ESP32 kiosk hardware and
      any kiosk-PC-to-server traffic goes over the stable Tailscale IP directly and NEVER
      through the public tunnel. Locker-control traffic has no business traversing the
      public internet edge when a private, stable, already-encrypted path exists — this
      is a security improvement over the original plan, not just a hostname-churn
      workaround.

## 6.1b The server is SHARED — three projects, one box (added 2026-09-13)

`desktop-gklhcri` already hosts **EngiRent** and **EcoCharge**. The owner has asked that
UniThrift copy EngiRent's hosting pattern on the same machine. That is workable — both
projects have run there for months — but it constrains this phase in ways the original
plan did not account for.

**Access is already solved. `ssh transfer@desktop-gklhcri`** — key-based, no password,
plain SSH over the tailnet. No Tailscale auth key, no `tailscale ssh`. The remote shell is
PowerShell. Same account all three projects use. Verify with
`ssh transfer@desktop-gklhcri 'hostname'`.

**Port allocation — this is the part that bites.** Measured on the live server 2026-09-13:

| Owner | Ports |
|---|---|
| EngiRent | 3000 web · 3001 admin · **5000 API** · 8001 ML · 3307 MySQL |
| EcoCharge | 20241-20245 · 30010-30014 |
| Windows / MySQL | 2179 · 3306 · 5040 · 5357 · 7680 · 13306 · 33060 |

Phase 0 §0.5 originally reported 3000/3001/8000 as free. They are not — that scan was taken
while EngiRent's stack was down, and it goes down often. Corrected in
`docs/reports/phase-0-audit-report.md` §5.1a. **A port scan on this box tells you who is
running, not who owns what.**

- [ ] UniThrift uses the **31000-31004** block, outside all three existing ranges:
      `31000` web (shop) · `31001` api · `31002` admin · `31003` kiosk · `31004` classify
- [ ] MySQL is **not published on the host at all** — only the `api` service needs it, over
      the internal Docker network. 3306, 3307 and 13306 are all already taken anyway.
- [ ] nginx binds the tunnel-facing port inside the compose network, not a host port that
      could collide

**Deploy constraints inherited from EngiRent, learned there rather than here:**

- Deploys are a **manual file copy over SSH, not `git pull`** — EngiRent's server tree has
  diverged from its repo. Decide deliberately whether UniThrift accepts the same drift or
  deploys from a clean checkout; drift is what made EngiRent's `tsconfig.json` fix fail on
  the server after passing locally.
- **Auto-mode refuses `scp` upload, base64-for-transfer, and writing a `.ps1`** over SSH,
  and the refusal broadens with repeated attempts. `scp` *download* and single short
  commands pass. Plan the file-transfer step around that rather than discovering it
  mid-cutover.
- Persistent processes need **Task Scheduler with `/RU SYSTEM /RL HIGHEST`**, not
  `Start-Process` — see §6.6 and the EcoCharge precedent. A bare `Start-Process` over SSH
  dies with the session.

**Kiosk screens are PORTRAIT 1080x1920.** EngiRent's kiosk stylesheets carry a landscape
"safety net" media query that renders a layout the kiosk never shows; capturing at 1920x1080
produced a convincing lie and 12 screenshots had to be redone there. UniThrift's Playwright
kiosk project is already 1080x1920 — keep it, and never capture kiosk routes in landscape.

## 6.2 Server PC service layout
Docker Compose on `desktop-gklhcri` — one `docker-compose.yml` with services: `web`
(Next.js), `api` (Node/Express+WS), `classify` (Python FastAPI), `mysql`, `nginx`
(new — see §6.3), and `cloudflared`.
> **REVISED — there is no data to migrate.** The Aiven database and the Supabase storage
> bucket were deliberately torn down (confirmed with the owner), and the owner has directed
> that the schema be created from scratch on the new host. The `mysqldump` export/import and
> image-migration steps this section used to specify are removed rather than left as
> instructions that cannot be followed. See `docs/decisions/schema-from-scratch.md`.

- [ ] `mysql` service with a named Docker volume (not a bind mount you'll forget to back
      up). Do NOT publish it on the host — port 3306 is already taken by EcoCharge's own
      mysqld (Phase 0 §0.5), and only the `api` service needs to reach it, over the
      internal Docker network
- [ ] Create the schema from scratch: `npx prisma migrate deploy` against the empty
      database. This applies the baseline in `prisma/migrations/` — a real, versioned
      history, replacing the `db push --accept-data-loss`-on-every-boot that Phase 0
      flagged as the largest data-integrity risk in the system. Already verified end to
      end against a genuinely empty database
- [ ] Run the production seed (`npm run db:seed`): 6 locker slots, 5 subscription plans,
      platform config, the admin account. Do **not** run `db:seed:fixtures` — that is
      dev-only demo data, and it refuses to run against a non-local host anyway
- [ ] Uploads start empty. Point `UPLOAD_DIR` at a persistent local volume on the D: drive
      (the server is Windows and C: has only ~21 GB free — Phase 0 §0.5) mounted into the
      `api` container. This permanently fixes the ephemeral-storage problem noted in
      `Analyzation.md` §15, since it is no longer Render's `/tmp`
- [ ] Decide what replaces Supabase Storage for item images. The `@supabase/supabase-js`
      client and the `SUPABASE_*` env vars are still wired into the server, and the project
      they pointed at no longer exists — so either provision a new bucket or switch uploads
      to the local volume above. Not deciding is not an option: image upload fails at
      runtime either way
- [ ] `api` (Node) talks to `classify` (Python) over the internal Docker network
      (`http://classify:8000`) directly — this never goes through nginx or the tunnel,
      it's service-to-service on a private Docker bridge network, so it's unaffected by
      anything in §6.3/§6.4

## 6.3 One reverse proxy + one Quick Tunnel
Because Quick Tunnel exposes exactly one local port, `nginx` becomes the single front
door that fans out to `web`, `api`, and the WebSocket endpoints by path — then exactly
one `cloudflared tunnel --url http://nginx:80` covers the whole public surface.

- [ ] Add an `nginx` service, config routing by path prefix on port 80:
  ```nginx
  # infra/nginx/default.conf
  server {
    listen 80;

    location /api/ {
      proxy_pass http://api:3001;
      proxy_set_header Host $host;
      proxy_set_header X-Real-IP $remote_addr;
    }

    location /ws/ {
      proxy_pass http://api:3001;
      proxy_http_version 1.1;
      proxy_set_header Upgrade $http_upgrade;
      proxy_set_header Connection "upgrade";
      proxy_read_timeout 3600s;   # WebSocket connections are long-lived, don't let
                                  # nginx's default timeout kill them
    }

    location / {
      proxy_pass http://web:3000;
      proxy_set_header Host $host;
      proxy_set_header X-Real-IP $remote_addr;
    }
  }
  ```
- [ ] Install `cloudflared` on `desktop-gklhcri` (or run it as its own Compose service on
      the same Docker network as `nginx` — recommended, keeps everything in one
      `docker compose up`)
- [ ] Run it pointed at nginx, not at any individual service directly:
      `cloudflared tunnel --url http://nginx:80`
  — **no login, no `tunnel create`, no DNS step.** This is the entire setup.
- [ ] Set the container's restart policy to `unless-stopped` so the process — and
      therefore its assigned hostname — stays as stable as the host allows; this doesn't
      eliminate hostname churn (§6.4 handles that regardless) but it does minimize how
      often it happens
- [ ] Confirm WebSocket upgrade actually works through nginx → Quick Tunnel for
      `/ws/admin` (the admin browser's WS connection) — verify explicitly with a real
      browser DevTools check, don't assume; this is the one thing most likely to silently
      break during this migration
- [ ] Remember: `/ws/esp` (the ESP32's WebSocket connection) is intentionally NOT routed
      through this path at all — per §6.1, hardware connects to the API server directly
      over its Tailscale IP (`ws://100.x.y.z:3001/ws/esp`), never through nginx or the
      tunnel. Confirm the `api` service's port is reachable on the Tailscale interface
      (not just inside the Docker network) for this to work — bind it to the host's
      Tailscale IP specifically, not `0.0.0.0`, so it isn't also exposed on the LAN/WAN
      interfaces unnecessarily.

## 6.4 Handling the Quick Tunnel hostname — the part that actually needs engineering

Two real problems follow from "the public hostname can change on restart," and both get
solved properly here rather than left as a caveat:

- [ ] **Client-side API/WS calls must never be baked in at build time.** `NEXT_PUBLIC_*`
      env vars are inlined into the JS bundle at `next build` — a value baked in today is
      wrong the next time `cloudflared` restarts with a new hostname, even without a
      redeploy. Fix: the client derives its own origin at runtime from
      `window.location.origin` for both API calls (`fetch(`${window.location.origin}/api/...`)`,
      which can just be a relative path `/api/...` since nginx already same-origins
      everything) and WebSocket connections (`new WebSocket(`wss://${window.location.host}/ws/admin`)`).
      Audit `client/web/lib/api-client.ts` and `client/web/hooks/use-ws.ts`
      (`Analyzation.md` §16) — if either currently reads a build-time
      `NEXT_PUBLIC_API_URL`/`NEXT_PUBLIC_WS_URL`, change them to derive from
      `window.location` instead. This is a real, necessary code change, not optional
      Phase 6 config.
> **PAYMENTS RULING — 2026-09-19, owner instruction: "Change paymongo to a manual approve
> as of now."** Wallet top-ups are paid by GCash and approved by an admin in `/top-ups`
> (`docs/decisions/manual-payments.md`). Nothing calls into this server from PayMongo, so
> the webhook-URL problem below is **dormant, not solved**: the webhook route refuses every
> call while `PAYMENT_MODE=MANUAL`. It comes back, unchanged, the day `PAYMENT_MODE=PAYMONGO`
> is set. Same shape as EngiRent's 2026-09-06 ruling, which dissolved the same items there.

- [ ] **Capture the current Quick Tunnel hostname into a file the stack can read.** A small
      script (or `cloudflared` entrypoint step) that reads the hostname from `cloudflared`'s
      own startup log line (`INF | https://xxxx.trycloudflare.com |`) and writes it to a
      shared file the `api` container reads. Runs on every `cloudflared` (re)start, not by
      hand. The System Status card below reads this file.
- *DORMANT under the payments ruling — re-arm if `PAYMENT_MODE=PAYMONGO`:* extend that
      script to call PayMongo's API and re-register the webhook URL as
      `https://<current-hostname>/api/webhooks/paymongo` on every restart. PayMongo is an
      external service calling *into* the server, so it cannot derive the hostname itself.
- [x] **The real GCash account users send top-ups to.** Provided by the owner 2026-09-22
      and set in the local dev `.env` (`PAYMENT_MANUAL_ACCOUNT_NAME`,
      `PAYMENT_MANUAL_ACCOUNT_NUMBER`) — never written into this repo. Verified live:
      `GET /api/wallet/payment-options` (after an API restart, since dotenv only loads
      at boot) returns the real name and number. Copying the same two values into
      `desktop-gklhcri`'s own `.env` is ordinary Phase 6 deployment work once that phase
      starts, not a remaining blocker.
- [ ] **Manual top-up verified on the self-hosted server, end to end:** a real small GCash
      transfer quoting its `UT-` reference, approved in the admin `/top-ups` queue over the
      public tunnel, credits the wallet exactly once and shows "Added to wallet" in the shop.
- [ ] **Surface the current public URL somewhere a human can find it without SSHing in.**
      Add a small "System Status" card to `/admin` (a genuinely useful, explicitly-scoped
      addition per `CLAUDE.md` §2) showing the currently active public URL, read from the
      same shared file the hostname-capture script writes. This is the practical answer to
      "wait, what's the URL right now" after any restart.
- [ ] Test the whole chain once, deliberately: manually restart the `cloudflared`
      container, confirm (a) it gets a new hostname, (b) the hostname file updates, and
      (c) the admin panel's System Status card shows the new URL.
      *(Unblocked 2026-09-19 by the payments ruling: this used to also require PayMongo's
      dashboard to show the new webhook URL and a real test webhook to succeed, which
      needed a PayMongo key nobody has. Those two steps return with `PAYMENT_MODE=PAYMONGO`.)*

## 6.5 Environment variable / config updates (everywhere a Render URL was hardcoded)
- [ ] Remove `NEXT_PUBLIC_API_URL` / `NEXT_PUBLIC_WS_URL` as build-time envs entirely —
      replaced by runtime `window.location` derivation, §6.4
- [ ] `PYTHON_SERVER_URL` on the Node API → `http://classify:8000` (internal Docker
      network hostname, stable, unrelated to the public tunnel — §6.2)
- [ ] ESP32 firmware `config.h` WebSocket target → `desktop-gklhcri`'s Tailscale IP
      (`ws://100.x.y.z:3001/ws/esp`) — this is now a **stable value that doesn't change
      when the tunnel restarts**, since hardware never touches the tunnel at all (§6.1).
      Reflash once during this migration; it should not need touching again for
      tunnel-related reasons afterward.
- [ ] `CLIENT_URL` (CORS) on the Node API → since nginx makes web+api same-origin for
      browser traffic, CORS for browser calls mostly falls away; explicitly allow the
      Tailscale-IP origin for any direct internal admin access that bypasses nginx
- *DORMANT under the payments ruling:* PayMongo webhook URL — would be handled by the
      §6.4 script's PayMongo step, not a one-time manual dashboard edit
- [ ] `PAYMENT_MODE=MANUAL` set explicitly in the server's `.env` (it is the default, but
      the deployed config should say what it does rather than rely on a default)
- [ ] Remove the UptimeRobot keep-alive ping (Phase 0 flagged it) — it was solving a
      Render-free-tier problem that no longer exists once this PC is always-on

## 6.6 Basic hardening & ops
- [ ] Firewall on `desktop-gklhcri`: Quick Tunnel, like Named Tunnel, is outbound-only —
      **no inbound ports need to be open at all.** Close 3000/3001/8000/3306/80 to the
      LAN/WAN; only `cloudflared`'s outbound connection and Tailscale's own interface
      should be doing the work. The `api` service's Tailscale-IP binding from §6.3 is the
      one deliberate exception, scoped to the tailnet only.
- [ ] Automated `mysqldump` backup on a cron/scheduled task, written to a separate disk or
      uploaded off-box. **This matters more than when this file was written**: the old plan
      had Aiven as an implicit second copy, and there is now no cloud database behind this
      one. From the first real order, the server PC's disk is the only copy of the
      marketplace's data. Restoring from a backup must be *tested*, not just configured
- [ ] Basic uptime monitoring pointed at the current public hostname (read it from the
      same shared file §6.4 writes, since it can change) — UptimeRobot or similar is fine
      to keep for *monitoring/alerting* purposes, just not as a keep-alive hack
- [ ] Document the full runbook (`docs/reports/phase-6-runbook.md`): how to restart each
      service, where logs live, how to find the current public URL, how to roll back a
      bad deploy, what to check first if the kiosk goes offline (Tailscale? nginx? mysql?
      the API container? — note that a Quick Tunnel outage specifically does NOT affect
      kiosk hardware, since that traffic never goes through it)

## 6.7 Future upgrade path (not required now, noted for later)
If/when you want a stable custom domain instead of a random `trycloudflare.com`
subdomain — for a real public launch, for instance — the upgrade is a Named Tunnel:
`cloudflared tunnel login` (the interactive step you're skipping now), `tunnel create`,
and DNS-routed ingress rules. Nothing in this phase's architecture (nginx front door,
runtime-derived client URLs, Tailscale-only hardware path) needs to change to make that
swap later — only the `cloudflared` invocation and the webhook-updater script's target
would need touching, everything else stays exactly as built here.

## Definition of done
- [ ] `docs/PROGRESS.md` updated: this phase marked complete, next phase named as the
      next concrete step (per `CLAUDE.md` §6) — do this before moving on or clearing context
- [ ] All services (including `nginx` and `cloudflared`) running in Docker Compose on
      `desktop-gklhcri`, verified reachable via the current Quick Tunnel hostname from an
      external network (test from a phone on mobile data, not just from inside the same
      LAN/tailnet — that's the real test of whether the tunnel actually works)
- [ ] Client API/WS calls confirmed working with zero build-time hostname dependency
      (verified by literally restarting `cloudflared` and confirming the app still works
      against the new hostname without a rebuild)
- [ ] Manual top-up verified end to end on the self-hosted server per §6.4 (replaces
      "PayMongo webhook auto-update script tested end-to-end", dormant since the
      2026-09-19 payments ruling)
- [ ] Admin "System Status" URL display working
- [ ] ESP32 confirmed connecting over the Tailscale IP, unaffected by a `cloudflared`
      restart (test this explicitly — restart the tunnel, confirm the kiosk hardware
      never noticed)
- [ ] Backups running and verified restorable (actually test a restore, don't just trust
      the backup job ran)
- [ ] Phase 0's API audit suite re-run against the new hosting and passes
- [ ] Runbook committed
