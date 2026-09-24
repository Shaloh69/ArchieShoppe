# Decision: no nginx, no docker-compose for the app layer — each Next app is its own front door

**Date:** 2026-09-24
**Decided by:** Claude Code, during Phase 6 build-out (judgment call under CLAUDE.md §7.5 — two
reasonable architectures existed, not a case needing to stop; documented here per that same rule)
**Status:** in effect on `desktop-gklhcri`.

## What the phase file originally asked for

`phases/PHASE-6-infrastructure-selfhost.md` §6.2/§6.3 describes one `docker-compose.yml` with
`web`, `api`, `classify`, `mysql`, `nginx` and `cloudflared` services, `nginx` fanning requests
out to `web`/`api`/WebSocket paths by prefix, and exactly one `cloudflared tunnel --url
http://nginx:80` covering the whole public surface.

## What was actually built, and why

- **Three Next.js apps (shop, admin, kiosk), each its own front door.** Each app's own
  `client/*/next.config.js` already proxies `/api`, `/media` and `/ws/admin` to the API via
  Next's built-in rewrites (commit `7fd0c43`, done for the client same-origin fix before any
  server topology decision was made). That already IS "one front door per public surface" — it
  just does it per-app instead of behind one shared nginx.
- **One quick tunnel per public app** (`UniThriftTunnelShop`, `UniThriftTunnelAdmin`), each
  pointed straight at that app's port. No nginx sits between them.
- **No docker-compose for the app layer.** `desktop-gklhcri` already hosts EngiRent and
  EcoCharge as SYSTEM Scheduled Tasks looping over `.bat` launchers — proven reliable here,
  including through the exact `/RU SYSTEM /RL HIGHEST` requirement a bare `Start-Process` over
  SSH gets wrong (§6.1b already documented this). Reusing that pattern for UniThrift's `api`,
  `shop`, `admin` and `kiosk` processes means one less deployment mechanism on a box that already
  runs three different ones (EngiRent: Task Scheduler; EcoCharge: Task Scheduler; and now
  UniThrift would have needed Docker Compose too, for the app layer alone).
- **MySQL is the one thing still in Docker**, because that is the low-risk, already-proven way to
  get an isolated MySQL 8 instance without touching the host's own SQL Server/MySQL services
  (Phase 0 §0.5 audit) — same as EcoCharge's `ecocharge-mysql` container on the same box.

## Consequence for §6.3's WebSocket-through-nginx step

The phase file's "confirm WebSocket upgrade actually works through nginx → Quick Tunnel for
`/ws/admin`" becomes "confirm it works through each app's own Next rewrite → Quick Tunnel" —
same requirement, no shared nginx to test it against. Verified on a production build
(`server/src/index.ts` CORS fix commit `e9f4154`'s accompanying probe): `/ws/admin` upgrades
through the shop app's proxy and receives `ESP_HEALTH`; `/ws/esp` and `/ws/camera` are
unreachable through it, matching §6.1's "hardware never touches the tunnel" requirement.

## What this does NOT change

- Hardware (`/ws/esp`) still never touches a public surface — it reaches the API directly over
  the Tailscale IP, exactly as §6.1 specifies.
- The port block is still 31000–31004 for the app layer (`31000` shop, `31001` api, `31002`
  admin, `31003` kiosk), per §6.1b. MySQL is `31005` instead of `31004`+internal-network-only,
  since there is no docker-compose network for it to be "internal" to; it is bound to
  `127.0.0.1` only, so it is not reachable outside the machine either way.
- Backups, the hostname-capture step (§6.4), and the Tailscale-only hardware path are unaffected
  by this — they were never nginx-dependent.

## Addendum, 2026-09-24: the classify service is the one exception — it runs in Docker

`python_server/` (the CV pipeline: ResNet50 + SIFT + SSIM + OCR) needs Tesseract OCR (an OS
package, not pip-installable) plus torch/torchvision/opencv — a stack its existing `Dockerfile`
already provisions correctly and has been tested against. Reproducing that as a bare Windows
process would mean installing Tesseract's separate Windows binary and hoping the ML wheels
resolve the same way on Windows as they do in the Linux container — real extra risk for zero
benefit. `infra/server/classify-container.ps1` builds and runs it as its own container
(`unithrift-classify`, `--restart unless-stopped`, bound to `127.0.0.1:31004`, same pattern as
the `unithrift-mysql` container), not a Scheduled Task. The Node apps have no OS-level dependency
like this, which is why they don't need it.

**Not yet run, on purpose.** `C:` had only ~15.6 GB free when checked, and Docker's existing
images already total 11.37 GB (9 GB reclaimable) on this shared box — the torch/torchvision/
opencv image is multi-GB, and building it without headroom risks squeezing EngiRent and
EcoCharge, which share this disk. This is not a decision to make silently: either free space
first (review what the 9 GB of reclaimable images actually are, by name, before removing
anything — some may belong to sibling projects) or relocate Docker Desktop's data-root to a
disk with more room, then run `classify-container.ps1`. See `docs/PROGRESS.md` for this as an
open item.

## If a shared front door is wanted later

Nothing here forecloses adding nginx: each app's rewrite could point at the API through nginx
instead of directly, and a single cloudflared could front nginx instead of two tunnels fronting
two apps. That would trade "two tunnel processes, two rotating hostnames" for "one of each" at
the cost of introducing nginx and docker-compose to this box for the first time. Not required now
per this decision; revisit only if running two tunnels becomes an operational problem in
practice (nothing has indicated it is).
