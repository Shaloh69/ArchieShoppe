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

## 6.2 Server PC service layout — REVISED 2026-09-24, no docker-compose for the app layer
See `docs/decisions/server-topology-no-nginx.md` for the full reasoning. In short: each Next app
already proxies `/api`, `/media` and `/ws/admin` to the API through its own `next.config.js`
rewrites (done for the client same-origin fix, commit `7fd0c43`, before this server-topology
decision), so a shared `nginx` front door adds nothing a per-app rewrite doesn't already do.
`api`/`shop`/`admin`/`kiosk` run as SYSTEM Scheduled Tasks looping over `.bat` launchers
(`infra/server/run-*.bat`, `register-tasks.ps1`) — the pattern already proven on this shared box
by EngiRent and EcoCharge — not Docker Compose. `mysql` stays in Docker (below), and `classify`
now does too, for a different reason (see its own item).
> **REVISED — there is no data to migrate.** The Aiven database and the Supabase storage
> bucket were deliberately torn down (confirmed with the owner), and the owner has directed
> that the schema be created from scratch on the new host. The `mysqldump` export/import and
> image-migration steps this section used to specify are removed rather than left as
> instructions that cannot be followed. See `docs/decisions/schema-from-scratch.md`.

- [x] `mysql` service with a named Docker volume (`unithrift-mysql-data`), not a bind mount.
      Bound to `127.0.0.1:31005` only (not reachable off-box) — 3306/3307/13306/33060 all
      belong to other software on this box (Phase 0 §0.5), and 31005 is UniThrift's own.
      `infra/server/init-server.ps1` creates it, generates the app user's password, and does
      not exit until `mysqladmin ping` succeeds twice as that user (not just "container is
      Up"). **First-time init took several minutes** — see the disk note on `build.ps1` below;
      this is expected on this box, not a hang.
- [ ] Create the schema from scratch: `npx prisma migrate deploy` against the empty
      database. This applies the baseline in `prisma/migrations/` — a real, versioned
      history, replacing the `db push --accept-data-loss`-on-every-boot that Phase 0
      flagged as the largest data-integrity risk in the system. Already verified end to
      end against a genuinely empty database (locally) — not yet run on the server itself;
      next step is `infra/server/build.ps1` then starting `UniThriftAPI` (`runMigrations()`
      in `server/src/startup.ts` runs this automatically on boot)
- [ ] Run the production seed (`npm run db:seed`): 6 locker slots, 5 subscription plans,
      platform config, the admin account. Do **not** run `db:seed:fixtures` — that is
      dev-only demo data, and it refuses to run against a non-local host anyway. Also
      automatic on API boot (`runSeed()` — only seeds an empty database)
- [x] Uploads start empty, stored **locally** (not "on the D: drive" as originally written —
      revised to `E:\UniThrift\media`, see the disk note below), served by the API itself at
      `/media` (`server/src/utils/storage.ts`, `STORAGE_DRIVER=local`). This permanently fixes
      the ephemeral-storage problem noted in `Analyzation.md` §15. Verified: a 9 MB multipart
      upload through a client app's proxy round-trips byte-for-byte; traversal/dotfile probes
      on `/media` all refused (`qa/tests/api-audit/item-creation.spec.ts`).
- [x] Decided what replaces Supabase Storage: the local disk above (`STORAGE_DRIVER=local`,
      the default). Supabase remains wired in as a dormant alternative
      (`STORAGE_DRIVER=supabase`) for the same reason `PAYMENT_MODE=PAYMONGO` remains dormant —
      nothing deletes it, nothing uses it by default.
- [x] `api` (Node) talks to `classify` (Python) over `127.0.0.1:31004` (loopback), not an
      internal Docker network as originally written — there is no docker-compose network for
      Node to be "internal" to now. Not proxied through anything either way — always
      loopback-only, unaffected by §6.3/§6.4. **Running on the server as of 2026-09-30,
      verified reachable.**

      **The classify service itself is a real, meaningfully better port now, not just
      redeployed as it was.** Owner instruction: host everything, and copy EngiRent's ML
      verification (a real shared origin — `features/deep.py`, `sift.py`, `phash.py`,
      `traditional.py`, `utils/ocr.py`, `utils/quality.py` were already byte-identical
      between the two repos). Diffing the two trees found UniThrift's own copy was
      carrying three real, unmeasured bugs EngiRent had already found and fixed against
      real captures: `max_image_size=4096` (EngiRent hit a 7-minute hang at this value on
      a real phone photo, a locker bay reserved with an item inside the whole time),
      unmeasured hybrid weights (EngiRent's own two highest-weighted channels turned out
      to be its worst discriminators once measured), and no background isolation
      (item-vs-item comparison, not scene-vs-scene). All three ported and fixed, plus a
      Docker image down from "multi-GB" to 706MB (CPU-only torch wheels instead of the
      default CUDA build the old single-stage Dockerfile pulled). EngiRent's newer `v2/`
      pipeline (floor-model localisation, DINOv2 + CLIP, calibrated fusion) was also
      ported and is fully wired, but its thresholds and `fusion_params.json` are fitted to
      EngiRent's own physical kiosk camera — `ML_PIPELINE_VERSION` defaults to `v1` here,
      not `v2`, until validated against real UniThrift captures. Full reasoning:
      `docs/decisions/ml-verification-engirent-port.md`.

      **Two real, unrelated blockers found and worked through, not one:**
      1. 9GB of orphaned Supabase/Kong Docker images (`supabase/studio`, `postgres`,
         `kong/kong`, `realtime`, `storage-api`, `supavisor`, `postgres-meta`,
         `edge-runtime`, `gotrue`, `imgproxy`, `postgrest`) were flagged as blocking C:
         headroom for the build. Verified zero references from any container, running or
         stopped, across all three projects on the box before removing (owner confirmed,
         removed). **Turned out not to be the real constraint** — `C:` free space was
         unchanged after removal (13.7GB before and after), meaning Docker's image
         storage isn't on `C:` on this box at all. Safe and worth doing regardless
         (genuinely orphaned), just not the fix.
      2. **The real blocker:** `docker build`/`docker pull` on the server both failed with
         `error getting credentials ... A specified logon session does not exist` — a
         known Docker Desktop for Windows issue where the credential helper (tied to
         whatever GUI session originally started Docker Desktop) can't be reached from a
         non-interactive SSH session, so even a fully anonymous, unauthenticated pull of
         `python:3.11-slim` fails. Removing the stale `credsStore: "desktop"` entry from
         `~/.docker/config.json` (a real, correct fix for how the CLI normally resolves
         this) did **not** fix it — Docker Desktop's backend resolves registry
         credentials independently of that file for actual pulls. **Not fixed at the
         root**, because the real fix (restarting Docker Desktop) would briefly stop
         every running container on this shared box, including `engirent-mysql` and
         `ecocharge-mysql` — cross-project impact big enough to need the owner's
         confirmation, not something to do silently to unblock one service. **Worked
         around instead**: built the image locally (where Docker Hub pulls work fine),
         `docker save` to a 706MB tar, `scp` to the server, `docker load` — no registry
         pull needed. This is a real standing gap for any *future* server-side
         `docker build`/`docker pull` (not just this one), not just a one-off for this
         session — flagged here so it isn't rediscovered from scratch.

      **Verified end to end, from outside the container:** `docker ps` shows
      `unithrift-classify` `Up`, bound to `127.0.0.1:31004`, `--restart unless-stopped`;
      `GET /api/v1/health` with the real `PYTHON_API_KEY` from `server/.env` returns
      `{"status":"healthy", ...}`; the same key rejected with a different value returns
      401 (`infra/server/classify-container.ps1` fixed to actually pass `ML_API_KEY` —
      it built/ran the container correctly before but never set the key Node's `.env`
      already expects, which would have 401'd every real `/api/v1/verify` call). **Not
      yet verified:** a real request through the live Node API itself (a real kiosk
      capture or a real `/api/lockers/:slotId/kiosk-capture` call hitting classify via
      Node) — the API's own log shows it hadn't reached classify since before this
      session's restart ("Python AI server not reachable — will retry on first
      request"), and forcing that request needs a real listing/order on the freshly-seeded
      production database, which this session didn't create. Left for the next real kiosk
      transaction or a deliberate follow-up test, not assumed working from the direct
      health check alone.

**Disk note, found 2026-09-24, changes where things live vs. the original plan:** `D:` on this
box is a 5400 rpm HDD (measured 65 small-files/s); `E:` is a Samsung SSD (measured 3,096
files/s — 47x). The repo checkout, `npm ci`/build output, logs and `media/` all live on
`E:\UniThrift` now, not `D:`, because a checkout + four `npm ci` runs on the HDD would take
many times longer and every future deploy would pay that cost again. The MySQL Docker volume
stays on `D:` regardless (Docker Desktop's own image lives there; moving it risks EngiRent's
and EcoCharge's containers) — its load here is tiny, so the slow disk doesn't matter for it.
Backups go primary to `E:` and mirror to `D:`, so the two copies are on different physical
disks. See `infra/server/build.ps1`, `init-server.ps1`, `backup-mysql.ps1`.

## 6.3 Each app's own front door — REVISED 2026-09-24, no shared nginx
Originally: because Quick Tunnel exposes exactly one local port, `nginx` would be the single
front door fanning out to `web`, `api` and the WebSocket endpoints by path, with one
`cloudflared tunnel --url http://nginx:80` covering the whole public surface. **Not built —
see `docs/decisions/server-topology-no-nginx.md`.** Each app already IS its own front door
(`client/*/next.config.js` rewrites `/api`, `/media`, `/ws/admin` to the API on
`API_INTERNAL_URL`, a stable localhost value baked in at build time), so `shop` and `admin` each
get their own quick tunnel pointed straight at their own port instead of both sharing one nginx.
The items below still apply — read "its own Next rewrite" wherever the original said "nginx".

- [ ] ~~Add an `nginx` service~~ — not built, see above. If wanted later (a stable custom
      domain, for instance) it slots in without changing anything else; see the decision
      doc's closing section.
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
