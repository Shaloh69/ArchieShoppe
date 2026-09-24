# PROGRESS.md

> Live state tracker for the UniThrift redesign. `CLAUDE.md` §6: any session — a fresh
> one with zero memory of this one included — reads `CLAUDE.md`, then this file, then the
> current phase file, and resumes from **Next concrete step**. Keep it current after every
> meaningful unit of work, not just at phase boundaries.

## Current phase
Phase 2 — Per-Page Templates & Implementation (in progress)

Branch: `redesign/phase-2-page-templates`

### Phase 2 status
- [x] **Pre-work: schema created from scratch on a real migration baseline.** The owner
      confirmed the Aiven/Supabase teardown was deliberate and directed a from-scratch
      schema for the new host. That unblocked replacing
      `prisma db push --accept-data-loss`-on-every-boot with `prisma migrate deploy`.
      `prisma/migrations/00000000000000_init/` holds all 17 models unchanged.
      Verified: dropped the DB, recreated empty, migrated, seeded — clean.
      See `docs/decisions/schema-from-scratch.md`.
- [x] **§2.1b backend — DONE.** Ten read-only report endpoints, 203 API checks passing.
      `LOCKER_ERROR` persistence added (it was unimplemented, not merely unpersisted).
- [~] §2.1 route work — IN PROGRESS. **16 of ~24 routes done.** shop `/sell` was the
      biggest find: **item creation had never actually worked at all** — fixed, see
      below. The phase file is the source of truth — run `npm run phases`.
  - [x] `shop /browse` — rebuilt against HyperUI Product Collections. 4-col desktop grid,
        categories derived from the API, real error state, honest pricing.
  - [x] `admin /overview` — two wrong numbers fixed in the endpoint, platform-float KPI
        added, auth gate given a message + escape, table overflow fixed. Template
        reference captured 2026-09-22 (TailAdmin). A `find-overflow` false positive on
        the refund table was found and fixed in the tool itself while verifying this
        page — see the gotcha below.
  - [x] `shop /` landing — built from scratch against Flowbite marketing hero blocks.
        Was a bare redirect, so the product had no front door. Live stats and the platform
        fee are read from the API, never hardcoded.
  - [x] `admin /lockers` — rebuilt as ONE six-cell fleet grid per ADMIN-METRICS §4:
        live state and 30-day utilisation in the same object, not two widgets. Fixed a
        systemic status-chip contrast bug across all three apps while here. Template
        reference captured 2026-09-22 (Preline IoT dashboard — the closer secondary
        match for a connected-device grid).
  - [x] `admin /analytics/verification` — the CV pipeline dashboard. First chart page;
        established the shared chart kit and the validated chart-colour rules.
  - [x] `admin /analytics/orders` — funnel, hold timing, hour/day heatmap, time-to-sale.
  - [x] `admin /analytics/inventory` — catalogue health plus the two operational worklists.
        All three analytics pages are now in the sidebar under a new ANALYTICS group.
        Template reference for all three captured 2026-09-22: TEMPLATE-LINKS gives one
        shared component source (`ui.shadcn.com/charts`) rather than a page each. Its
        gallery embeds ten sandboxed preview iframes that never reach `networkidle` and
        render blank — captured one live chart-card example page instead
        (`.../view/new-york-v4/chart-area-interactive`) and reused it for all three.
  - [x] `shop /item/[id]` — two-column gallery + sticky buy box, and the "verified by AI
        on placement" trust badge TEMPLATE-LINKS asks for. Needed one ADDITIVE read-only
        field on the item detail response (`verifiedOnPlacement`), documented in
        server/src/services/itemService.ts — no contract change, no schema change.
        Template reference captured 2026-09-22 (HyperUI product cards).
  - [x] `admin /top-ups` — manual top-up approval queue (payments ruling 2026-09-19).
        Verified end to end in real browsers: a throwaway user requested ₱250, got
        `UT-E54Y22`, the admin approved it in the queue, balance went 0 → 250 and the shop
        showed "Added to wallet"; the reject path left the balance at 0. No overflow at 390.
        Template reference captured 2026-09-22 (TailAdmin, same source as `/overview`).
  - [x] `shop /auth/login` + `/auth/register`, `admin /auth/login` — reference captured
        2026-09-22 (shadcn `login-01`; the gallery page's own sandboxed preview iframes
        never finish loading, same issue as the analytics charts, so used the standalone
        view page). **Found and fixed a real bug while verifying:** `/auth/register`
        captured as fully blank — real DOM content existed but its mount-fade animation
        genuinely hadn't finished (`opacity: 0` measured) when `npm run screenshot`
        fired, because nothing in the tool ever waited for it. 11 pages across all three
        apps share that fade-in-on-mount pattern, so this was a systemic false-blank risk,
        not a one-off — fixed in `qa/scripts/screenshot.ts` (1000ms settle after
        `document.fonts.ready`), not the page. No overflow at 390 on any of the three.
  - [x] `shop /sell` — reference captured 2026-09-22 (shadcn blocks gallery, the page
        TEMPLATE-LINKS names generally rather than one specific block). Added a real
        drag-drop zone with a live thumbnail preview to the photo field —
        TEMPLATE-LINKS asked for both; it only had a filename label before.

        **The big one: item creation had never worked, at all, for anyone.** Found by
        driving a real submission end to end rather than reading the code — `POST
        /items` 400'd. Two independent causes at once: the client sent flat FormData
        fields while the route parses one JSON `data` field plus a separate `image`
        file, so every value arrived as an unparsed string; and `condition` sent
        human labels ("Like New") against the server's strict enum while `price` was
        separately multiplied by 100 — the wallet/PayMongo centavos convention,
        applied here by mistake (`Item.price` is `Decimal(10,2)`, plain pesos). Fixed
        all three. Also found the confirmation screen never showed the seller code
        the kiosk's own unlock endpoint requires — only the slot number — even though
        the API had been returning it the whole time; it just wasn't in the client's
        `ApiItem` type. Fixed and verified twice with real listings created end to
        end (`POST /items` → 201, real seller codes `SNZRNW` and `WWNEAH` displayed
        correctly). No overflow at 390 on the form or the seller-code screen.

        Also found and fixed a tool issue while investigating: `npm run screenshot`
        and `npm run find-overflow` both hung the full 60s on this page — Next.js
        speculatively prefetches the bottom nav's `/browse` link, and that background
        request doesn't settle inside Playwright's `networkidle` window (confirmed:
        one request, no loop, the page itself loads fine). Both tools now use
        `waitUntil: 'load'` instead.

        New spec `qa/tests/api-audit/item-creation.spec.ts` pins the real contract
        directly against the API. Self-cleaning: manual verification this session
        (no cleanup) exhausted the shared 6-slot demo fleet and started 503ing every
        other `/sell` attempt — confirmed `DELETE /items/:id` genuinely frees a slot
        (create → delete → re-query), restored the fleet to its original state, and
        the spec now funds and deletes its own items every run. 3 clean runs back to
        back confirmed both stability and no residue. Full suite: 219 passed, 6
        skipped (up from 216/5 — the new spec's 3 real passes + 1 environment skip,
        no regressions elsewhere).
  - [x] `shop /listings` — already substantially built (search, status filter, detail
        drawer). Found and fixed a leftover `hover:bg-[#11203A]` from the pre-redesign
        dark blue-grey palette (the only occurrence of that hex anywhere in the
        codebase) and a raw-enum condition display, same class of bug as `/sell`'s
        review step. Added the seller code to the drawer for DRAFT items — the API
        already returned it, it just wasn't shown, and it's the only way back to that
        code once a seller leaves `/sell`'s confirmation screen. Verified with a real
        throwaway DRAFT listing, deleted after. Also corrected a stale endpoint name in
        the phase file (`Analyzation.md`'s `/items/seller/mine` doesn't exist; the real
        route is `/items/my/listings`). No overflow at 390.
  - [x] `shop /history` — already substantially built (Purchases/Sales tabs, expandable
        order cards with a timeline, pickup code, seller, a real event feed, a star
        review modal). `buyer@demo.com` has zero orders; found a seeded account with
        real ones (`student02@demo.uclm.edu.ph`, 6 purchases) and drove the actual page
        against it — both tabs, an expanded card with real data, and a genuine review
        submission (`POST /api/reviews` → 201, card updated live to "You reviewed this
        order"). No DELETE route exists for reviews, so that one is permanent — real,
        clearly QA-labelled, on demo data only. No overflow at 390.
  - [x] `shop /wallet` — balance card, Cash Out, and the ledger were already built;
        template reference captured (TailAdmin, TEMPLATE-LINKS' named source). Cash Out
        is `skipHappyPath: true` in the API audit — same untested-happy-path shape that
        made `/sell` broken — so drove a real cashout through the UI: 201, balance
        debited, correct ledger + history rows, denied afterward via the admin endpoint
        to return the funds. Also measured the `HOLD` ledger chip, which looked
        unstyled at a glance — its real background is `rgb(248, 236, 218)`, correctly
        applied, just low-contrast against the page. No overflow at 390.
  - [x] `shop /profile` — already fully built (avatar, stats, grouped settings menu,
        edit + upgrade modals). Three real mutations driven on a throwaway account
        (never `buyer@demo.com` — the seller upgrade is explicitly irreversible): name
        change → 200 live-updated; role upgrade → 200, real "You're now a Seller!"
        toast, nav gained a Sell tab live. Avatar upload fails with a clear toast — the
        same known Supabase-placeholder limitation as item photos, degrades gracefully.
        No overflow at 390.
  - [ ] everything else in §2.1
  - **Next concrete step:** 16 routes done — all of the above, as of 2026-09-24.
    Continue with the unbuilt §2.1 routes: shop `/refunds/new` (does not exist, build
    it); admin `/monitor`, `/listings`, `/transactions`, `/cashouts`,
    `/refunds`, `/users`, `/reports`, `/audit` (redesign only, page exists),
    `/settings`. Then `client/kiosk`, reading
    `phases/PHASE-4-kiosk-experience.md` first. Follow §2.0's
    loop per route: template reference → rebuild → real data → screenshot → compare →
    tick. **Worth doing for every remaining page that submits data (not just reads it):
    drive a real submission once, the way `/sell` needed, rather than trusting that a
    clean typecheck and a rendered form mean the request behind it actually works.**
- [ ] §2.2 cross-cutting loading / empty / error states per page

### Tools built during §2.1 (reusable, worth knowing about)
- `npm run phases` (`qa/scripts/phase-status.ts`) — derived phase standings from the
  phase files. Standing owner rule (CLAUDE.md §9): report it at the end of every session and
  every completed piece of work. Practices: `docs/CLAUDE-CODE-PLAYBOOK.md`; per-turn gates:
  `.claude/hooks/unithrift-gates.sh`, registered in `.claude/settings.json`.
- `npm run screenshot -- <url> --login=admin|seller|buyer` — signs in through the real
  form first, so authenticated pages can be captured. Most admin routes need it.
- `npm run find-overflow -- <url> [--login=…]` — lists every element extending past the
  viewport, innermost first. Written after three wrong guesses at a table-overflow bug;
  measuring beat guessing immediately. **Fixed 2026-09-22:** it flagged a table inside
  `ResponsiveTable`'s own `overflow-x-auto` wrapper as "overflowing" on `/overview`,
  even though `document.documentElement.scrollWidth` measured exactly 390 at the same
  time — `getBoundingClientRect()` reports an element's full unclipped layout width
  regardless of a clipping ancestor. Now skips any element with a containing ancestor
  whose computed `overflow-x` is `auto`/`hidden`/`scroll`.
- `npm run screenshot` — **fixed 2026-09-22:** captured `/auth/register` as fully blank.
  Most pages fade in on mount (`initial={opacity:0}`, `animate={opacity:1}`) precisely so
  content is never left invisible the way an earlier `whileInView` bug did, but the tool
  never waited for that fade to finish before screenshotting — a capture landing in the
  window before it completed got real DOM content at `opacity: 0`. 11 pages across all
  three apps use this exact pattern. Now waits 1000ms after `document.fonts.ready`,
  comfortably past the slowest observed stagger.

### Gotchas discovered the hard way (do not rediscover these)
- **Never write a block comment between JSX attributes.** It silently swallows the next
  attribute — a `className` vanished this way and the symptom looked identical to the
  layout bug being fixed. Put comments outside the opening tag, and do not let the comment
  text contain a literal comment terminator or it ends early and breaks the build.
- **HeroUI applies `classNames.base` to its OWN wrapper**, which sits between your scroll
  container and the content. A `min-w-[…]` there wins the layout and nothing can clip it.
  Same reason `ScrollShadow`'s className never put `overflow-x-auto` where it was needed.
- **Do not put primary content behind `whileInView`.** A scroll-triggered reveal starts at
  opacity 0, so it is blank in a full-page screenshot AND blank for any reader whose
  IntersectionObserver does not fire. The landing page's entire "how it works" section was
  invisible on mobile this way. Use a mount animation for anything load-bearing.
- **Status chips were white-on-pale-tint in ALL THREE apps** (`bg-*-100 text-text-inverse`,
  ~1.2:1). Invisible by construction. The correct pairing is the `*-100` tint with the
  same hue's `*-800` ink — the one combination the contrast gate signed off. Never use a
  `-600` for chip text; amber fails AA there, which is why the system splits fill and text
  steps at all.
- **`String.replace("_", " ")` swaps only the FIRST match.** `OUT_OF_SERVICE` rendered as
  "OUT OF_SERVICE". Use `/_/g`.
- **The beige palette CANNOT carry a 6-series categorical chart.** Validated, not
  guessed: 4 of 6 hues fall below the chroma floor (unfixable — it is what low-chroma
  means) and sage-600/teal-600 failed the normal-vision separation floor outright. See
  `docs/DESIGN-SYSTEM.md` §2.2b before colouring any chart. Most charts should use ONE
  hue anyway; colouring nominal categories individually is an anti-pattern.
- **An UNLAYERED `a { color: … }` beats every Tailwind text utility.** Tailwind 4 puts
  utilities in a cascade layer, and unlayered rules win over layered ones regardless of
  specificity — so a bare anchor rule in globals.css silently overrode `text-white` on
  every link in admin AND kiosk. It hid until an active nav item's text colour landed on
  exactly its own background and rendered as a blank pill. Base styles belong in
  `@layer base`. Shop already had it right; the other two did not.
- **Turbopack does not always pick up changes to a config module** imported by a client
  component. Three nav items were edited into `config/navigation.ts`, typechecked fine, and
  simply were not in the DOM until the dev server was restarted. If an edit "did not take",
  restart before debugging the code.
- **`NEXT_PUBLIC_*` is inlined at build time.** Setting it on a `npm run screenshot`
  invocation does nothing to an already-running dev server. Restart the server, or do not
  depend on it for correctness.

## Completed phases
- [x] **Phase 0 — Baseline Audit.** All 41 checklist items done, both reports committed,
      merged to `redesign/integration`. 170 automated checks passing (157 API + 8 WebSocket
      + 2 rate-limit + 3 smoke).
- [x] **Phase 1 — Design System.** All 22 checklist items done. The beige system is live in
      all three apps, palette generated and WCAG-AA-gated, `/design-system` reference page
      built, merged to `redesign/integration`.

## Phase 1 in one paragraph (for a session resuming cold)

The three apps already shared a semantic token vocabulary (`bg-surface-bg-1`, `text-text-2`,
`bg-brand-primary-600`) with ~200 component files written against it. Phase 1 therefore
re-pointed **those exact names** at beige values from one shared package rather than renaming
anything — the entire look changed without touching a single `className`. Palette values are
generated by `packages/design-system/build-palette.py`, which interpolates ramps through
CIELAB and **refuses to emit CSS if any pairing fails WCAG AA** (it caught 7 real failures on
the first run). HeroUI keeps a *separate* hardcoded palette per app in `hero.ts` that the
token swap does not reach, so that is now generated from the same anchors too. Read
`docs/DESIGN-SYSTEM.md` before touching colour in Phase 2.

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
### §0.6 ESP32 / camera hardware audit — firmware side done, physical kiosk PC audit
still not started
*(Corrected 2026-09-23: this said "NOT STARTED" while `phases/PHASE-0-audit.md`'s own
two checklist items were already `[x]`.)* Firmware-repo state confirmed and cleaned up
2026-09-23 (see the Phase 4 kiosk-PC note below) — a stale duplicate draft removed, the
real firmware compiles clean with PlatformIO. **Not yet done:** camera enumeration order
on the physical kiosk PC, and anything requiring the still-blocked kiosk PC SSH access.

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

6. **HIGH — forgeable PayMongo webhook. FIXED 2026-09-19.** `PAYMONGO_WEBHOOK_SECRET`
   defaulted to the literal `whsec_placeholder`. Any deployment that never set it would
   accept a `payment.paid` event HMAC-signed with that public string, and credit a wallet.
   The defaults are gone, `PAYMENT_MODE=PAYMONGO` refuses to start on missing or sample
   secrets, and under MANUAL the route returns 503 before any signature code runs.
   `manual-topup.spec.ts` sends exactly that forgery and expects 503.

7. **HIGH — cashout paid twice under concurrency. FIXED 2026-09-19.** `approveCashout` and
   `denyCashout` checked `PENDING` and wrote in separate queries. Two concurrent decisions
   (two admins, or a double-click) both passed: deny+deny refunded the wallet twice, and
   approve+deny marked it PAID and refunded it. Both now claim the row with a conditional
   `updateMany` inside the same transaction as any refund (`claimPendingCashout`).

## Kiosk PC — identified 2026-09-13

The **UniThrift kiosk PC** is `desktop-plnv8vd` at **`100.127.67.64`**, Windows, owned by
the Tailscale account `albertarche11@gmail.com` (Admin). Confirmed by the owner.

Distinct from every other box on this tailnet: `desktop-gklhcri` (`100.122.239.125`) is the
self-hosting server shared with EcoCharge, and `desktop-5nrh6ug` is EcoCharge's *own* kiosk.

- Reachable: `tailscale ping` gives 5ms over a **direct** path (`192.168.254.117:41641`),
  so it is on the same LAN as this dev machine, not relaying through DERP.
- **SSH (22) and RDP (3389) are both closed.** There is currently no way to drive it
  remotely, which Phase 4 §4.4 and Phase 6 §6.1 both need. Enabling OpenSSH Server is an
  interactive action on that machine (`CLAUDE.md` §7.1) — the exact commands are in
  `docs/reports/phase-0-audit-report.md` §5.3 and the project memory. **Not blocking
  Phase 2–5**, which run entirely locally.
- Nothing else about the box is known yet — account name, whether Node/Python/git exist,
  camera enumeration, whether an ESP32 is attached. EcoCharge's kiosk turned out to have
  none of node/git/PlatformIO, so assume nothing; audit it the way Phase 0 §0.5 audited
  the server.

## Known blockers / waiting on human
*(Corrected 2026-09-19: this said "None" while the phase files carried `[!]` items. Derive
it with `npm run phases`, which lists every `[!]`.)*

- **Phase 6 — the real GCash account — RESOLVED 2026-09-22.** The owner provided it;
  set in local dev `.env`, verified live via `GET /api/wallet/payment-options`. See
  `phases/PHASE-6-infrastructure-selfhost.md` §6.4.
- **Phase 4 — kiosk PC remote access — NARROWER BLOCKER, 2026-09-22.** The first check
  this session (right after the owner said "Kiosk is now up") showed the tailnet
  control-plane connected but the data plane silent — ping and both port 22/3389 timed
  out. Re-measured after the owner shared the Tailscale admin console showing
  `Connected`: this time `tailscale ping` succeeded direct (63ms, not relay), port 22
  was genuinely open, and a real SSH handshake completed (host key exchanged) before
  failing on `Permission denied (publickey,password,keyboard-interactive)`. **OpenSSH
  Server is confirmed running now** — whatever was fixed between the two checks worked.
  What remains is narrower: a public key needs to be added to the kiosk's
  `authorized_keys`, and we still don't know if `albertarche11` is the real local
  Windows username or just the Tailscale login — SSH's "Permission denied" doesn't
  distinguish the two. **Owner instruction 2026-09-23 ("Create a key"): generated a
  dedicated keypair for this host** (`~/.ssh/id_ed25519_kiosk`) rather than reusing the
  `desktop-gklhcri` one as originally planned, with a matching `~/.ssh/config` entry so
  future connections pick it up automatically. **Owner reported running the script
  2026-09-24; re-tested, still rejected**, identical error to before it ran. **Diagnosed
  for real from a screenshot of the actual PowerShell transcript, 2026-09-24**: (1) the
  real local account is named `My Computer` (with a space) — `albertarche11` was only
  ever the Tailscale login; (2) the write genuinely failed
  (`Add-Content : Access... is denied` on `C:\ProgramData\ssh\`, because the PowerShell
  window wasn't running elevated even though the account is in the Administrators
  group) and the script's own "added to ..." line printed anyway, a **false success
  from a script I wrote** — PowerShell doesn't stop on that class of error by default.
  **2026-09-24, owner asked for "the complete working command":** replaced the earlier
  inline scripts with one tested file, `infra/scripts/kiosk-install-ssh-key.ps1` (open an
  elevated window with `Start-Process powershell -Verb RunAs`, paste its `& { }` block).
  It checks elevation itself and refuses without writing, writes both key files, reads
  back before printing CONFIRMED, and prints the sshd_config lines that decide which key
  file is used. Tested against scratch files only — never against the kiosk. Also
  `~/.ssh/config` `User` is now `"my computer"`. **The kiosk PC was offline on the tailnet
  when checked (`last seen 2m ago`, ping/22 timing out)**, so nothing could be run
  against it; still waiting on the owner to run the script and report what it prints.
  See `phases/PHASE-4-kiosk-experience.md`.
- **Phase 4 — install PlatformIO on the kiosk PC and flash the ESP32 — NEW, 2026-09-23,
  owner instruction, blocked on the same SSH item above.** The ESP32 is physically
  plugged into `desktop-plnv8vd` via USB, so flashing needs that machine specifically.
  Did everything that didn't need kiosk access: `esp32/unithrift_kiosk/` carried a
  stale earlier draft (a top-level `.ino` + root-level header copies) that PlatformIO
  was never actually building and that had real regressions vs the maintained
  `include/*.h` — wrong relay pins, no door debounce, a TLS connect missing
  `setInsecure()` that would likely fail on real hardware. Removed the stale copies,
  then actually compiled the real firmware with PlatformIO — `pio run` → `[SUCCESS]`,
  a real `firmware.bin`. Flash is at 90% (1,179,412 / 1,310,720 bytes), worth knowing
  before adding the device-registry/keypad work this phase already plans. Wrote
  `esp32/unithrift_kiosk/README.md` (build/flash/monitor, WiFi provisioning, the GPIO
  36/39 floating-pin constraint). See `phases/PHASE-4-kiosk-experience.md` §4.4.

Neither blocks Phase 2, the current phase.

Two things to be aware of but NOT blocking:
- **PayMongo is OFF — payments ruling, 2026-09-19.** The owner: *"Change paymongo to a
  manual approve as of now check engirents flow for that."* Wallet top-ups are paid by GCash
  and approved by an admin in `client/admin` `/top-ups` (`PAYMENT_MODE=MANUAL`, the
  default). Full record: `docs/decisions/manual-payments.md`. This dissolved both Phase 6
  items that were blocked on a PayMongo key. **The one new person-only item it created —
  the real GCash account for the server's `.env` — the owner supplied 2026-09-22; see
  Known blockers above.** `server/.env` now has the real account, gitignored as always.
- **`desktop-gklhcri` is a Windows box already running EcoCharge.** Phase 6 assumes Linux
  + Docker Compose + `.sh` scripts. Real access: `ssh transfer@desktop-gklhcri`,
  PowerShell shell, apps under `D:\EcoCharge\`, services registered as Scheduled Tasks
  with `/RU SYSTEM /RL HIGHEST` (a bare `Start-Process` over SSH dies with the session).
  Phase 6 will be adapted; §0.5 confirms what's actually installed first.

## Decisions made this session worth remembering
- **Payments are manual (2026-09-19, owner ruling).** GCash + admin approval in
  `/top-ups`; PayMongo dormant behind `PAYMENT_MODE`. Followed EngiRent's 2026-09-06 flow
  but UniThrift's own cashout approve/deny route shape. No schema change: requests reuse
  `paymongo_payments` (`paymentMethod='manual'`, reference in `checkoutSessionId`).
  `docs/decisions/manual-payments.md`.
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

## The ten endpoints §2.1b built (all live, all tested)

`/api/reports/` + `sales` · `commissions` · `refunds` · `payouts` · `lockers` ·
`orders-funnel` · `verification` · `inventory` · `financial-health` · `users`

All take `?days=N` (clamped 1–365). Shapes are asserted in
`qa/tests/api-audit/reports.spec.ts` — read that file before building a page against one,
it documents the response shape more precisely than prose would.

Three things a page author must know:
- Rates are **null, not 0**, when there is nothing to divide by. Render "no data", not "0%".
- The classification score field is **`confidence`** (0-100), not `overall_score`.
- `/lockers` returns `errorTrackingSince` — the page must say errors have only been tracked
  since then, because `LOCKER_ERROR` was unimplemented before Phase 2 and a zero would
  otherwise read as healthy hardware.

## Next concrete step
*(Rewritten 2026-09-19. The previous version still listed `/`, `/browse`, `/overview`,
`/lockers` and the analytics pages as next, all of which were already built.)*

Phase 2 §2.1. Run `npm run phases` first; the phase file is the source of truth.
1. **Capture the template references the seven `[~]` routes owe** (item detail, overview,
   lockers, the three analytics pages, and the new `/top-ups`): open each route's
   `TEMPLATE-LINKS.md` entry, save `design/templates/<app>-<route>.png`, compare against
   the built page, then tick `[x]`.
2. **Then the unbuilt routes**, following §2.0's per-page loop: shop `/wallet` (its top-up
   flow is now manual; the page still needs its redesign), `/sell`, `/history`,
   `/listings`, `/profile`, auth; admin `/monitor`, `/listings`, `/transactions`,
   `/cashouts`, `/refunds`, `/users`, `/reports`, `/audit`, `/settings`; then `client/kiosk`,
   reading `phases/PHASE-4-kiosk-experience.md` first.

Design rules: `docs/DESIGN-SYSTEM.md`. Route list: `phases/PHASE-2-page-templates.md` §2.1,
already rewritten for the real three-app structure.
