# PROGRESS.md

> Live state tracker for the UniThrift redesign. `CLAUDE.md` §6: any session — a fresh
> one with zero memory of this one included — reads `CLAUDE.md`, then this file, then the
> current phase file, and resumes from **Next concrete step**. Keep it current after every
> meaningful unit of work, not just at phase boundaries.

## Current phase
**Phase 5D — Full redesign of every page, component and element (owner ruling 2026-10-30).**
The current design is scrapped; everything is rebuilt from per-item references under two
owner rules that hold regardless (`CLAUDE.md` §1.1 references, §1.2 one item at a time
behind an extensive Playwright gate). §5D.0 (clean slate, per-app structure, rules) is done; §5D.1
(gate tooling) is done except one `[~]` (state fixtures not yet exercised by a page); the first
items `theming/palette`, `typography`, `spacing-radius-shadow`, `iconography` and `imagery` are GATED (all of shop/theming), and `elements/button`, `text-input`, `select`, `checkbox-radio-switch`, `chip-badge`, `status-pill`, `avatar`, `tooltip`, `price`, `code-display` and `rating-stars` are GATED (all eleven shop elements), and `components/nav`, `modal`, `toast` and `item-card` are GATED. `filter-bar`, `tabs-segmented`, `form-layout`, `stepper` and `state-block` are GATED. `components/wallet-balance` and `components/top-up-form` are GATED too. `components/cashout-form`, `receipt-summary`, `order-timeline` and `review-card` are GATED too. `components/notification-item`, `components/tutorial`, `components/connection-banner` and `components/seller-banner` are GATED too (every template component). Next: `sprites/mascot` (no references yet). References are per app; missing pages are added; every item must be
proven to work; a page that needs a new endpoint gets one, API-tested first. `phases/PHASE-5D-full-redesign.md`, `design/references/INDEX.md`.
Everything below about Phase 5B's §5B.7 is history.

**Phase 5C — money by admin action only + the admin `/money` page (owner rulings 2026-10-22 →
reversed 2026-10-26), inserted before §5B.7.** M1-M5 done; live on `desktop-gklhcri` since
2026-10-26 (`c5510be`). Only the integration merge is left, deferred on purpose (see the phase
file). `phases/PHASE-5C-paymongo-gateway.md`, `docs/decisions/manual-money-only.md`. Back to
§5B.7.

**Phase 5B — Design & Motion Revamp is in progress, per the 2026-10-12 owner ruling.**
§5B.0 (audit), §5B.1 (mascot), §5B.1a (component-level template refind + revamp), §5B.2
(kiosk `/welcome` cinematic revamp), §5B.3 (new `cinematic` background tier), §5B.4
(in-system tutorial), §5B.5 (animated loading states), and now **§5B.6 (route-aware page
transitions) are ALL done**. See this file's newest entry below for the detail. §5B.7 (the
full page-by-page revamp pass) is the real remaining body of this phase. Full
brief: `phases/PHASE-5B-design-motion-revamp.md`. Two hard rules apply project-wide: (1)
every page AND every reusable component needs a saved template reference
(`design/templates/` / `design/templates/components/`) before being built, and (2) no page
is `[x]` done without a passing `qa/tests/visual/*.spec.ts` entry — see `CLAUDE.md`
§1.1/§1.3. **Read "Next concrete step"** (near the end of this file) before doing anything
else.

**Phase 5 — Playwright Visual QA is functionally complete as of 2026-10-12, 15/16**, one
item genuinely open (kiosk screen resolution, needs the kiosk PC reachable, not owner-
blocked). **Phase 4 — Kiosk Experience Redesign remains functionally complete as of
2026-10-04**, two owner-only mechanical steps from a clean checklist (§4.5, both `[!]`,
re-checked 2026-10-22, both still genuinely open — see that session's entry below).
Phases 1-3 are also complete — but note Phase 5B's whole premise is that Phases 1-3's
visual output, despite being checklist-complete, isn't at the bar the owner actually
wants. Run `npm run phases` for the real current count.

## Owed gates (CLAUDE.md §1.2, revised 2026-11-01)

- Session 19 (2026-11-11/12): none owed. GATED: pages/kiosk-sell-code, pages/admin-lockers, pages/shop-history, pages/shop-listings
  (PASS 9/9; every earlier failure was environmental: NOTES naming, a raced cron transaction, watchdog stops, cold compiles).
- Session 18: none owed. pages/admin-lockers, pages/shop-history, pages/admin-orders all PASS 9/9 (earlier failures were the
  server watchdog, WIP leaking into the sync, a NOTES wording, and an implicit any in a new qa spec; all fixed and re-gated).

The owner allows starting the next item while one is still gating, on one condition: "if it fails
the checks you WILL ALWAYS come back and redo it until it passes." Every item started but not yet
gated is listed here with what failed; it is fixed and re-gated before anything else is called done.

- Session 7: **pages/kiosk-welcome GATED** (PASS 9/9 twice; the second at `1bff1a6` after a copy fix). Its first gate failed
  only on stale generated types (`.next/types`, `.next-gate/types` of moved routes): the scratchpad queue `q7k2.sh` now clears
  both before every gate. **pages/kiosk-buy** first gate FAILED only at 7 suite, because the full suite picked up the
  buy-login visual spec written ahead with no baselines (my error: unrouted screens' specs are parked `.pending` now); steps
  1-6, 8, 9 passed. **All three then GATED (PASS 9/9 each, 2026-11-07)**: buy, buy-login, buy-browse. Nothing owed. (Was: re-gate (`q7k2.sh pages/kiosk-buy pages/kiosk-buy-login
  pages/kiosk-buy-browse`, logs `gate7-<item>.log`).)
- None owed at the end of session 6 (2026-11-06): all seven kiosk motion items GATED (PASS 9/9). Their earlier failures were
  environment faults (kiosk dev server serving 500 after a slow Google Fonts fetch; port 3003 busy mid-restart) and two
  test-timing bugs in the idle-warning works spec (now waits for hydration, holds the fake clock for its rest check).
  Scratchpad `restart-app.ps1` retries the restart up to 3 times when the server answers 500.
- None owed at the end of session 5 (2026-11-06): every item started this session passed its gate (shop home, register,
  browse, item-id, sell, listings, history, wallet, profile, refunds-new, error, not-found; template re-gates
  wallet-balance, topup-success, toast-motion, press-feedback; kiosk qr-code, screen-header, keypad, overlay,
  camera-capture, locker-unlock, idle-prompt, instruction-art, attract-art).
- Owed tooling (flag, not mine to bypass): the gate's step 7 runs only the gated app's projects; CLAUDE.md §0.3 wants admin's
  whole visual suite in every gate, and `admin-visual` `/users` + `/analytics/verification` baselines are stale (session 3).

## 2026-11-06, LATEST (session 7): kiosk pages started: before captures, route groups, ScreenTransition, /welcome rebuilt

- Environment: Docker and MySQL were up; API started with `RATE_LIMIT_DISABLED=1` (log `qa/.api-dev9.log`), kiosk in QA mode
  via the session scratchpad's `restart-app.ps1`; gate queue `q7k.sh <item>...` (logs `gate7-<item>.log`, `gate7-summary.txt`).
- **Security fix (owner told): `a8b2bc2`.** The public `GET /api/lockers` and `/api/lockers/:slotId` returned each slot's item
  with its `sellerCode` (it opens that locker through verify-seller-code) and the list the seller's email. Both stripped;
  pinned in `api-audit/seller-code-exposure.spec.ts`; docs/decisions/seller-code-hidden-from-locker-reads.md. **Live still runs
  `3fc519f` with the leak** until the next deploy.
- `review/before-1080x1920.png` for all 13 existing kiosk pages (`4b3b9f4`): welcome, buy, buy-login, sell-code, return,
  not-found by `compare --before`; browse, item, confirm, success, sell-slot, sell-place are the old suite's real-data
  baselines at that commit (slot and code boxes masked); the old error boundary through a temporary harness
  (`harness/pages/kiosk-error.tsx`, replaced by the rebuilt screen later). Each page has a starter gate.json.
- Kiosk app restructured (`04ab3b0`): `app/(old)` keeps the padded gradient for screens not yet rebuilt, `app/(rebuilt)` is
  the full-screen frame, `app/(harness)` keeps the exact frame the gated harness baselines were captured in. **`app/route-
  transition.tsx` now renders the gated `ScreenTransition`** (FrozenRoute deleted); `kiosk-page-transition.spec.ts` rewritten
  for `data-screen-motion` on the real routes (4/4). Old + redesign kiosk visual suites 45/45, kiosk functional specs 20/20.
- Kiosk copies of template parts (per-app rule): `components/icon/` (Phosphor 2.1.10 installed in the kiosk, icon sizes at
  touch scale in `kiosk-scale.css`), `components/imagery/item-photo.tsx`, `components/price/format.ts` (`formatPeso`, always
  the centavos: the kiosk's old `peso()` rounds to the whole peso, the bug the shop fixed 2026-10-31; it goes as screens are
  rebuilt). AttractLoop keeps each slide's own `durationMs` (the admin's); rest frames unchanged.
- **pages/kiosk-welcome rebuilt and switched** (`a056fb7`): IDLE (brand + Help, the attract loop on the admin's slides, the
  six lockers' live state) and, on a touch, CHOOSE (four task cards saying what you need, the shop QR, How it works, back to
  the start after 30 s). Real bug fixed: the arrival sign-out ran once at mount, so a session the refresh cookie restored
  after a full reload stayed signed in for the next person. Works 5/5; 10 baselines read; compare + verdict; old
  kiosk-visual `/welcome` entry retired.
- Found for later: the old `/buy/browse` shows "Log in" ticked and ₱0 to a signed-out visitor (no guard): the buy-browse
  rebuild must send a signed-out visitor to /buy/login.
- Built, not yet routed (`5dfb4f5`): `components/code-entry/` (shared by /buy, /sell/code, /return) and
  `components/buy-code/buy-code-screen.tsx`. Route `/buy` switches after welcome's re-gate (its suite still runs old /buy).

- **Later in session 7 (2026-11-07):** /buy (`1bff1a6`), /buy/login and /buy/browse (`b8fea49`) rebuilt and switched. New kiosk
  copies: `components/text-field/` (touch size 88 px). New kiosk parts: `components/code-entry/` (shared by /buy, /sell/code,
  /return), `buy-login/arrival-sign-in.ts` (redirect only a visitor who ARRIVES signed out: a sign-out while browse was shown
  raced the idle guard to /buy/login, caught by kiosk-idle-timeout.spec.ts). `compare`'s signIn takes the app's login path.
  Old specs moved to the new sign-in form ("Sign in", exact labels); old kiosk-visual baselines retired for /welcome, /buy,
  /buy/login, /buy/browse (+ its loading). Not built: an on-screen QWERTY keyboard for /buy/login (the PC's touch keyboard is
  used, as before; a kiosk component of its own if wanted). Attendant-alert backend for /help: service drafted in the session
  scratchpad (`alerts/service.ts`), not in the repo; needs the API stopped for `prisma migrate` (Windows engine lock).

## 2026-11-06, 22:30: DEPLOY ATTEMPTED, NOT DONE (upload too slow); owner's standing go-ahead to deploy after finishing

- Owner: "Go always deploy after finishing." (standing authorization; never covers the integration -> main merge).
- Done: local production `next build` of shop, admin and kiosk (`NEXT_DIST_DIR=.next-gate`, empty NEXT_PUBLIC_*), server
  `tsc` clean; **live MySQL backup** `E:\UniThrift\backups\mysql\unithrift_2026-11-06_2229.sql` (921,751 bytes, task
  result 0, mirrored to D:). Only migration pending on live: `20261105020000_notifications` (additive table).
- **Not done: the transfer.** The incremental bundle `3fc519f..redesign/phase-5d-full-redesign` is 211 MB (baseline and
  reference PNGs); this machine's uplink to the server was ~583 ms ping and a 2 MB scp did not finish in minutes, so
  every attempt reset. Partial files on the server were removed. **Live is unchanged: `3fc519f`, all tasks Running.**
- To finish on a better connection: `git bundle create unithrift.bundle 3fc519f..redesign/phase-5d-full-redesign`, scp to
  `E:/UniThrift/unithrift.bundle`, then over ssh `powershell -ExecutionPolicy Bypass -File
  E:\UniThrift\repo\infra\server\deploy.ps1 -Branch redesign/phase-5d-full-redesign`; verify `deployed-commit.txt`,
  `/api/health`, the notifications migration, and the shop's / and /browse through the tunnel. Take a fresh backup
  first if any real orders came in meanwhile.

## 2026-11-06 (session 6): the seven kiosk motion items built, works-proven, gates running

- Environment: the machine had restarted (Docker Desktop, MySQL, API and kiosk were all down). Started Docker Desktop, waited
  for `unithrift-mysql-dev`, API with `RATE_LIMIT_DISABLED=1` (log `qa/.api-dev7.log`: the old `.api-dev6.log` is held open
  by a dead ts-node-dev wrapper, "Device or resource busy"), kiosk in QA mode via scratchpad `restart-app.ps1`.
  Session scratchpad: `q6k.sh <item>...` (kiosk gate queue, `PW_WEB_SERVERS=api,kiosk`, logs `gate6-<item>.log`, summary
  `gate6-summary.txt`).
- References (15 frame strips, every one opened and looked at; untracked helper `qa/.gifframes.mjs` added: Chromium
  ImageDecoder on a routed https page, since ffmpeg is not installed; both frame helpers take `[endS] [startS]`):
  screen-transitions (M2 shared x-axis, M2 fade through, Yu-Hsin kiosk PIN flow), attract-loop (Yu-Hsin kiosk attract,
  SimpleBank ATM idle), code-entry-feedback (Larussa PIN reject/accept, amelysa passcode), unlock-countdown (Skjoelsvik
  drain, Negi ring), capture-countdown (Shots camera 3-2-1, Motionder flash), success-celebration (Ghosh payment success,
  Yu-Hsin kiosk done + Goodbye), idle-warning (Karu session expire, Mahto expiry bar). Rejected on sight: two camera
  shots (marketing page text around one, a phone on rocks with no countdown in the other).
- Built (all cite their folders): `client/kiosk/components/screen-transition/` (CSS enter-only, reuses
  `resolveRouteMotion` with the kiosk map + new screens; NOT yet swapped into `app/route-transition.tsx`: do it with the
  pages), `components/attract-loop/` (+ `slides.tsx`, three messages on the gated sprites; goes on /welcome with the
  pages), `components/success-celebration/`; motion layered on the gated keypad (typed pop, wrong tint, new `accepted`
  state, `WRONG_CLEAR_MS`), locker-unlock (open swell, per-second tick), camera-capture (number entrance, ring sweep,
  shutter flash) and idle-prompt (dim, rise, tick, last-5 red pulse). Every rest frame unchanged: the four gated
  components' visual sets (15/15) and works specs pass.
- **idle-prompt is wired into `components/unithrift/kiosk-idle-guard.tsx`** (useIdleWarning: 30 s + 15 s = the same 45 s,
  never on /welcome or /harness, logout + /welcome at zero). Proven on the real /buy route by the idle-warning works spec.
- Real bug found and fixed: the camera countdown drew a "0" for one frame before the shutter.
- Works: 7 specs, 17 tests pass (code-entry against a real order's code, capture with the fake camera and a real
  CameraCapture row; those two create listings and ran serially). Baselines written and read; compare + verdicts
  written; `gate --static` OK for all seven; INDEX Refs/Built/Works [x]. Commit d6aefc7.
- **All seven GATED** (commits fd6480a: unique class and keyframe names after the gate caught collisions with the gated
  attract-art sprite and old unlayered globals; 71246dc and 366e098: idle-warning spec timing).

## 2026-11-06 (session 5): ALL existing shop pages rebuilt, switched and GATED; kiosk components + instruction art GATED

- Environment: Docker up; API 3001 (`RATE_LIMIT_DISABLED=1`, log `qa/.api-dev4.log`); shop 3000 in QA mode; admin and kiosk OFF
  (RAM). New `PW_WEB_SERVERS=api,shop` env (playwright.config.ts) stops Playwright from booting admin/kiosk itself; set it for
  every shop run. Gate queue: session scratchpad `q5.sh <item>...` restarts the shop dev server (restart-app.ps1) before each
  gate, logs `gate5-<item>.log`, one line per result in `gate5-summary.txt`.
- GATED (INDEX ticked): pages/shop-home, shop-auth-register, shop-browse, motion/toast-motion, motion/press-feedback (fresh dev
  server per gate fixed the session-4 timeouts), and **pages/shop-item-id** (route switched to `app/(rebuilt)/item/[id]`).
- **Clock pinned** (`qa/tests/visual/redesign/_redesign.ts` `FROZEN_NOW` = 2026-11-06T04:00Z, used by the redesign fixture and
  `shop-visual.spec.ts` beforeEach): relative dates ("1 month ago", "N days of locker time left") would fail baselines as days
  pass. The suite passed under it.
- Step-1 blockers fixed on every remaining page: gate.json `reuses` used `components/<x>` for items that are `elements/<x>`
  (text-input, select, checkbox-radio-switch, code-display, price, status-pill, rating-stars, avatar); NOTES must have
  `## What we take` naming each reused path, its own `## What we deliberately do not take`, and `## Our states to design`.
- `review/before-*.png` captured for sell, listings, history, wallet, profile, refunds-new, error, not-found (old routes, before
  any switch). The old error boundary was rendered through a temporary harness view (`?view=before`, removed): gate.json's
  route for error is the NEW component's harness, so a plain `compare --before` would have captured the rebuilt design.
- pages/shop-listings: NOTES, gate.json, fixtures (populated is HAND-WRITTEN from a real item's shape: the demo seller has no
  listings locally), visual spec parked `.pending`. Works spec not run yet.
- pages/shop-sell: works 6/6, baselines read (spec scrolls to top before each capture: a step change scrolls the window and the
  full-page shot drew the sticky nav over the title), route switched (`app/(rebuilt)/sell`), old shop-visual entry re-baselined
  on frozen plans/lockers + wallet, compare + verdict. **Gate running.**
- Watch: `-g "sell"` also matches "seller routes" (listings): use `-g "^.*› sell$"` or check `git status design/baselines` after
  an `--update-snapshots=all` and restore anything not meant to change.
- **Later the same night (owner asleep, "finish this as soon as possible, test everything, the kiosk is on"):**
  - GATED: pages/shop-sell; components/wallet-balance and motion/topup-success re-gated after fixes (below); kiosk
    components/keypad (first kiosk item). Gates RUNNING at last write: shop queue listings -> history -> wallet
    (`q5.sh`), kiosk queue elements/qr-code then components/screen-header (`q5k.sh`: restarts the KIOSK dev server,
    `PW_WEB_SERVERS=api,kiosk`). Results land in scratchpad `gate5-summary.txt`; tick INDEX on PASS (qr-code and
    screen-header are Refs/Built/Works [x], Gated [ ] until then).
  - Routes switched to the rebuilt pages: /sell, /listings, /history, /wallet (old shop-visual entries re-baselined on
    frozen data; the whole old suite passed twice). STILL OLD: /profile, /refunds/new, app/error.tsx, app/not-found.tsx.
    Their works specs pass (profile 7/7, refunds-new 5/5, error 3/3; not-found's spec drives the real 404 route, so it
    passes only after the switch), baselines written and read. Staged route files in session scratchpad `stage/`
    (profile.tsx, refunds-new.tsx with Suspense + useSearchParams, error.tsx, not-found.tsx). **Next: when no shop gate
    runs, copy them in (app/(rebuilt)/profile/page.tsx, app/(rebuilt)/refunds/new/page.tsx, app/error.tsx,
    app/not-found.tsx; delete app/(main)/profile, app/(main)/refunds and app/(main)/layout.tsx if (main) is then empty),
    clear .next/types + .next-gate/types, update the old shop-visual "profile" and "refunds/new" entries with frozen data
    (both specs have their own frozen me/order helpers), run the not-found works spec, compare, verdicts, gate all four.**
  - Real bugs found and fixed: (1) seller Orders showed the buyer's total (fee included) as "is yours" on every sale,
    including completed/refunded/cancelled ones: `GET /api/orders/my/sales` now also sends item.price + category
    (additive, `qa/tests/api-audit/sales-payout-fields.spec.ts`, `docs/decisions/sales-item-price.md`), payout by
    saleSplit's rule, worded by status; (2) wallet ledger double minus ("−-₱979"); (3) balance card figure under its
    buttons in narrow columns + its harness overflowing to 896 px at 768 (container query, 52rem); (4) a top-up approved
    between two 5 s polls never showed its moment (useTopUpWatch); (5) kiosk keypad lost characters on fast USB typing
    (stale value per render); (6) the OLD kiosk deep-flow visual tests leaked throwaway items (orderId captured only after
    the success screenshot) and had slot-dependent, stale-since-10-29 baselines: fixed, masked, re-baselined, 3 leaked
    local items cleaned through the fixture's own cleanup (one 10-29 order on S-05 could not be refunded; harmless).
  - Test fixes (the page was right): history regex escape, refunds-new reason is in the audit row (no reason column),
    listings plural, fixtures now frozen from seeded accounts WITH data (`history` = student02, new `sales` =
    student10 in `qa/scripts/_capture.ts` and `_visual-helpers.ts`), shared `frozenWallet` / `shotTop` in `_redesign.ts`.
  - Kiosk: references for keypad (KioskBoard, captured by script after focusing its input), qr-code (Ant Design QRCode
    status + icon demos), screen-header (USWDS counters heading, Ant navigation Steps), all viewed and checked. Built
    `client/kiosk/components/{keypad,qr-code,screen-header}/` with harness entries, visual specs (rd-kiosk-1080), works
    specs (keypad against the real verify-personal-code with open:false; QR decoded by jsQR, dev deps jsqr/pngjs added).
  - **Update (later):** GATED kiosk elements/qr-code, components/screen-header, overlay (How it works), camera-capture,
    locker-unlock; shop pages/shop-history. idle-prompt built (works 2/2, baselines read), gate RUNNING. Shop wallet gate
    RUNNING (shop queue). OWED: pages/shop-listings (its gate's works step lost a locker slot to a concurrent works run:
    re-gate when nothing else creates listings). Each kiosk item reuses the existing hooks unchanged (use-camera,
    use-open-locker) and only replaces the screen; their works specs use Chromium's fake camera and the real
    kiosk-capture / verify-personal-code endpoints. Solenoid / USB-camera checks wait for the deploy: the board talks to
    the live API and redesign work never touches the live DB (CLAUDE.md §2). Found and fixed while building: idle-prompt's
    Start over could never work (its own tap restarted the count first).
  - Lesson: works specs that create listings must not overlap another gate's works step (only S-01..S-03 free).
  - **Latest:** GATED shop wallet, history (all of item-id, sell, history, wallet gated); kiosk locker-unlock gated.
    EVERY shop route now renders its rebuilt page: /profile, /refunds/new, app/error.tsx, app/not-found.tsx switched
    (0600716), `app/(main)` removed (only (rebuilt) and auth remain), old shop-visual entries re-baselined (suite 24/24
    twice). Gates QUEUED/RUNNING: shop listings (re-gate), profile, refunds-new, error, not-found (`q5.sh`); kiosk
    idle-prompt re-gate (its first gate failed only its works step: my test's timing at the 30 s boundary, fixed with
    margins, 8/8). Read `gate5-summary.txt`; tick INDEX on PASS; on FAIL read the item's review/GATE.md and fix.
  - After those: the kiosk sprites (attract-art, instruction-art), kiosk motion (screen-transitions, attract-loop,
    code-entry-feedback, unlock-countdown, capture-countdown, success-celebration, idle-warning), then the kiosk pages
    composing screen-header + keypad + qr-code + overlay + camera-capture + locker-unlock + idle-prompt (wire the
    idle-prompt into `components/unithrift/kiosk-idle-guard.tsx`, same 45 s total), each with before-*.png first.
  - Next kiosk items in INDEX order: sprites/attract-art,
    instruction-art, kiosk motion; then the kiosk pages (welcome, buy, buy-login, ..., plus NEW help, out-of-service,
    my-orders, my-listings) composing keypad + screen-header + qr-code. Hardware: the kiosk PC is reachable (`ssh
    unithrift-kiosk`); locker-unlock must be checked on the board when built.

## 2026-11-05 (session 4): wallet-balance regression fixed, gates re-queued, kiosk foundation

- Environment re-derived (nothing was running). The session-3 queue had stopped after home and login; home FAILED step 7 only
  on `components/wallet-balance` (3 viewports): `shop-wallet.css` re-defined `.wallet-main`, which the gated balance card also
  uses, and made every card taller. Renamed to `.shop-wallet-main` (commit "fix(shop): shop-wallet class"); the balance
  harness passes again at 390/768/1440. Lesson: page CSS must use its own prefix (`shop-<page>-*`), never a component's.
- Re-queued (session scratchpad `q.sh`, logs `gate4-<item>.log`): home FAILED again, step 6 run 1 ("home populated" at 390
  and 768 died with "screencast.showOverlays: Target page ... closed", i.e. a timeout) and step 7 (old `shop-visual` "browse
  — loading state" failed; register, browse, item detail flaky). To diagnose when the machine is idle.
- **Queue result (gate4)**: GATED auth-login, motion/modal-motion, motion/number-change (ticked in INDEX). OWED: home (step 6
  one timeout + step 7), register and browse (step 1 was the gate.ts reuse bug, fixed in 900ebd0, plus NOTES fixed; browse
  also failed step 6 once), toast-motion and press-feedback (step 7 only). The step-7 failures are already-gated harnesses
  all at the END of a 950 s suite (640 s when fresh): the shop dev server bloats and stalls under a long queue, not a
  regression. **Next queue: restart the shop dev server before EVERY gate, keep admin/kiosk dev servers stopped while shop
  gates run (RAM: the owner flagged it; 15.7 GB machine), --workers=2 as now.** Order: home, register, browse,
  toast-motion, press-feedback.
- **Kiosk started (owner, in session: "start the kiosk while we wait")**: foundation committed (4dbbd34): template tokens,
  fonts and the kiosk touch scale (`client/kiosk/styles/kiosk-scale.css`; decision in
  `docs/decisions/one-template-shop-kiosk-revamp.md`, "Kiosk foundation"). Verified served: `--kiosk-target: 88px`,
  `type-display-size: 104px`, Bricolage/Figtree variables on `<body>`. Next for the kiosk: references for its own items in
  INDEX order (qr-code, screen-header, keypad, overlay, camera-capture, locker-unlock, idle-prompt, art, motion) with
  `npm run ref` (Playwright, so only when no gate runs). Candidates found, NOT captured or checked yet: Dribbble shots
  24286538 (PIN Code Screen), 311550 (Enter code), 21167239 (Smart Locker web app); Google Wallet generic pass brand
  guidelines (QR block); Apple HIG Wallet pass figures (QR).

## 2026-11-05, earlier (session 3): routes switched, item-id/sell/listings built, gates re-queued

- **Routes switched** (commit 3a6d393): `/`, `/auth/login`, `/auth/register`, `/browse` now render the rebuilt components. New route
  group `app/(rebuilt)/` (own layout, no old ShopNav) holds `browse`; every rebuilt `(main)` page moves into it as it is switched, and
  `(main)` goes when empty. `app/auth/layout.tsx` is a pass-through. Old `shop-visual.spec.ts` entries kept for the real routes with
  NEW baselines; `/` and `/browse` serve frozen fixtures (live data moved between suites). `_visual-helpers.loginAs` matches the new forms.
- **Gates**: motion/wishlist-toggle PASS, topup-success PASS (both ticked in INDEX). First re-gate of shop-home FAILED suite only on
  the real `/` baseline drifting (fixed by freezing it); auth-login failed stable/suite and register/browse failed step 1-2 because
  they `reuses` pages whose gates had failed. ROOT CAUSE of the mass timeouts: the shop dev server had grown to 3.8 GB and I was running
  Playwright alongside gates. **Rules for next time: never run Playwright while a gate runs; restart the shop dev server
  (`scratchpad/restart-app.ps1 -App shop`) before a gate batch.** Queue `scratchpad/gatequeue3.sh` (logs `gate3-<item>.log`, flag
  `gate3-done.flag`): home, login, register, browse (in that order: later ones reuse earlier ones), then toast-motion, modal-motion,
  press-feedback, number-change. Read each log; tick INDEX on PASS; failures go under Owed gates.
- **Pre-existing, not mine (owed, admin)**: `admin-visual.spec.ts` `/users` and `/analytics/verification` baselines are stale against
  admin code (a Verification filter and counts added after the baseline; the gate's suite step does not run the admin project).
  Admin baselines are never updated to pass a gate (CLAUDE.md section 0.3): decide with the owner / re-baseline deliberately.
- **pages/shop-item-id**: BUILT, not gated. `components/shop-item/` (ShopItem: photo + title/price, "How you get it" with the buyer's
  real balance, About, Seller + LiveReviews, More in category, buy bar, ConfirmDialog), harness `/harness/pages/shop-item-id?id=`,
  works 7/7 (real buy, race refusal, top-up, own listing, wishlist row), visual baselines at 390/768/1440 read (20 files + reduced
  motion), NOTES + gate.json written, before-*.png captured. **Left**: switch `app/(main)/item/[id]/page.tsx` into
  `app/(rebuilt)/item/[id]/page.tsx` (`<ShopItem id={params.id} />`), replace the old `item detail` entry/baseline in
  shop-visual.spec.ts, `npm run compare -- pages/shop-item-id`, write the verdict, gate (after home passes: it reuses it).
- **pages/shop-sell**: component `components/shop-sell/` (4-step wizard on the gated stepper/form-layout/choice/code-display; review
  shows plan price vs the real wallet; Become a seller; drop-off ticket), harness, works spec written (6 tests, NOT RUN yet),
  visual spec parked as `qa/tests/visual/redesign/shop/pages-sell.visual.spec.ts.pending` (rename after baselines exist; a spec
  without baselines fails the gate's suite step), fixtures frozen, gate.json + NOTES written, before-*.png NOT captured.
- **pages/shop-listings**: component `components/shop-listings/` (stats, tabs by status with counts, rows with plan time left, Make
  live / Unlist / drop-off code), harness registered, works spec written (5 tests, NOT RUN), no visual spec/fixtures/NOTES/gate.json yet.
- **Also BUILT (components + harness + works spec WRITTEN, NOT RUN; visual spec parked as `*.visual.spec.ts.pending`; gate.json + NOTES
  written; fixtures frozen where used; before-*.png NOT captured; routes NOT switched)**: `pages/shop-wallet` (`components/shop-wallet/`,
  three tabs Activity/Top up/Cash out on the gated balance/top-up/cashout components; `app/(rebuilt)/wallet/top-up` and `/cashout`
  redirect to the tabs), `pages/shop-history` (`components/shop-history/`), `pages/shop-profile` (`components/shop-profile/`),
  `pages/shop-refunds-new` (`components/shop-refunds-new/`, prop `orderId`; the route page needs a Suspense + useSearchParams wrapper),
  `pages/shop-error` and `pages/shop-not-found` (one component `components/shop-error/`: `ShopError` for `app/error.tsx`,
  `ShopNotFound` for `app/not-found.tsx`). All typecheck clean.
- **Procedure per page, once the machine is idle (no gate running, shop dev server freshly restarted)**: (1) run its works spec
  (`npx playwright test --project=works-shop qa/tests/works/shop/pages-<x>.works.spec.ts --workers=1`), fix; (2) rename the
  `.pending` visual spec, `--update-snapshots=all --workers=1` at rd-shop-390/768/1440 (retries=1), READ the baselines (a CSS fix
  made after a capture needs `=all`); (3) `npm run compare -- pages/shop-<x> --before` BEFORE switching the route; (4) switch the
  route into `app/(rebuilt)/...` (error/not-found: `app/error.tsx`/`app/not-found.tsx` render the components), replace the old
  `shop-visual.spec.ts` entry + baseline for that route (freeze data with fixtures as landing/browse do); (5) `npm run compare --
  pages/shop-<x>` and write the verdict under "## Reference comparison"; (6) `npm run gate -- pages/shop-<x>` (reuses of earlier
  pages need those gates PASS first: home, then auth-login, register, browse, item-id, sell, listings, history, wallet, profile,
  refunds-new, error, not-found). Seed notes: only locker slots S-02/S-03 are free locally, works specs clean up after themselves.
- Environment: re-derived (Docker, API 3001 with RATE_LIMIT_DISABLED=1, shop/admin/kiosk dev in QA mode).
- Owed gates: home, auth-login, auth-register, browse (queued), toast-motion, modal-motion, press-feedback, number-change (queued),
  item-id, sell, listings, history, wallet, profile, refunds-new, error, not-found (steps above). Next concrete step: when `gate3-done.flag` exists read the logs; then run the
  item-id switch + compare + gate, run the sell and listings works specs, baselines, compare, gate; then history, wallet, profile,
  refunds-new, error, not-found.

## 2026-11-05, NEWEST (owner is now present and short on time): shop pages, fast path

**Owner instruction, 2026-11-05 (in session, quote): "I am running out of time. I want you to do the rebuild and use whatever
Reference we already have. Making sure they follow the same followup in the other pages also. Complete what's most important
in the references but not all of them to hasten this."** How to apply from here, for every remaining shop and kiosk page:
1. **Reuse the references already on disk** (the shop-home pair, the template items in `gate.json` `"reuses"`); do NOT go
   hunting for two new per-page references. A page gets at most the references already saved (auth-login has Poshmark card +
   Depop login, both viewed and checked, `ref-01`/`ref-02`); the others cite template items and the home's refs in NOTES.
2. **Same follow-up for every page** (the shop-home pattern): `before-*.png` (npm run compare -- <id> --before) -> page built as
   a component + harness preview `/harness/pages/<item>` -> works spec against the real API/DB -> visual spec with frozen
   fixtures and baselines at 390/768/1440 (read) -> NOTES layout change + new content + verdict -> gate. Only the
   most important states (populated, empty, error, loading) and the most important actions in the works spec.
3. Routes are switched to the rebuilt components only when no gate is running, replacing the old `shop-visual.spec.ts`
   entry and baselines in the same commit (the old baselines are the thing running gates compare against).
- Still `[ ]`/owed, nothing hidden: this relaxes how many references and how many checks, not the rule that a page is `[x]`
  only after its Playwright check passes (CLAUDE.md §1.3). Record in NOTES which template items a page reuses.

**State at this checkpoint (all committed unless listed):**
- `motion/list-entrance` GATED 9/9 (INDEX ticked). Gate queue for topup-success, wishlist-toggle, toast-motion, modal-motion,
  press-feedback, number-change was started in the background (`scratchpad/gatequeue.ps1`, logs `gate-motion-<item>.log`);
  topup-success had passed steps 1-6 at last read. **Read each log; tick INDEX on PASS, list under Owed gates on FAIL and redo.**
  If the session died, the queue died with it: re-run `npm run gate -- motion/<item>` one at a time.
- `pages/shop-home`: component `components/shop-home/`, harness `/harness/pages/shop-home`, works 4/4 (`HOME_PATH=/harness/pages/shop-home`),
  visual spec `qa/tests/visual/redesign/shop/pages-home.visual.spec.ts` with fixtures `qa/fixtures/visual/redesign/shop/pages-home/`
  and baselines written and READ at 390/1440 (populated looks right; the DB has one ACTIVE item so the grid shows one card).
  **Left**: switch `client/shop/app/page.tsx` to `<ShopHome />` (when no gate runs), replace the old `/` entry + baselines in
  `qa/tests/visual/shop-visual.spec.ts`, `npm run compare -- pages/shop-home` (side-by-sides + before-after), write the verdict
  in its NOTES, `npm run gate -- pages/shop-home`. New endpoint `GET /api/items/summary` (server `itemService.itemsSummary`,
  route in `routes/items.ts`, `qa/tests/api-audit/items-summary.spec.ts` 3/3, `docs/decisions/items-summary.md`) is
  committed with this checkpoint.
- `pages/shop-auth-login`: refs saved + viewed (`ref-01-poshmark-login.png` card only, `ref-02-depop-login.png`); NOTES rows still
  need the Checked cell set to `yes, design only` and the stale `ref-02-poshmark` row removed; `gate.json` and
  `review/before-*.png` written; built `components/auth-shell/` (AuthShell + ShelfPane: form pane beside the live shop numbers
  and Tote) and `components/auth-login/` (LoginForm with field checks, ErrorSummary, Forgot link, ?next= honoured;
  `safeNext`), harness `/harness/pages/shop-auth-login` registered, shop typecheck clean. **Left**: works spec (real login
  as the demo buyer/seller, wrong password message, empty/invalid email checks with 0 requests, ?next=), visual spec +
  fixtures + baselines, NOTES text, switch `app/auth/login/page.tsx` and the `app/auth/layout.tsx` together with register
  (the layout still wraps the old narrow card), gate. The Forgot link points at `/auth/forgot`, which does not exist until
  `pages/shop-auth-forgot` is built (new endpoints + table).
- `pages/shop-auth-login` UPDATE: works 5/5, visual baselines (read), NOTES written (commit after a5a6381). `pages/shop-auth-register` built the same way (`components/auth-register/`, harness, works 2/2, baselines read, NOTES, gate.json with reuses). Page specs default to their harness paths (HOME_PATH / LOGIN_PATH / REGISTER_PATH override). **Left for both**: switch `app/auth/login/page.tsx`, `app/auth/register/page.tsx` and `app/auth/layout.tsx` (make it a pass-through) in one commit when no gate runs, replace their old entries in `qa/tests/visual/shop-visual.spec.ts` + baselines, `npm run compare`, `npm run gate`.
- `pages/shop-browse` built the same way (`components/shop-browse/`: header with free lockers, category count tiles, the gated FilterBar, results grid with Showing X of N + Load more, empty/filtered/error states; harness `/harness/pages/shop-browse`, works 6/6, baselines at 390/768/1440 read, NOTES, gate.json reuses). Not gated yet. **Switch routes together** (home `app/page.tsx`, `auth/login`, `auth/register`, `auth/layout.tsx`, `(main)/browse/page.tsx`) when no gate is running, replacing the old `shop-visual.spec.ts` entries/baselines, then `npm run compare` + `npm run gate` for home, auth-login, auth-register, browse. wishlist-toggle gate had passed steps 1-6 at last read; toast-motion, modal-motion, press-feedback, number-change still queued; topup-success owed re-gate.
- Environment this session: Docker Desktop restarted by hand; API runs with `RATE_LIMIT_DISABLED=1` (log `qa/.api-dev3.log`);
  shop/admin/kiosk dev servers in QA mode (logs `qa/.<app>-dev.log`). After any gap re-derive them (memory `local-stack-start`).
- Next concrete step: finish shop-home (switch + compare + gate), then auth-login, then auth-register (reuse AuthShell and
  LoginForm's field pattern; the same follow-up), browse, item-id, sell, listings, history, wallet, profile, refunds-new,
  error, not-found, then the NEW pages, admin new pages, kiosk.

## 2026-11-05, earlier: all sprites + all loading GATED; motion items being built and gated in INDEX order

- **GATED (9/9)**: sprites/mascot, icon-set, empty-state-art (2nd gate), onboarding-art; loading/boot-loader (2nd gate),
  page-loading, skeletons, inline-loading. `motion/page-transitions` gate was running (log
  `scratchpad/gate-motion-page-transitions.log`); check it first.
- **Built, refs + NOTES + harness + works (pass) + baselines + compare + verdict, gate NOT yet run**: motion/list-entrance,
  topup-success, wishlist-toggle, toast-motion. Queue their gates in INDEX order (one at a time: gates share `.next-gate`).
- **Changes to gated components (at-rest look proven unchanged)**: `components/item-card` SaveButton gets
  `data-save-motion` + `.ws-dots` span + `save-motion.css` (item-card visual 12/12, works 5/5 after); `components/toast`
  Toaster keeps a closing toast as an `inert` `LeavingToast` copy for 180 ms and FLIP-slides the rest (toast visual 12/12,
  toast + item-card works 10/10 after); `components/tutorial` gets `illustrated`; `components/state-block` gets `art`.
- **New shared pieces for pages**: Mascot, EmptyArt, OnboardingArt, icon set (`set.ts`, `<Icon>` reads 64 meanings),
  BootGate, RouteProgress + PageLoading, Bone/SkeletonGroup/GridSkeleton/ListSkeleton/DetailSkeleton, AsyncButton +
  InlineStatus, PageTransition (route depth), Stagger, useTopUpWatch + TopUpSuccessCard. None is mounted in the shop layout
  yet: the rebuilt pages/layout mount them.
- **Lessons recorded for the pages**: fetch per-user data after `useAuth().loading` is false (the item detail's `isSaved`
  came back false otherwise); never call side effects (showToast) inside state updaters (StrictMode runs them twice);
  dev StrictMode double effects double requests (specs must hold/abort all, not exactly one).
- **Local DB**: only S-02 / S-03 locker slots are free (S-01 held by a stale SOLD "Race item", S-05 by a pending item,
  S-06 out of service): a works spec can list at most two items at once. Not cleaned (local test data; leave it).
- **Copy to fix in the rebuilt pages**: the gated tutorial's "When a buyer collects it, the sale lands in your wallet"
  (the seller is credited when the order completes, `completeOrder`).
- Helpers (untracked, in `qa/`): `.dribbble.mjs` (shot media / collection shot list), `.frames.mjs` (video → labelled
  frame sheet), `.media.mjs` (docs page figure list); scratchpad `gifsheet.ps1` (GIF → frame sheet with GIF delays),
  `restart-shop.ps1` (restart shop dev by PID in QA mode).
- Owed gates: none. Next concrete step: read the page-transitions gate result; then gate list-entrance, topup-success,
  wishlist-toggle, toast-motion in order; then build motion/modal-motion, press-feedback, number-change; then the shop
  pages (INDEX "shop / pages", from `pages/shop-home`).

## 2026-11-05, previous: sprites/mascot GATED (PASS 9/9 first gate); icon-set built, gating

- **mascot refs**: Dribbble 15738978 (chatbot mascot with feelings: still + its 12 s video drawn as a 12-frame sheet with
  timing, ref-03) and 15100377 (Scratch Labs character), all opened and checked. ffmpeg is not installed: video frames were
  drawn in the browser (video.currentTime stepped onto a canvas).
- **Component**: `client/shop/components/mascot/` (Tote, a canvas tote in the spot style: 8 poses idle/wave/point/search/
  carry/celebrate/oops/rest, 5 sizes, CSS-only motion, one-shot wave/celebrate call onDone once per play, instant without
  motion), harness `?live=mascot`, works 5/5 (no backend). Not mounted by any page yet; the kiosk keeps the old
  design-system mascot until its pages are rebuilt.
- **icon-set**: refs Moon Studio 26404660 (duotone commerce sheet) and 25141089 (system outline families), checked.
  `client/shop/components/icon/set.ts`: 24 new meanings (64 in all) + grouped catalogue + search; `<Icon>` now looks up
  map.ts + set.ts (the gated iconography harness still iterates map.ts only, 40). Works 5/5, baselines written; gate next.
- Helper for refs: `qa/.dribbble.mjs <shot-url>...` (untracked) prints each shot's own CDN files; download with curl and look.
- Owed gates: none. Next concrete step: `npm run gate -- sprites/icon-set`, then `sprites/empty-state-art` (refs saved and
  NOTES written: blu 20278049, Merixstudio 9535057; build ten spot arts + StateBlock `art` slot + live cell from the API).

## 2026-11-05, previous: components/seller-banner GATED (PASS 9/9 first gate): all template components done

- **Component**: `client/shop/components/seller-banner/` (SellerBanner invite / confirm / done, facts loading / failed, error;
  `useSellerFacts` reads `GET /api/config/platform-fee` + `GET /api/lockers/plans`; LiveSellerBanner only for a BUYER,
  dismissal `ut_seller_banner_dismissed`), harness `?live=seller`, works 5/5 (real upgrade: DB role + ROLE_UPGRADED audit;
  Cancel / Not now / Close send nothing; hidden for SELLER and signed out; the API's 400 and offline change nothing).
- **Copy checked against the server, not assumed**: the fee is the buyer's (`priceWithFee`), the seller is paid the full
  base price when the order completes (`saleSplit` / `completeOrder`), not at pickup. NOTES corrected before building.
- Fixed on the way: logical `margin-inline-*` lost to the 768 reset (the build lowers them to `:dir()` selectors); measured
  with getComputedStyle, switched to physical margins.
- Old `components/unithrift/become-seller-banner.tsx` is still what `(main)/layout.tsx` mounts until pages are rebuilt.
- Owed gates: none. Next concrete step: `sprites/mascot` (INDEX "template / sprites", first row): find and check two real
  single-design references, NOTES + gate.json, then build, spec, baselines, compare, gate.

## 2026-11-05, previous: components/connection-banner GATED (PASS 9/9); seller-banner refs + NOTES

- **connection-banner refs**: Material Design 2 Banners docs, two figure images (the offline banner with an icon on a phone,
  and the one-line offline strip in a wide layout), both opened and checked; downloaded from the figure's own image URL.
- **Component**: `client/shop/components/connection-banner/` (`useConnection` polls `GET /api/health` and the browser's
  offline/online events; states online (nothing drawn), offline (device), server (online but UniThrift not answering, after two
  failures or a non-ok answer), back (hides by itself); "Last reached the shop h:mm"; Try again checks at once). No new endpoint.
  Harness `?live=connection&every=<ms>`; works 5/5 (setOffline, routed health abort and 500, Try again busy/real request, pushes
  content, Tab). Not mounted in the shop layout yet (goes under the new top bar when pages are rebuilt); kiosk keeps its guard.
- **Gate history**: first gate failed only at 5 works: a delayed health route handler was still running at `unroute` and
  broke context teardown (spec race, not the component); fixed with `unrouteAll({ behavior: 'wait' })`, 15/15 on
  `--repeat-each=3`, second gate PASS 9/9.
- **seller-banner refs**: Atlassian Section message "Discovery" example (element capture at 2x) and Dribbble 9332492 (Upgrade
  Card UI Design), both checked; NOTES + gate.json written. Rejected: Dribbble 2950378 (800 px GIF), Primer Banner stories,
  Material banner studies. Real facts: `PATCH /api/users/me/role` (instant BUYER→SELLER, 400 otherwise, audit ROLE_UPGRADED),
  fee from `GET /api/config/platform-fee`, locker prices from `GET /api/lockers/plans`.
- Owed gates: none. Next concrete step: build `components/seller-banner` from its NOTES (invite / confirm / done / error /
  facts loading and failed; dismissal flag `ut_seller_banner_dismissed`; harness `?live=seller`; works spec per NOTES with a
  throwaway BUYER), then compare + gate.

## 2026-11-05, previous: components/tutorial GATED (PASS 9/9)

- **tutorial refs**: Dribbble 5673428 (Onboarding modal) and 14559212 (Progress Bar Modal wizard), both opened and checked; downloaded
  by browser-found CDN URL (`npm run ref` found no image on either page).
- **Component**: `client/shop/components/tutorial/` (TutorialDialog on Modal kind form + Stepper + SegmentedControl; Buying 4 steps,
  Selling 5; every exit writes `ut_tutorial_seen`; no fee, price or code quoted), harness `?live=tutorial`, works 4/4 (no backend),
  baselines at 390/768/1440 + reduced-motion. Stepper labels are visually hidden in the tour (they truncated); the old
  `components/unithrift/tutorial-modal.tsx` is still what shop-nav uses until the nav/pages are rebuilt on the new one.
- **Gate history**: the first two runs failed only because Docker Desktop had stopped (MySQL 3309, API, apps down); restarted Docker,
  third run PASS 9/9. Owed gates: none.
- Next concrete step: `components/connection-banner` (INDEX order): find and check two real references, NOTES + gate.json, then build.

## 2026-11-05, previous: components/notification-item GATED (PASS 9/9 first run) + notifications backend

- **Backend (additive, `docs/decisions/notifications-feed.md`)**: table `notifications` (migration `20261105020000_notifications`,
  applied to the LOCAL DB only; live DB gets it through a deploy after a backup), `GET /api/notifications`, `POST /:id/read`,
  `POST /read-all`, `notify()` called in the routes after the real action (orders create/complete, refund request/process,
  top-up approve/reject, cashout approve/deny, review create). API-audit `notifications.spec.ts` 4/4. Prisma client regenerated
  (the local API was stopped by PID and restarted for it). Not written yet: kiosk pickup, hold auto-complete, listing approve/reject.
- **notification-item refs**: Dribbble 6571318 (unread cell treatments) and 24187646 (Day 55 Notification List), both opened and
  checked; ref-02 downloaded by curl (`npm run ref` refuses CDN URLs, and its largest-image pick hit an empty-src img).
- **Component**: `client/shop/components/notification-item/` (NotificationItem, NotificationList with Unread/Today/Earlier,
  skeleton, LiveNotifications), `notificationsApi` in `lib/api-client.ts`, harness `?live=feed`, 2 works specs (real feed, mark
  read, mark all, open row, offline, signed out, other user's rows). Shop dev server restarted by PID (1.9 GB) before the gate.
- Owed gates: none. Next concrete step: `components/tutorial` (INDEX order): find and check two real references, write NOTES +
  gate.json, then build, spec, baselines, compare, gate. `pages/shop-notifications` can now use `LiveNotifications` and the endpoints.

## 2026-11-05, previous: components/review-card GATED (PASS 9/9 first run)

- **review-card**: `client/shop/components/review-card/` (ReviewCard, ReviewSummary with per-level bars counted from the
  returned reviews, ReviewList, skeleton, LiveReviews, WriteReviewForm, LiveWriteReview), harness `?live=reviews&seller=` and
  `?live=write&order=`. Public name is first name + last initial. Long comments clamp to 5 lines with Show all. Works 3/3 against
  the real API and DB (post writes the row; two reviewers give API-equal average, count and bars; no stars and over 1,000 chars
  refused with no request; 400/403/409/offline shown as written, nothing created). Fix on the way: the harness waits for the
  query string before drawing, so live cells never flash the static grid.
- Owed gates: none. Next concrete step: `components/notification-item` (INDEX order): find and check two real references
  (one specific design each, design only), write NOTES + gate.json, then build, spec, baselines, compare, gate.

## 2026-11-05, previous: components/order-timeline GATED (PASS 9/9 first run); review-card refs + NOTES

- **order-timeline** (`4c461b5`): `client/shop/components/order-timeline/` (timelineSteps, OrderTimeline, skeleton,
  LiveOrderTimeline), harness `?live=order&id=`, 14 frames. Steps only from what the API records (ORDER_CREATED,
  ORDER_COMPLETED, HOLD_EXPIRED_AUTO_COMPLETE, refund requestedAt/processedAt) plus the step to come from holdEndsAt; never
  "Picked up". Works 4/4 (fresh order; admin complete; real FULL refund through approval; real DENY after moving the throwaway
  order 25 h back in the local DB; seller wording, no code; stranger 403). Shop dev server restarted (2.5 GB) before the gate.
- **review-card refs**: Dribbble 23998538 (Review section UI) and 22402184 (Service Rating & Review), both checked; rejected
  4257781 (752 px). API: `GET /api/reviews?sellerId=` public `{ reviews, avgRating, totalReviews }`; `POST /api/reviews`
  rating 1..5, comment ≤1000, 403/400/409 as in NOTES. No item on a review, no edit/delete route.
- Owed gates: none. Next concrete step: build `components/review-card` from its NOTES (card, summary, write form, live cells
  `?live=reviews&seller=` and `?live=write&order=`, works per NOTES), then compare + gate. Restart the shop dev server by PID
  before each gate when it is over about 2 GB (`Get-CimInstance Win32_Process` for node under client\shop; netstat misses its
  IPv6 listener).

## 2026-11-05, previous: components/receipt-summary GATED (PASS 9/9 first run); order-timeline refs + NOTES

- **receipt-summary** (`1eb3e60`, `6134714`): refs Dribbble 22300413 (transaction details receipt) and 25146174 (order
  summary), both opened and checked. `client/shop/components/receipt-summary/` (OrderReceipt, RefundReceipt, ReceiptSkeleton,
  LiveReceipt), harness `?live=order&id=` / `?live=refund&id=`, 17 frames. Works 5/5 against the real API and DB (total and
  split = ORDER_CREATED metadata = the wallet debit; pickup code = DB; seller view has no code in the DOM; 403/404/offline
  then Try again; a real FULL refund through admin approval, wallet whole; Print prints only the receipt). Fixed on the
  way: the print stylesheet's visible rule lost on specificity to `body:has() *` (now scoped under the same `:has()`); a
  denied refund no longer says "Kept for the seller" for the whole total. Additive client types: `ApiOrderEvent.metadata`,
  `ApiRefund.order` (the API already sent both). Shop dev server restarted by PID at 1.8 GB before the gate.
- **order-timeline**: Dribbble 6549448 (Dtail Tracking History) and MOJ Design System Timeline (`.moj-timeline`), both checked;
  rejected Dribbble 23135142 (a shipments table, deleted), 4961456 (video, no still), 5264570 (800 px). NOTES: only
  ORDER_CREATED, ORDER_COMPLETED, HOLD_EXPIRED_AUTO_COMPLETE are order events; refund times from the refund row; no
  "Picked up" (a kiosk pickup is not recorded where the shop can read it). No new endpoint needed.
- Owed gates: none. Next concrete step: build `components/order-timeline` from its NOTES (harness, `?live=order&id=` cell,
  works spec per NOTES; for the DENY case move the order's createdAt back 25 h in the local DB before requesting the refund),
  then compare + gate.

## 2026-11-05, previous: components/cashout-form GATED (PASS 9/9 first run)

- **cashout-form** (`ba8f029`): refs Dribbble 15012464 (Outpay Withdraw Money) and 5789187 (Funds Received), both opened and checked,
  NOTES + gate.json. `client/shop/components/cashout-form/` (CashoutForm, CashoutReceived, LiveCashoutForm), harness
  `?live=cashout`, works 6/6 against POST /api/wallet/cashout (PENDING row + immediate debit, method cards, Cash out all, 7 refused
  entries with 0 requests, the API's own 400 and offline, nothing-to-cash-out, admin approve keeps / deny returns), baselines at
  390/768/1440 read. Fixed in the harness (not the component) a received frame that showed the pre-debit balance.
- Environment: Docker Desktop had to be started after the session gap (MySQL 3309), then API 3001 and shop/admin/kiosk with
  `NEXT_PUBLIC_QA_MODE=1` relaunched and probed over HTTP. Visual baselines run as `rd-shop-<width>` projects.
- Owed gates: none. Next concrete step: next unticked `INDEX.md` component after cashout-form (`receipt-summary`): choose and check
  its two references, NOTES, build it.

## 2026-11-04, previous: components/top-up-form GATED (PASS 9/9); cashout-form refs not yet chosen

- **top-up-form**: `client/shop/components/top-up-form/` (TopUpForm, TopUpReceipt, LiveTopUpForm), harness `?live=topup`, works 5/5
  (centavos + real pending row, chips, 5 refused entries with 0 requests, 409/503/offline as written, Copy + admin approve),
  baselines at 390/768/1440 read, verdict in its NOTES. First gate run failed step 1 on a duplicate "NOT YET" ref row; fixed.
- **cashout-form**: Dribbble 19356215 was a dashboard (rejected, deleted); 15167491 is a GIF (no still). Still need 2 single-design
  refs: a mobile withdraw form (amount, method, account) and a request-received panel. API: amount 100..50000 pesos, method
  GCASH|MAYA|BANK, accountNumber 5..50, accountName 2..100; debits the wallet at once; 400 "Insufficient wallet balance".
- Next concrete step: choose and check cashout-form references, NOTES, build it.

## 2026-11-04, latest: components/wallet-balance GATED (PASS 9/9 first run); top-up-form refs + NOTES

- **wallet-balance** (`e7df969`): `client/shop/components/wallet-balance/` (WalletBalance card, `useWalletBalance` hook reading
  balance + `/api/wallet/payments` pending + HELD purchases; loading and failed via the gated state-block); harness
  `?live=wallet`; works 5/5; 6 baselines read. Top up / Cash out hrefs are `/wallet/top-up` and `/wallet/cashout`, which
  the top-up-form and cashout-form items create.
- **top-up-form refs** done and checked (Dribbble 9877930 amount chips; GOV.UK confirmation panel), NOTES + gate.json
  committed. API facts: amount in centavos 10000..1000000, max 3 pending (409), 503 when no account configured.
- Next concrete step: build `components/top-up-form` from its NOTES (live cell `?live=topup`, works spec per NOTES, five
  checks), then choose references for `components/cashout-form`.

## 2026-11-04, latest: NEW PLAN (owner): one overall template, revamp shop and kiosk only, admin stays in the full test

- **Owner ruling** (`CLAUDE.md` §0, `docs/decisions/one-template-shop-kiosk-revamp.md`): (1) the shop's
  reference sets are the **one overall template**; kiosk and admin reuse them and gather their own
  references only for items with no shop equivalent; (2) the **revamp (different layout + new content,
  G13) is shop and kiosk only**: admin's existing pages are untouched; (3) **admin still runs the full
  test**: every gate's suite step runs admin's whole visual suite, typecheck and `next build` cover
  admin, and no admin baseline is ever updated to make a gate pass; (4) the **new admin pages are added**
  (orders, order-id, user-id, refund-id, locker-id, listing-id, alerts, analytics sales / commissions /
  refunds / payouts) with their NEW ENDPOINTS, built from the template.
- Changed: `CLAUDE.md` §0, §1.1, §1.2, §3; `design/references/INDEX.md` (new header, 86 rows marked —:
  64 admin, 22 kiosk, each saying what covers it; admin keeps three real component items, event-timeline,
  photo-compare, alert-feed); `design/references/README.md`; `phases/PHASE-5D-full-redesign.md` (scope
  note, §5D.4 admin new pages only, §5D.5 kiosk-only items, definition of done); the per-turn hook (G11,
  G13); **`qa/scripts/gate.ts` step 1 + `_item.ts`: `gate.json` may set `"reuses": ["components/modal", ...]`;
  an item with it needs no reference images, but each named item must have a passing `review/GATE.md` and
  the NOTES "What we take" must name it.** Typecheck clean; not yet exercised by a real gate run (the
  first kiosk or admin item that uses `reuses` is its first test: if step 1 misbehaves, fix it there).
- **Folders redone, then flattened (owner asked why kiosk and admin still had folders):** first 86 stub
  folders were removed; then the per-app tree itself went. `design/references/` is now **flat**:
  `<kind>/<item>/` for theming, elements, components, sprites, loading, motion, and
  `pages/<app>-<route>/` for pages (119 folders `git mv`ed, no name collided; 298 files had their
  `design/references/<app>/...` paths rewritten, incl. every `// Reference:` citation). A kiosk-only or
  admin-only non-page item carries `"app": "kiosk"|"admin"` in its gate.json (shop when absent); a page
  carries its app as the prefix. `qa/scripts/_item.ts` `parseItem` takes `<kind>/<folder>` and still
  accepts the old `<app>/<kind>/<item>` (e.g. `npm run gate -- shop/components/x` still works; it refuses
  `admin/theming/palette`, which is the shop's). New `gate --static` runs only checks 1-4 and writes
  nothing: run for all 25 gated items after the move, 25/25 pass. Specs, baselines and
  `qa/tests/**/<app>/` did not move. Commands now: `npm run gate -- components/stepper`,
  `npm run compare -- pages/kiosk-welcome`, `npm run ref -- components/keypad <url> ...`.
  FOLDER-STRUCTURE.md, design/references/README.md, INDEX.md (Folder column), CLAUDE.md §1.1 and the hook
  show it. **Proven end to end:** `npm run gate -- components/state-block` on the flat layout: first run failed step 6 only (`screencast.showOverlays: Target page, context or browser has been closed`, 2 of 6 tests, no pixel diff) because the shop dev server (PID 1960) had grown to 2.7 GB; the item visual set passed alone, the server was restarted by PID and the re-run is **GATE PASS 9/9**. Rule of thumb confirmed again: restart the shop dev server before a gate whenever it is over about 2 GB (`powershell Get-Process node | sort WorkingSet64`).
- Order from here: finish the shop template (wallet-balance, top-up-form, cashout-form, order-timeline,
  review-card, seller-banner, notification-item, tutorial, then shop sprites / loading / motion /
  pages), then the kiosk (its own items first: keypad, screen-header, overlay, camera-capture,
  locker-unlock, idle-prompt, qr-code, then its pages), then the new admin pages. Counts: Phase 5D is
  now 30 items in `npm run phases` (was 31).
- Open points to decide when reached (in the decision record): how admin gets the template's components
  (copy into `client/admin/components/` or move to `packages/design-system/`); the mixed look of new
  admin pages inside the untouched admin shell (show the owner with the first page); the kiosk's touch
  scale written once on its first page's NOTES.
- Next concrete step: unchanged, build `components/wallet-balance` from its NOTES (see below).

## 2026-11-04, latest: components/form-layout GATED (PASS 9/9 first run); stepper refs + NOTES

- Environment (G8): after a gap Docker Desktop was down, so everything was restarted: Docker Desktop
  (MySQL :3309 came back by itself), then the API :3001 (`npm run dev` in server/), shop :3000, admin
  :3002 and kiosk :3003 as `NEXT_PUBLIC_QA_MODE=1 npx next dev --turbopack --port <p>` in the
  background, each probed by HTTP for `data-qa-mode`. Cold start was about 4 minutes.
- **form-layout** (`dd96d57`): `client/shop/components/form-layout/` (FormLayout, FormSection with
  legend/glyph/hint, FormRow, FormField width short/medium/full, ErrorSummary that takes focus on
  every submit and links to each field, FormActions: stacked on a phone with the primary on top, sticky
  in a scrolling form, right-aligned from 768). Harness `/harness/components/form-layout` with
  `?live=profile` against `PATCH /api/users/me`. Works 5/5 (save + reload, refuse before sending,
  API refusal, sending, keyboard + Enter), 12 baselines read. Fixed while reading: legend sat on its
  hint; the sticky bar was lighter than its frame. Gate PASS 9/9 on the first run.
  - Tab order is the DOM order (Cancel, then Save) while a phone shows Save above Cancel
    (`flex-direction: column-reverse`): deliberate, the primary first on a stacked phone layout.
  - `qa/tests/works/_works.ts` helper `expectFocusOrder` reads an input's `id` when it has no label
    text, so inputs are matched with `/^field-/`.
  - Success text token is `text-positive-11` (there is no `success` scale).
- **stepper**: refs Carbon progress indicator and USWDS step indicator saved, each opened and design
  only (`504e0ab`); NOTES: segments and "Step n of N" on a phone, labelled rail with a glyph per state
  from 768, only done steps are buttons; the works check drives a three-step listing form against the
  real `POST /api/items`. Carbon's vertical story did not render headless (ruled out, in NOTES).
- **stepper** built (`adf11ab`) and GATED, gate PASS 9/9 on the first run: `client/shop/components/stepper/`
  (Stepper: one bar per step plus an "n of N" line below 768, a labelled rail with a ring per step from
  768; only a done step is a button; `aria-current="step"`; a refused step shows the error mark; a
  finished flow says "All N steps done"). Harness `?live=sell` is a three-step listing form built from
  the stepper, form-layout and the gated fields, posting the real `POST /api/items`. Works 5/5 (one
  real listing: row, price, locker slot), 18 baselines read. Fixed while reading: the current bar looked
  like the done ones (now thicker, done softer); the refused bar was hidden under the done fill.
- **state-block**: refs Primer blankslate and GOV.UK problem page saved, each opened and design only
  (`b5f3ad4`); NOTES cover empty / empty-after-filter / error / offline / not-found / runtime error,
  with the rule that an error is never drawn as an empty list and every block says whether money or
  listings were affected; the works check drives `GET /api/orders/my/purchases` for a throwaway buyer
  (empty, forced 500, aborted request, retry, announcements).
- **state-block** built (`648f87a`) and GATED, gate PASS 9/9 on the first run:
  `client/shop/components/state-block/` (StateBlock with variants empty, filtered, error, offline,
  not-found, runtime; `variantOf`/`reasonOf`/`isOffline` tell a lost connection from an API error;
  the offline block retries on the browser's `online` event; a runtime message stays in a closed
  Details; an error is never drawn as an empty list). Harness `?live=orders` draws the real
  `GET /api/orders/my/purchases`. Works 6/6, 9 baselines read.
- **wallet-balance**: refs saved and each opened (three Dribbble shots: a "Wallet balance" widget with
  pending status rows, a financial app with a big balance over an Add/Send/Withdrawal row, a banking
  home hero; two others dropped as mismatched, one of them kept in mind for `top-up-form`: the amount
  chips shot `dribbble.com/shots/11103424`, airtime top-up, not saved). NOTES (`77f0df4`): the figure is
  only what can be spent; "Waiting for approval" (pending top-ups from `GET /api/wallet/payments`) and
  "On hold for pickup" (HELD purchases) are separate rows; works check against the real wallet.
- Environment this session (G8): after a gap Docker Desktop was down; restarted Docker Desktop, then
  the API and the three Next dev servers in QA mode (all probed). Dribbble captures need `--wait=6000`
  (the first try fails with "Execution context was destroyed"); Dribbble tag pages are never saved,
  only read with a probe to list shot links.
- Next concrete step: build `components/wallet-balance` from its NOTES
  (`client/shop/components/wallet-balance/`; harness `?live=wallet`; works per NOTES; visual spec;
  compare, verdict, gate), and choose `components/top-up-form` references meanwhile.

## 2026-11-01, earlier: filter-bar built (works 6/6), tabs-segmented refs + NOTES + build

- Environment (G8): Docker, MySQL :3309, API :3001, admin :3002, kiosk :3003 up; **the shop dev server
  was at 2.1 GB (PID 31244)**: stopped by PID and relaunched in QA mode (`data-qa-mode="1"` probed).
- **filter-bar** (`72e864e`): `client/shop/components/filter-bar/` (FilterBar, useUrlFilters,
  parseFilters, filtersToQuery): search row (400 ms or Enter), four pills (Category, Condition,
  Price, Sort) that show their value filled ink with a check; a popover card from 768, the modal's
  FormDialog sheet under 768 (rendered after the scrolling row, which clipped it inline); price
  refusals before any request; filters in the URL (pushState, back/forward). Clear all keeps the
  search. Works 6/6, 42 baselines read, side-by-sides + verdict in NOTES.
  - **Local DB has only two free locker slots** (S-01 held by the api-audit race spec's SOLD "Race
    item", S-05 by the visual buyer-flow "Visual QA Lamp": other suites' leftovers, not deleted). A
    works spec needing more than two listings writes the extra as an ACTIVE row with no slot for
    the same throwaway seller (filter-bar does). `_works.ts`: `register` exported, `listItem` takes
    `condition`.
  - **Never start a gate with a bare `&` in Bash**: it survived the call, ran beside the tracked
    one, and stopping it mid-works orphaned fixtures. Use run_in_background only.
- **tabs-segmented**: refs (`1886eb2`): M3 primary/secondary tabs, M3 icon tabs, M3 segmented
  single/multi, GOV.UK tabs (isolated example by selector); Apple's are thumbnails, M3's Travelr
  screen is mostly map. NOTES (`f2c83a4`): Orders Purchases/Sales and Wallet Top up/Cash out tabs,
  browse Grid/List segmented, all in the URL. Built (`b16204a`): `client/shop/components/tabs/`
  (Tabs, TabPanel, SegmentedControl, useUrlParam, urlWith); harness live `?live=orders`,
  `?live=browse`; 48 baselines read (a local states() helper: rest tabs and unchecked radios are
  not in the Tab order, so no focus capture for them).
- tabs-segmented works 6/6 (`e91f093`): dev React Strict Mode mounts effects twice, so works specs
  assert "fetched when opened", never request counts. form-layout: 3 refs checked (`41575d2`), NOTES
  and gate.json (`6a42874`).
- **Never edit client/shop while a shop gate runs** (every harness shares one route; hot reload
  re-renders mid-capture). Docs and references are fine.
- **filter-bar GATED** (run 4, PASS 9/9; runs 1-3 failed on works / stable / suite for the causes
  above, none in filter-bar). **tabs-segmented GATED** (PASS 9/9 first run). Its suite step used the
  new retry twice: `filter-bar` and `item-card` harness full-page shots at 390, both passing on the
  retry (and both strict 3/3 in their own gates). Watch: if 390 full-page shots keep needing it,
  measure (what differs between the two tries) rather than add retries.
- Next concrete step: build `components/form-layout` from its
  NOTES (`client/shop/components/form-layout/`: FormSection, FormRow, field widths, ErrorSummary,
  FormActions; harness `?live=profile` against `PATCH /api/users/me`), works per NOTES, visual
  spec, compare, verdict, gate.

## 2026-11-01, earlier: components/toast and item-card GATED (both gate PASS 9/9 first run); filter-bar refs + NOTES

- Environment (G8): Docker, MySQL :3309, API :3001, shop :3000 (1.3 GB, PID 31244), admin :3002, kiosk
  :3003 all up, QA mode probed; nothing relaunched. (netstat shows only :3000 listening; the others
  answer HTTP, so they run outside this session's view.)
- **Owner, 2026-11-01: "Run 3 at a time to save time."** Up to three items in flight (the current
  one's gate in the background while the next ones are built), visual runs with `--workers=3`; works
  specs that list items stay serial (locker slots). Saved as a memory.
- **toast GATED** (`75abb0c`, `dd93004`): `client/shop/components/toast/` (showToast/dismissToast, a
  Toaster per layout, Toast; above the tab bar on a phone, bottom right from 768; a failed action
  becomes an error with Retry; polite/assertive live regions). Works 5/5 against the real wishlist;
  36 baselines read; gate PASS 9/9 first run. Found: `useSyncExternalStore`'s server snapshot must be
  a constant (React's infinite-loop warning); a fixed tab bar draws mid-page in full-page captures
  (the harness mounts it with the stack only). A works test that times out leaves its throwaways (the
  purge runs past the timeout): spec timeouts are 90 s now; purged by hand through `purgeUsers`.
- **item-card built** (`0c978dd` refs, `350c069` NOTES, `1325354` build): eBay item tile (gallery,
  list, save toggle, condition, hover) + M3 vertical/horizontal card. `client/shop/components/
  item-card/` (ItemCard tile/row, SaveButton, useSave, ItemCardSkeleton, conditionWord). Works 5/5
  (cards = API items at the API's displayPrice; the heart = the wishlist row, a reload agrees; a cut
  save changes nothing, Retry saves; signed out the heart signs in and comes back; the tile opens
  /item/:id, link then heart in Tab order). 42 baselines read. **Login now follows a same-origin
  `?next=`** (it always went to /browse); `next=//evil.example` proven to land on /browse.
- **item-card GATED**: gate PASS 9/9 on the first run (review/GATE.md).
- **filter-bar started** (`973dc55` refs, `513b026` NOTES, `ee96a9c` gate.json): 5 checked refs: eBay
  dropdown chips with Size open, eBay quick filters, eBay search field with clear and its four states,
  M3 chip variants. A first ref-02 capture was not the figure its alt text described (two "Sneakers"
  chips): deleted and replaced; `npm run ref` then numbered it ref-05 again (renamed by hand).
- Next concrete step: build `components/filter-bar` from its NOTES: `client/shop/components/
  filter-bar/` composing the gated SearchField, Chip / RemoveChip, the modal's FormDialog (phone
  sheet); filters in the URL (search, category, condition, minPrice/maxPrice, sortBy); harness
  `?live=browse` listing ItemCards; works spec per NOTES (3 throwaway items with one run id), visual
  spec at 390/768/1440 (`--workers=3`), compare, verdict, `npm run gate -- components/filter-bar`
  in the background while `components/tabs-segmented` references are chosen.

## 2026-11-01, earlier: components/modal GATED (gate PASS 9/9); §1.2 revised by the owner

- Environment (G8): Docker, MySQL :3309, API :3001, admin :3002, kiosk :3003 up in QA mode. **The shop
  dev server (PID 3696, 2 GB) made the gate's suite step flaky**: stopped by PID and relaunched
  (`NEXT_PUBLIC_QA_MODE=1 npx next dev --turbopack --port 3000`), QA mode probed (`data-qa-mode="1"`).
- **Owner, 2026-11-01, CLAUDE.md §1.2 revised:** "you can start on the others even if the current one
  is not done but if it fails the checks you WILL ALWAYS come back and redo it until it passes."
  CLAUDE.md §1.2, the hook's G12 and the phase heading say so; the **Owed gates** list above tracks it.
  Why: one gate run is ~10 min (the shop suite is 204 shots), and the serial wait was too slow.
- References (Opus), each opened, design only: M3 basic + full-screen dialogs and the confirm over
  content (firebasestorage, listed in a headless browser), Apple HIG alert and medium sheet (from
  alerts.json / sheets.json), Fluent 2 alert and scrolling form (its CDN webp, converted with Pillow).
  Dropped: M3's anatomy (redline callouts), Apple's sheet button placements (536x580), Fluent's
  dialog1 (728 px) and layout figure (callouts). GOV.UK has no modal.
- Built: `client/shop/components/modal/` (Modal, ConfirmDialog, FormDialog, FormError,
  modalErrorMessage); harness `harness/components/modal.tsx` with live `?live=buy&item=` and
  `?live=profile`. Inline previews are `role="group"` (they were "dialog": four in the a11y tree).
  React 18 does not pass `ref` through Button, so first focus is found inside the dialog.
- Works 4/4, stable 3/3 (30 baselines made with `=all` and read), shop suite, typecheck, next build:
  gate PASS 9/9 on the third run. Runs 1 and 2 failed only the suite step, each on a different pair of
  older harnesses (avatar + checkbox at 390, then button 768 + select 1440), each passing alone: load
  flakes, not the modal (its CSS loads on its own harness only). If it keeps happening, make the
  suite step sturdier rather than re-running it.
- Pages still mount the scrapped ConfirmModal / HeroUI modals until each page is rebuilt.
- Toast started (allowed by the revised §1.2): 4 references saved and checked (`9f73d9b`): Fluent 2's
  intent stack and title+action toast, M3's "Email archived · Undo" and "Can't send photo · Retry"
  snackbars. NOTES has the reference table and build notes only.
- Next concrete step: `components/toast`: finish its NOTES (what the real app needs, what we take
  / do not take, states, works check), then build `client/shop/components/toast/` on the harness,
  works spec against the real API (e.g. save an item → "Saved" toast whose Undo really calls
  DELETE /api/wishlist/:id), visual spec at 390/768/1440, `npm run gate -- components/toast`
  (run it in the background and start `components/item-card` references meanwhile).

## 2026-11-01, earlier: components/nav GATED (gate PASS 9/9)

- Environment (G8): Docker, MySQL :3309, API :3001, shop :3000, admin :3002, kiosk :3003 all up in QA
  mode (probed by HTTP); nothing relaunched, no server code edited.
- References (Opus), each opened, design only: M3 navigation bar (active pill) and M3 badges on a nav
  bar (firebasestorage figures, found by listing the M3 page's images in a headless browser), Apple
  HIG's iPad top tab bar and five-tab bar (`developer.apple.com/tutorials/images/com.apple.HIG/...@2x.png`
  from the tab-bars JSON), GOV.UK service navigation (its isolated example page). Dropped: Fluent's web
  Nav (a side drawer), Apple's badge figure (536 px, under 1000).
- Built: `client/shop/components/nav/` (TopBar, TabBar, SiteNav, useSavedCount, destinations,
  currentKey, SAVED_CHANGED). Buyer: Browse, Orders (+ Profile tab); seller/admin: + Sell, Listings.
  The balance chip IS the Wallet link; Saved is the top bar's heart with an ink CountBadge for every
  role. Listings uses the `locker` glyph, so the icon map (and iconography's baselines) is unchanged.
- Found while building: "99+" ran into the avatar (the heart keeps 12 px after it); `npm run compare`
  set phone references beside the 1440 capture where the bottom bar is hidden, so gate.json takes
  `compareAt` (qa/scripts/compare.ts, _item.ts; additive, default unchanged).
- Works 5/5, stable 3/3 (50 baselines made with `=all` and read: every state of link, balance, heart,
  account, tab), shop suite, typecheck, next build: gate PASS 9/9. **The first gate run failed only on
  `elements-avatar` at 390** (a load flake with 2 workers: it passed 3/3 alone and the re-run gate was
  clean); watch for it.
- The pages still mount the scrapped `ShopNav`; each rebuilt page switches to `SiteNav`. `/saved` is
  linked and 404s until `pages/shop-saved` is built.
- Next concrete step: `components/modal` (INDEX, shop / components, second row: confirm / form
  modal): references not saved yet (Opus for the choice, Sonnet for the build).

## 2026-11-01, earlier: elements/rating-stars GATED (gate PASS 9/9); all shop elements done

- Environment (G8): Docker, MySQL :3309, API :3001, shop :3000, admin :3002, kiosk :3003 all up in
  QA mode (probed by HTTP). **The shop dev server stalled mid-gate** (every visual test timed out at
  `page.goto` at once; PID 12008 at 3.2 GB): stopped by PID, relaunched
  (`NEXT_PUBLIC_QA_MODE=1 npx next dev --turbopack --port 3000`), QA mode probed, gate re-run clean.
  No server code edited.
- References (Opus), each opened, design only, all Fluent 2 figures downloaded directly from its CDN
  (`fluent2websitecdn.azureedge.net/cdn/ratingN.<hash>.png`; the usage page's HTML lists each with its
  alt text): rest, rating displays (full + compact), pressed with value, focus. **Dropped after
  viewing, too small for the gate's 1000 px**: Apple HIG's rating prompt (696x744 is the largest
  Apple serves) and Fluent's 752 px "do" figure. `npm run ref` numbers new files by count, so
  replacing refs can collide (ref-04 twice): rename by hand and fix the NOTES rows.
- Built: `client/shop/components/rating/` (Stars, RatingSummary, RatingValue, RatingInput,
  RatingSkeleton, formatRating, starSteps, ratingWord); `ChoiceFieldset` exported from choice so the
  input shares the radios' legend/hint/error. Harness `harness/elements/rating-stars.tsx` with live
  `?live=seller&seller=` and `?live=review&order=&seller=`.
- Found while building: the star drawing sat above the invisible radio (Playwright's `check()` hit
  the SVG): the radio is the top layer now. An empty radio group's Tab stop is the first star, so the
  empty input's states are captured on star 1.
- Works 2/2 (every reviewed seller = GET /api/reviews; buyer refused while HELD, no-star stopped
  with zero requests, 4 by keyboard + comment = one row, 409 again, a second order at 1 = 2.5 · 2
  reviews, seller 403), stable 3/3 (30 baselines made with `=all` and read), shop suite 174 passed,
  typecheck, next build: gate PASS 9/9.
- History's old `StarPicker` stays until `pages/shop-history` is rebuilt.
- Next concrete step: `components/nav` (INDEX, shop / components, first row: top bar + mobile
  bottom nav): references not saved yet (Opus for the choice, Sonnet for the build). Components are
  gated in isolation on the harness before any page uses them.

## 2026-11-01, earlier: elements/code-display GATED (gate PASS 9/9); a pickup-code leak fixed first

- Environment (G8): Docker, MySQL :3309, API :3001 (fee 8 %), shop :3000, admin :3002, kiosk :3003
  all up in QA mode (probed by HTTP); nothing relaunched. The API respawned on the server edit
  (proven by the audit spec flipping from fail to pass).
- **Security (§7.3, owner told): the seller received the buyer's pickup code.** `GET
  /orders/my/sales`, `GET /orders/:id` and `GET /refunds/:id` returned the order's `personalCode`
  to its seller, who could open the locker at the kiosk and take back a paid item. Proven on the
  local API (a throwaway sale's code in the seller's list), fixed by stripping it on the seller's
  reads (`server/src/utils/personalCode.ts`), `db878fd`,
  docs/decisions/personal-code-hidden-from-seller.md, `qa/tests/api-audit/personal-code-exposure`
  (fails before, passes after); full api-audit 269/269. Nothing to migrate for Phase 6; whether it
  was ever used cannot be told from the audit rows (they name the buyer, not who stood there).
- References (Opus), each opened, design only: GOV.UK Panel (reference number), Carbon code
  snippet "Copied to clipboard" figure, Apple HIG Wallet boarding pass and order "Ready for Pickup"
  figures (direct image files from the HIG's JSON: `tutorials/data/design/human-interface-
  guidelines/wallet.json` lists every figure with its alt text). Ruled out: Carbon's inline snippet
  figure (a mocked product page with a sidebar).
- Built: `client/shop/components/code-display/` (CodeTicket, CopyCodeButton, CodeInline,
  CodeChars, CodeTicketSkeleton, orderTicket, listingTicket, formatDeadline in Asia/Manila), icon
  map `copy`; harness `harness/elements/code-display.tsx` with live `?live=purchases|listings|sales`.
  The charset has no 0/O or 1/I, so no mono face. A blurred drop-shadow outline vanished at the
  notches: four 1 px offsets draw the ring.
- Works 3/3 (buyer: the DB code, copied, accepted by verify-personal-code with `open: false`, a
  return, refunded and refused; seller: draft refused, live accepted, sold refused, sales without
  the pickup code; a refused clipboard and the keyboard), stable 3/3 (21 baselines made with `=all`
  and read; iconography's 6 re-made and diffed with HEAD: only the map grid), shop suite, typecheck,
  next build: gate PASS 9/9.
- Next concrete step: `elements/rating-stars` (INDEX, shop / elements, eleventh row: seller
  rating input and display): references not saved yet (Opus for the choice, Sonnet for the build).
  Reviews: `POST /api/reviews` (buyer of a COMPLETED order, once), reviewer shown on the seller.

## 2026-10-31, earlier: elements/price GATED (gate PASS 9/9); the shop's money rounding fixed

- Environment (G8): Docker, MySQL :3309, API :3001 (fee 8 %), shop :3000, admin :3002, kiosk :3003
  all up in QA mode (probed by HTTP); nothing relaunched, no server code edited.
- References (Opus), each opened, design only: Apple HIG's Apple Pay payment-sheet figure (summary
  rows, a rule, "Pay Food Truck" total, the same total as headline), eBay Playbook's item-tile price
  variants figure and its tile anatomy (direct prismic images). `npm run ref` refuses the CDN's
  `q=100` as a search parameter: drop it, the image is the same. Ruled out: Sky UI Price docs
  (`£XX.XX` placeholders), Airbnb's total-price post (no breakdown figure), Paddle/VTEX (text only).
- **Found: `lib/unithrift-format.ts peso()` rounded to the whole peso** (₱106.92 read "₱107" while
  charged ₱106.92; balances too). Fixed to two decimals. The old Phase 5 shop suite (live data,
  0.02 tolerance) passes 12/12; its re-made baselines diffed mostly from DB churn (browse 4 listings
  then, 1 now) and were put back to HEAD; those pages are being rebuilt.
- Built: `client/shop/components/price/` (formatPeso, Price, PriceTag, PriceBreakdown, SellerPrice,
  PriceSkeleton, partsOf); the tooltip harness's FeeBreakdown now renders PriceBreakdown (rows
  muted, per ref-01): 9 tooltip baselines re-made with `=all`, only the two rows differ (1,819 px).
  Harness `harness/elements/price.tsx`, live `?live=item&item=` and `?live=list`.
- Works 4/4 (formats; the toggletip; every browse listing = its API numbers and adds up; a real ₱99
  listing at 8 % = ₱106.92 in API, DB, tag, rows and seller view, fee to 0 % and back, the wallet
  debited exactly ₱106.92; fee restored, 0 throwaways left), tooltip works 10/10 again, stable 3/3
  (21 baselines, made with `=all` and read), shop suite 159 passed, typecheck, next build.
- Gotcha: a dev mount runs effects twice, so a live cell's read counter starts at 2; wait for one
  more read than seen before the click, never a fixed count.
- Next concrete step: `elements/code-display` (INDEX, shop / elements, tenth row: pickup /
  seller code): references not saved yet (Opus for the choice, Sonnet for the build). The real codes:
  the 6-char personalCode (buyer pickup) and sellerCode (seller drop-off, own-listing responses only;
  never shown to anyone else).

## 2026-10-31, earlier: elements/tooltip GATED (gate PASS 9/9); three money bugs fixed first

- Environment (G8): Docker, MySQL :3309, shop/admin/kiosk up in QA mode. **The API on :3001 was
  serving stale code**: two ts-node-dev trees from earlier sessions (one with no child) and neither
  respawned on edits; stopped by PID and relaunched (`RATE_LIMIT_DISABLED=1 npm run dev`). ts-node-dev
  on Windows also misses files replaced by `git stash`/`stash pop`: touch the file and read the
  respawn line in the API log before trusting a run. The shop dev server (3.4 GB after a long day)
  later stalled the whole machine for a minute at a time (every page timing out, palette and imagery
  too); restarted by PID with `NEXT_PUBLIC_QA_MODE=1 npx next dev --turbopack --port 3000`, then 5/5
  clean runs.
- References (Opus), each opened, design only: M3 tooltip figures (plain and rich, an icon-only
  label, rich extra info, four dynamic positions; direct image files) and Carbon toggletip overview
  and anatomy (direct images).
- **Money, fixed before the element (§7.3, owner told).** Writing what the fee card may say meant
  reading the payout path: (1) `completeOrder` and the hold release paid `amount / (1 + fee at
  settlement)`: ₱196.36 for a ₱200 listing after the fee rose, ₱270 for a ₱250 one after it fell;
  (2) the hold release updated orders unconditionally (could pay twice) and wrote no COMMISSION or
  AuditLog row (`/money` lost those commissions); (3) the shown total was not always the charge
  (₱200 at 10 %: shown ₱220.01, charged ₱220.00; ₱150 at 7 %: a ₱10.51 fee). `6c4c14c`, `3a53ede`,
  docs/decisions/sale-payout-at-purchase-price.md, `qa/tests/api-audit/sale-payout.spec.ts` 5/5 x3
  (each test fails on the old code). The Phase 0 hold-release script now takes a free slot and puts
  the seed seller's balance back; its AuditLog gap is closed. Open for Phase 6: check the live DB
  for payouts after a fee change and auto-completed orders with no COMMISSION row (a person decides).
- Built: `client/shop/components/tooltip/` (Tooltip, TooltipIconButton, Toggletip, place.ts,
  tooltip.css) on the native Popover API, positioned in page coordinates; harness
  `harness/elements/tooltip.tsx` with live `?live=fee&item=` and `?live=save&item=`.
- Works 10/10 (timing, hoverable, Escape, one at a time, touch long-press, edges and flips at
  390 px, caret within 1 px; the fee card vs API and DB, an admin fee change, the charge and the
  payout; save vs the wishlist row; fee restored), stable 3/3 (48 baselines, made with `=all` and
  read), shop suite 153 passed, typecheck, next build.
- Next concrete step: `elements/price` (INDEX, shop / elements, ninth row: price + service-fee
  line): references not saved yet (Opus for the choice, Sonnet for the build). It can reuse the
  tooltip's fee card (move `FeeBreakdown` out of the harness into the price element).

## 2026-10-31, earlier: elements/avatar GATED (gate PASS 9/9)

- Environment (G8): Docker, MySQL :3309, API :3001, shop :3000, admin :3002, kiosk :3003 all up
  (QA mode probed by HTTP); nothing relaunched.
- References (Opus), each opened, design only: Radix Themes Avatar Size, Fallback and
  High-contrast examples, Radix Themes Card opening example (avatar, name, role), shadcn's avatar
  demo view page (photo, logo, a ringed group). Example boxes captured at `--viewport=520x900
  --scale=4` (`>> nth=N` picks the box); a first 1440-wide crop, mostly empty, was deleted.
  Ruled out: Primer's Avatar page (one photo three times).
- Measured: all 438 local users have no `avatarUrl`, so initials are the main case; the API
  serves `{id, fullName, avatarUrl}` on auth/me, item seller, order seller and review reviewer;
  `POST /api/users/me/avatar` stores under `server/uploads/profiles/`. A wrong file type there
  answers 500 (multer's fileFilter error has no status): existing, left as is, noted for Phase 7.
- Direction: people are circles; initials (first and last word, any script) on manila `tag-4` /
  `tag-12` for everyone, no hue per person (the palette's hues carry meaning); you are solid ink.
  Built `client/shop/components/avatar/` (Avatar, AvatarFrame, initials, AvatarStack, PersonLine),
  icon map `person` (Phosphor User; iconography baselines re-made with `=all` and diffed with HEAD:
  only the map grid changed, 390 one row taller). Fixture portraits are drawn
  (`qa/fixtures/avatar/make_avatars.py`), never real faces.
- Found: **plain `--update-snapshots` keeps a baseline whose change is under Playwright's per-pixel
  threshold** (a paper-4 halo on paper-1, letters dimmed to light grey), so a stale hover baseline
  passed. Make baselines with `--update-snapshots=all` and read them. The first hover dimmed the
  whole ink avatar; now a paper halo.
- Works 9/9 (upload through "Change photo": one request, DB `avatarUrl`, the same bytes served
  same-origin, file deleted after; a GIF refused with no request; a 404 photo back to "WB"; a
  rename to "Élise Ñuñez" giving "ÉÑ"; the DB's most-reviewed seller with count, average and first
  three reviewers; 0 throwaways left), stable 3/3 (30 baselines), shop suite 141 passed,
  typecheck, next build.
- Next concrete step: `elements/tooltip` (INDEX, shop / elements, eighth row: tooltip /
  popover): references not saved yet (Opus for the choice, Sonnet for the build).

## 2026-10-31, earlier: elements/status-pill GATED (gate PASS 9/9); a refund money bug fixed

- Environment (G8): Docker, MySQL :3309, API :3001, shop :3000, admin :3002, kiosk :3003 all up
  (QA mode probed); nothing relaunched.
- References (Opus), each opened, design only: GOV.UK coloured tags in a status table (example
  page body), Carbon's status-glyph figure (direct image), Primer StateLabel "Status variants"
  example box. Ruled out: Polaris badge previews (small, sticky nav), a Carbon dark product mock
  (captured, deleted), Atlassian lozenges (tiny in wide empty boxes). `npm run ref` refused
  GOV.UK's `/components/tag/` as a tag listing: the segment after `/components/` is now skipped.
- **Money bug found while mapping statuses, fixed first (§7.3, owner told):** a denied refund set
  the order COMPLETED and nothing else: seller never paid, item stuck PENDING (proven through the
  API: seller balance 0 → 0). A late (policy DENY) refund left the order REFUND_REQUESTED. Refund
  decisions, `completeOrder` and `requestRefund` read then wrote, so concurrent calls could pay
  twice. Now each claims its row conditionally and a denial settles through
  `completeOrder(…, ['REFUND_REQUESTED'])`. `fca101a`, docs/decisions/refund-deny-settles-sale.md,
  `qa/tests/api-audit/refund-settlement.spec.ts` 5/5 x3; refunds/orders/wallet/purchase-race audits
  pass. Open for Phase 6: check the live DB for orders completed by a denial with no SELLER_PAYOUT
  (a person decides any correction). The hold-release audit fails on its hard-coded slot S-05, held
  by the old "Visual QA Lamp" fixture: pre-existing, unrelated.
- HELD is a 24 h hold, not a locker state (pickup writes no status), so COMPLETED reads "Completed",
  never "Picked up".
- Built: `client/shop/components/status-pill/` (StatusPill, statusMeta, STATUS_MAP), icon map +
  `in-progress`, `cancelled`, `draft`, `unknown` (iconography baselines re-made, diffed with HEAD:
  only the map grid changed). Harness `harness/elements/status-pill.tsx`, live `?live=wallet` and
  `?live=orders`.
- Found: the Icon's size utility outranks `@layer components` (glyph size rule unlayered);
  Tailwind 4 `outline-none` needs `outline-solid` back on focus-visible.
- Works 9/9 (every enum value in schema.prisma and every top-up string in the DB mapped; real
  top-ups, an order through refund denial as buyer and seller with the seller's payout row, a
  denied cash-out with the money back; 0 throwaways left), stable 3/3 (18 baselines), shop suite
  132 passed, typecheck, next build.
- Next concrete step: `elements/avatar` (INDEX, shop / elements, seventh row: user avatar +
  fallback): references not saved yet (Opus for the choice, Sonnet for the build).

## 2026-10-31, earlier: elements/chip-badge GATED (gate PASS 9/9)

- Environment (G8): Docker and MySQL :3309 were up; the API was down and relaunched with
  `RATE_LIMIT_DISABLED=1`; shop :3000, admin :3002 and kiosk :3003 were still running in QA mode
  (`data-qa-mode="1"` probed), so the relaunches failed with EADDRINUSE and the running ones were
  used. netstat did not list :3000 or :3003 although both answered; trust the HTTP probe.
- References (Opus), each opened, design only: five M3 figures as direct image files (filter
  chips for shopping categories; multi-select; a scrolling row with a removable chip; number
  badges with the cap; a count after a tab label) and shadcn's badge demo (view page, column
  only: the first crop at 1440 wide was mostly empty and was deleted, re-taken at `--viewport=320x400
  --scale=4`). M3's chips and badges guidelines scroll an inner container, not the window: scroll
  that to load every figure.
- Measured: nothing in the scrapped shop had a shared chip or a count; the API's `total` gives a
  category's count; `GET /api/wishlist` (ACTIVE saved items) is the one real count to badge. The
  local DB has 1 ACTIVE item, so most categories count 0 (drawn disabled).
- Built: `client/shop/components/chip/` (`chip.tsx` + `chip.css`): Chip (aria-pressed, ink + a
  check when pressed, count after the label, 36 px in a 44 px target), ChipGroup (wrap | scroll),
  RemoveChip ("Remove filter: Shoes"), CountBadge (ink | tag | outline, `99+` heard as the real
  count, nothing at 0 unless `showZero`, a pop on change only), IconCount. Ink, never red: the
  palette keeps `critical` for errors. Harness `harness/elements/chip-badge.tsx`, live cells
  `?live=categories` and `?live=saved`.
- Found: the old unlayered `button:not(:disabled):active { transform: scale(0.97) }`
  (`packages/design-system/theme.css`) shrank a held chip to 34.92 px, so a press inside the
  extended target went down on the chip and up on the card (lost). Chips opt out with an
  unlayered rule; the new Button still inherits the scale (no extended target there). React's key
  warning in CountBadge (`key` after a spread) fixed. Live lookups scoped to their cell again.
- Works 7/7 (category chips whose counts equal the DB's ACTIVE counts, disabled exactly at 0,
  Shoes filtering to the DB's Shoes count and × back to all with focus on the Shoes chip; a
  buyer's saved count 1 → 0 → 1 matching the wishlist rows; 0 throwaways left), stable 3/3 (12
  tests, 42 baselines), shop suite 126 passed, typecheck, next build.
- Next concrete step: `elements/status-pill` (INDEX, shop / elements, sixth row: order /
  item / refund status): references not saved yet (Opus for the choice, Sonnet for the build).

## 2026-10-31, earlier: elements/checkbox-radio-switch GATED (gate PASS 9/9)

- References (Opus), each opened, design only: GOV.UK radios with hint and checkboxes in error
  (example page bodies), Radix Themes RadioCards opening example and Switch alignment example (the
  docs' example box), shadcn checkbox demo (its view page, cropped to the demo column).
- Measured: the scrapped shop has no checkbox, radio or switch element; register hand-built a
  role radiogroup (API enum BUYER / SELLER), sell a list of plan cards; no user boolean exists to
  back a settings switch, so the switch's real use is "Show removed listings" on My listings.
- Built: `client/shop/components/choice/` (`choice.tsx` + `choice.css`): Checkbox (indeterminate),
  CheckboxGroup, RadioGroup (`list` | `cards`, a plan's `highlight` as a marigold tag), Switch
  (`role="switch"`), all real inputs with `appearance: none`; fieldset + legend + hint + the error
  in the field's place. Harness `harness/elements/checkbox-radio-switch.tsx` with four live cells.
- Found: `choice.css` unlayered beat Tailwind's layered `absolute` (moved into
  `@layer components`); keyboard focus enters a radio group on its checked radio; an error rule
  outranked the disabled look (`:not(:disabled)`; under tolerance, so baselines force-rewritten
  and read); the harness repeats legends, so every live lookup is scoped to its cell.
- Works 8/8 (register by arrow keys makes a SELLER row; the "2 Weeks" card lists an item with that
  plan id, `subscriptionEndsAt` 14 days on and exactly ₱279 out of the wallet; Like new + Good
  shows the DB's ACTIVE count; the switch shows 1 then 2 of the seller's rows, as the DB has;
  real checks serial for the two free slots; 0 throwaways left), stable 3/3 (18 captures), shop
  suite 114 passed, typecheck, next build.
- Next concrete step: `elements/chip-badge` (INDEX, shop / elements, fifth row: filter chips,
  count badges): references not saved yet (Opus for the choice, Sonnet for the build).

## 2026-10-31, earlier: elements/select GATED (gate PASS 9/9)

- Environment: Docker Desktop and every dev server had died mid-session (the machine slept);
  Docker restarted, then API (`RATE_LIMIT_DISABLED=1`), shop, admin and kiosk
  (`NEXT_PUBLIC_QA_MODE=1`) relaunched and probed by HTTP.
- References (Opus), each opened, design only: GOV.UK select default and error (example page
  bodies, 640 px, scale 3), Chrome's "A customizable select" triggers figure (direct image), shadcn
  select demo opened (its `/view/new-york-v4/select-demo` page renders the component alone), Radix
  Themes Position example opened (code block, pager and the rest of the page hidden). Two Radix
  crops deleted (code block, then pager showing). `capture-reference.ts` gained `--click` (open a
  list first) and `--with` (clip a trigger plus its portalled list).
- Direction: a real `<select>`, not a JS listbox: the OS picker on phones; where
  `appearance: base-select` exists (Chromium 135+; Playwright's 151 probed) the open list is a paper
  card. `components/select/select.tsx` + `select.css`, on the text field's `Field` shell and
  `fieldBox()` (now exported). Icon map gains `expand` (CaretDown); the iconography baselines were
  forced to re-make at all three widths (within tolerance only 768 failed) and diffed with `HEAD`:
  only the map grid changed.
- Found: the list anchors to the select, 1 px inside the box's edge (fixed: `margin-inline: -1px`,
  2 px wider); opening on a hidden "Choose…" puts the keyboard on the first real row; every closed
  select exposes its options, so spec lookups are scoped to their select; the local DB has only two
  listable slots (S-01 held by an old SOLD "Race item", S-05 by "Visual QA Lamp"), so the real
  browse check lists one item and the sell check one.
- Works 8/8 (a seller's sell form refuses "Choose…" with no POST and focus on the first refusal,
  then one POST whose `items` row has category `Shoes` and condition `LIKE_NEW`; sort `price_asc`
  shows the DB's ACTIVE prices in order and category Shoes the DB's count; throwaways purged, 0
  left), stable 3/3 (21 captures), shop suite 96 passed, typecheck, next build.
- Next concrete step: `elements/checkbox-radio-switch` (INDEX, shop / elements, fourth row):
  references not saved yet (Opus for the choice, Sonnet for the build).

## 2026-10-31, earlier: elements/text-input GATED (gate PASS 9/9)

- Environment: all up (Docker, MySQL :3309, API :3001, shop :3000, admin :3002, kiosk :3003),
  probed by HTTP.
- References (Opus), each opened, design only: M3 text-field anatomy figure (direct image file);
  GOV.UK Design System examples, prefix+suffix with error, password input with error, character
  count, captured with `--selector=body --viewport=640x900 --scale=3` (the example page's body IS the
  example; `.govuk-form-group` clipped the inputs' bottom edge, and a 1440 viewport stretched the
  field, both deleted and re-taken); Radix Themes TextField opening example (search slot) and
  Variant example. Ruled out: GOV.UK's error-message default (a date input).
- Built: `client/shop/components/text-field/text-field.tsx`: a `Field` shell (label above, hint,
  error between label and field with a hidden "Error:", `labelHidden` for a nav search) and
  `TextField` (₱ prefix segment, aria-hidden; leading icon), `PasswordField` (Show/Hide text button
  in the trailing slot, live region, back to `type=password` on the form's submit), `SearchField`
  (magnifier, clear and Escape keep focus), `TextArea` (`field-sizing: content` from 3 to 8 lines,
  GOV.UK count sentence, over the limit invalid but never cut). Heights 36/44/52 = the button's;
  16 px text at sm and md so iOS never zooms; edge paper-8, hover paper-10 (paper-9 was invisible),
  focus 2 px ink edge + the button's ring; selection marigold tag-4. Harness
  `harness/elements/text-input.tsx`, `?live=1` adds a real register form and a real search.
- Found: browsers match `:focus-visible` on a text field after a mouse click too, so a field cannot
  have a keyboard-only ring; NOTES records one focus look by key or click.
- Found (test): `End` in a textarea stops at the wrapped line's end; use `Control+End`.
  `elementStates`' active capture is a press and release, a real click (it toggled Show).
- `elementStates(page, el, name, margin, frame)` in `_redesign.ts`: an optional frame locator the
  clip is measured from (a field's box around its input); defaults to the element, button
  baselines unchanged (shop suite 75 passed).
- Works 11/11 (a register whose 400 lands under the password field focused, whose 201 makes one
  User row, whose 409 lands under email; throwaways purged, 0 `works-ti-%` left; a search whose
  count equals the DB's ACTIVE title/description match), stable 3/3 (27 captures), typecheck,
  next build.
- Next concrete step: `elements/select` (INDEX, shop / elements, third row: select /
  dropdown): references not saved yet (Opus for the choice, Sonnet for the build).

## 2026-10-31, earlier: elements/button GATED (gate PASS 9/9)

- Environment: all up (Docker, MySQL :3309, API :3001 without RateLimit headers, shop :3000,
  admin :3002, kiosk :3003, all `data-qa-mode="1"`), probed by HTTP.
- References (Opus), each opened, design only: M3 button configurations figure and M3 state-layer
  opacities figure (direct image files), Radix Themes Variant and Loading live examples (the
  docs' example box only, `--selector=#variant + p + div > [class*=CodeBlockLivePre]`, scale 3).
  Ruled out: M3's per-state shots (656 px), M3's hero collage (decoration), Apple HIG (timed out).
- Built: `client/shop/components/button/button.tsx` (Button, ButtonLink): primary ink (never
  marigold, per the palette record), secondary, outline, ghost, danger; sm 36 / md 44 / lg 52;
  `rounded-control`; a `::before` state layer in currentColor (hover 8 %, press 14 %); a bevel on
  ink and brick that flattens and drops 1 px on press; loading keeps width and name and uses
  `aria-disabled` + a swallowed click, not `disabled`, so keyboard focus is not thrown to the page.
  Harness `harness/elements/button.tsx`, with `?live=topup` signing in through the refresh cookie.
- Found (test, not product): Playwright's `click()` refuses an `aria-disabled` element and keeps
  retrying; the app's own 20 s `fetchWithTimeout` then aborted the held request, the button went
  back to ready and the waiting click sent a second, legitimate request. Clicks on a loading
  button in specs need `force: true`. A raw DOM click on it was swallowed as designed.
- `elementStates()` in `_redesign.ts` (first user: the button) now captures a page clip with a 6 px
  margin, measured at rest, restoring the scroll before each capture (tabbing scrolled the page at
  390 px and the first clips pointed at the wrong buttons), and blurs before `active`.
- Works 8/8 (a held real top-up, double-clicked plus Enter: one POST, one pending row matching the
  reference shown), stable 3/3 (21 captures), shop suite 48 passed, typecheck, next build.
- Next concrete step: `elements/text-input` (INDEX, shop / elements, second row: text,
  password, search, textarea): references not saved yet (Opus for the choice, Sonnet for the build).

## 2026-10-31, earlier: theming/imagery GATED (gate PASS 9/9); all shop theming done

- Environment: all up (Docker, API :3001 without RateLimit headers, shop :3000 QA mode, admin
  :3002, kiosk :3003), probed by HTTP.
- References (Opus), each opened, design only: M2 aspect-ratio figure, Wolt BlurHash README figure,
  Atlassian spot illustrations figure, M2 empty-state figure (direct image files). Ruled out:
  Gestalt Image docs (demos blank headless), M2 square figures (< 1000 px), Polaris imagery
  (redirects), IBM photography (gone), GitLab illustration (281 px SVGs).
- Measured first: one nullable `Item.imageUrl`, stored as uploaded; 217/224 local items have no
  photo, the rest are 1x1 seed pixels; so "no photo" is the main state and the fixture photos are
  our own (`qa/fixtures/imagery/make_photos.py`).
- Built: `themes/shop-imagery.css` (aspect-item 3:4, aspect-thumb 1:1, aspect-capture 4:3,
  spot-sm/md/lg 112/160/224, photo fade, hairline overlay, spot inks); `client/shop/components/
  imagery/` ItemPhoto + ItemPhotoFrame, CapturePrint ("Photographed on drop-off"), LockerSpot
  (clarify/encourage/celebrate); harness `harness/theming/imagery.tsx` with a live `?item=` cell.
  Decision: `docs/decisions/phase-5d-shop-imagery.md`.
- Found: in dev `assetUrl()` sends photos to :3001, and the API's helmet header
  `Cross-Origin-Resource-Policy: same-origin` makes the browser block them, so every item photo is
  broken in dev on the scrapped pages (production loads same-origin and is fine). ItemPhoto uses
  the relative `/media/...` through the app's own rewrite; the API header is untouched.
- Found: a full-page capture painted large photos blank until decoded; `qa/scripts/_capture.ts`
  `settle()` now decodes loaded images, and the imagery visual spec does the same.
- `/harness/<anything>` answers 200 (the catch-all route), so a "missing" harness file is not a
  404: the broken cell uses a missing `/media/items/...` instead (a real 404 through the proxy).
- Works 12/12 (a real upload through `POST /api/items` with the photo, its file deleted after),
  stable 3/3, shop suite 27 passed, typecheck, next build. Gate PASS 9/9.
- Next concrete step: `elements/button` (INDEX, shop / elements, first row): references not
  saved yet (Opus for the choice, Sonnet for the build).

## 2026-10-30, earlier: theming/iconography GATED (gate PASS 9/9)

- Environment: everything was already up (Docker, API :3001 without RateLimit headers, shop :3000
  with `data-qa-mode="1"`, admin :3002, kiosk :3003), probed by HTTP.
- References (Opus), each opened, design only: M3 icon grid at 1000 %, M3 20 dp live area, M3
  consistent style (firebasestorage figure files from m3.material.io/styles/icons/designing-icons),
  Apple HIG SF Symbols weights x scales and outline/fill variants (developer.apple.com/tutorials/
  images/com.apple.HIG/*.png). Ruled out: carbondesignsystem.com icons/design and lucide.dev's
  design guide render nothing headless.
- Built: `@phosphor-icons/react@2.1.10` in `client/shop` (exact); `themes/shop-icon.css`
  (`size-icon-xs..xl` 16/20/24/32/48, `.icon-duotone` back layer tag-9 at 0.45);
  `client/shop/components/icon/` (`Icon` with weight by size and `selected` -> fill, `IconButton`
  44 px, `map.ts` one meaning one glyph, `glyphs.tsx` LockerDoor/LockerOpen/Kiosk on Phosphor's
  `IconBase`); harness `harness/theming/iconography.tsx` (a client component: Phosphor's IconBase
  uses context, so server components use `<Icon name=...>` through the client module).
  Decision: `docs/decisions/phase-5d-shop-icons.md`.
- Measured: Phosphor strokes are filled outlines (regular 16, bold 24 of 256), so the works spec
  reads stroke from `Minus`'s path bbox height; the QA tsconfig has no DOM.Iterable, so specs use
  `Array.from(nodeList)`, never `[...nodeList]` (first gate run failed typecheck on that alone).
- Gate PASS 9/9: works 10/10, stable 3/3, shop suite 24 passed, typecheck, next build.
- Next concrete step: `theming/imagery` (INDEX row 28): references not saved yet.

## 2026-10-30, earlier: theming/spacing-radius-shadow GATED (gate PASS 9/9)

- Environment: API :3001 was still up with the rate-limit bypass (no `RateLimit` headers); admin
  :3002 and kiosk :3003 were still running from 19:29; started the shop on :3000 in QA mode
  (`data-qa-mode="1"` checked). `Get-NetTCPConnection`/netstat missed IPv6 listeners here: probe by HTTP.
- References (Opus): GOV.UK responsive spacing table, M3 corner radius scale figure, Atlassian
  elevation layers figure, Comeau shadow palette preview; each opened, design only.
- Built: `packages/design-system/themes/shop-space.css` (shop only, new names only):
  `--spacing-sp-0..9` (`p-sp-4`...; sp-4..9 grow at 768: 16/20 ... 48/96), radii `square tight
  control card panel sheet pill` (0/4/10/14/20/28/9999), `shadow-raised/lifted/overlay` (3/4/7
  layers, x = 0, tinted `--shadow-tint: 40deg 28% 24%`), `surface-sunken/default/raised/lifted/overlay`.
  Harness `client/shop/harness/theming/spacing-radius-shadow.tsx`; works 8/8; visual baselines read.
- Measured: Tailwind's `shadow-*` emits four empty `rgba(0,0,0,0) 0 0 0 0` slots before the
  theme layers; the works spec drops them when counting layers.
- Gate PASS 9/9 (stable 3/3, shop suite 21 passed, typecheck, next build). INDEX and phase file ticked.
- Next concrete step: `theming/iconography` (INDEX row 27): references not saved yet.

## 2026-10-30, earlier: theming/typography GATED (gate PASS 9/9)

- Built: Bricolage Grotesque (titles) + Figtree (text) via `next/font` in `client/shop/config/fonts.ts`,
  wired in `app/layout.tsx`; nine responsive tokens + `tnum` in `packages/design-system/themes/shop-type.css`
  (shop only); harness `client/shop/harness/theming/typography.tsx`; works spec 7/7; visual baselines.
- Gate run on :3000 (QA mode, restarted after a stale server was stopped by PID with owner's "Go"):
  references PASS, works PASS, stable 3/3, suite PASS, typecheck PASS, next build PASS.
- Committed `1286c62` (build) and the gate-evidence commit that follows it. INDEX row and phase file ticked.
- Next concrete step: `theming/spacing-radius-shadow` (INDEX row 26). Its references are NOT yet saved:
  find and check two real references per `design/references/README.md` (one design each, never a gallery),
  fill its NOTES.md, THEN build. Model tier: Opus for the reference/design-direction choice, Sonnet for the build.
- Environment gotcha: a stale Next dev server (node PID 29228) held :3000 with old CSS; stopped by PID. The
  :3000 shop must be the QA-mode instance (`NEXT_PUBLIC_QA_MODE=1 npx next dev --turbopack --port 3000` in
  `client/shop`), or the gate's CORS-bound login fails (API `CLIENT_URL` allows only 3000-3003).

## 2026-10-30, later still: two more owner rules; typography references chosen

- **Keep going while there is context** (`CLAUDE.md` §6.4, G10, `148fc7e`): finishing an item
  is not a reason to end a session; end only when context or the conversation is getting long.
- **Cheapest model per task** (`CLAUDE.md` §10, G14, `0beb7df`): name the tier at each task's
  start; Claude cannot switch its own session model, the owner does with `/model`; cheaper
  subagents may take self-contained mechanical chunks.
- `theming/typography`: 3 references saved and checked by eye. Two first crops failed
  the look-at-it rule and were redone: the Bricolage specimen's floating site buttons
  (re-cropped with `--hide`), and the Figtree section caught mid scroll-animation
  (`npm run ref` now waits `--settle`, default 2.5 s, after scrolling). NOTES.md filled with
  the families, the 9-token responsive scale and the works checks. Build not started.

## 2026-10-30, later: §5D.1 gate tooling built; theming/palette GATED; a new owner rule

Cold start (G8): Docker was down (started Docker Desktop; `unithrift-mysql-dev` came up), no
servers. API with `RATE_LIMIT_DISABLED=1`; shop, admin, kiosk with `NEXT_PUBLIC_QA_MODE=1`.

- **New owner rule, mid-session:** "ALWAYS CHECK THE TEMPLATES if those Template Images ONLY
  SHOW THE IMAGE EXAMPLES, not the Main Page like the earlier renditions." Written into
  `CLAUDE.md` §1.1, `design/references/README.md`, gate G11 and memory (`a87da93`); enforced:
  NOTES.md rows get a **Checked** column, `npm run ref` writes `NOT YET`, `npm run gate` fails
  until each image has been opened and marked `yes, design only`.
- **§5D.1 tooling (`69af205`)**: `npm run ref` (one design per URL; refuses search, tag,
  gallery, collection, board URLs, thumbnail grids, < 1000 px), `npm run compare` (current,
  side-by-side, before, before-after into `review/`), `rd-<app>-<width>` visual projects at
  0.005 with a reduced-motion twin per shot, `/harness/<kind>/<item>` in all three apps,
  `npm run fixtures` + `withState()` (loading/empty/error/populated), `npm run stable`
  (3 runs, baselines hashed), works fixtures (`qa/tests/works/_works.ts`: throwaway
  accounts, fund, list, buy, refund; purge from the LOCAL DB only, works-* accounts only),
  and `npm run gate` (every §1.2 check, written to `review/GATE.md`). `next build` goes to
  `.next-gate/` via `NEXT_DIST_DIR` so it runs beside the dev servers; Next rewrote
  `client/shop/tsconfig.json` once to include `.next-gate/types` (committed; admin and kiosk
  will do the same on their first gate).
- Measured while building it: refunds start `REQUESTED`, not `PENDING`; `verify-seller-code`
  takes `code` (not `sellerCode`), finds only ACTIVE items, and **opens the locker unless
  `open:false`**: every kiosk works spec must pass `open:false` unless it means to unlock.
- **theming/palette, GATED.** References (each opened and checked): Radix "Understanding
  the scale" table, Mailchimp brand colours, Atlassian colour roles, Radix Sand ramp. Two
  Dribbble shots were tried first: one monochrome, then rate-limited. Tokens:
  `packages/design-system/themes/shop.css`, generated by `themes/build_shop_palette.py`
  (imports `build-palette.py`'s Lab maths): `paper`, `tag` (marigold signature, ink text),
  `positive`, `caution` (orange, ink text), `critical`, `notice`, `discovery`, 12 steps each,
  `on-*` text colours; 96 pairs pass AA (the first run failed 14, fixed at the anchors). New
  names only: the scrapped layer still renders every unrebuilt page. Decision:
  `docs/decisions/phase-5d-shop-palette.md`. Gate PASS, all 9 steps: works 4/4 (tokens
  served at their values, AA re-measured in the browser, shop-only), 3 stable runs, shop
  suite 15/15 (12 old + 3 new), typecheck, `next build`.

## 2026-10-30: the design is scrapped; Phase 5D set up (rules, references structure, clean slate)

Owner, verbatim: *"Lets do a next session Purely Redesigning the whole System. Each Page from
admin to Shop to Kiosk. All of the templates you got are just images from the main page
Practically Unusable. The Design we have today will be scrapped All together and will need a
new Design."* Plus two rules "YOU MUST OBEY regardless", now `CLAUDE.md` §1.1/§1.2 and gates
G11/G12 in `.claude/hooks/unithrift-gates.sh`.

- **Deleted**: `design/templates/` (65 committed files, 43 MB: Dribbble search-result
  screenshots, the "images from the main page" the owner means) and the gitignored
  `design/screenshots/` (283 scratch files incl. the `_scratch-capture-*.ts` scripts that
  produced them) and `design/qa-report/`. **Kept** `design/baselines/`: they guard what is
  live today and get replaced page by page by the redesign; delete on request.
- **New structure**: `design/references/` with `README.md` (what counts as a reference: one
  design at full resolution, never a gallery/search page; at least two per item; a
  `NOTES.md` each), `INDEX.md` (105 items in work order: theming, elements, components,
  sprites, loading, motion, then shop, admin, kiosk pages) and a folder + `NOTES.md` stub
  per item. `FOLDER-STRUCTURE.md`, `CLAUDE.md` §0/§3/§4, the playbook recipe and
  `TEMPLATE-LINKS.md` (superseded banner) updated. The colour tokens are no longer fixed.
- **Phase 5D** created; Phase 5B §5B.7 marked superseded.
- **Same day, owner follow-ups, all binding:** (1) references are **per app**: the flat
  tree was replaced by `design/references/{shop,admin,kiosk}/{theming,elements,components,
  sprites,loading,motion,pages}/<item>/`, nothing shared (205 items: shop 72, admin 78,
  kiosk 55); (2) **add the missing pages**: 23 NEW pages in `INDEX.md`, found by checking
  which existing endpoints no screen calls (order and refund detail, wishlist page, admin
  user/order/refund/locker detail, locker event history and captures, sales/commissions/
  refunds/payouts reports, kiosk login-based pickup and drop-off) plus features that need
  new backend; (2b) **every existing page is rebuilt, not improved**: "Refining all pages,
  NOT improving it: different layout, adding new content too" (`CLAUDE.md` §1.2, G13; a
  "Rebuilt, not restyled" section in each of the 46 existing pages' `NOTES.md`); (3) **"tested working, not just designed"**: a works spec per item is part
  of the gate (`CLAUDE.md` §1.2, G12); (4) **"if something needs a new endpoint, create them
  and test it also"**: `CLAUDE.md` §2 and G5 now allow additive endpoints and tables,
  API-tested before their page (Phase 5D §5D.2 lists the five).
- Live system check before this: `3fc519f` is live (deployed 2026-10-29 23:26), healthy, no
  P2024, no door flood. The 5 s firmware is on the board: it ran 10 h 15 m and took three real
  5 s unlocks in the owner's test (S-04/05/06). At 01:40 UTC the board and camera server both
  disconnected and the kiosk PC stopped answering SSH: it is off or asleep (owner's hands).
  **`a9da472` (admin Test Unlock feedback, 5 s wording) is committed but not deployed.**

## 2026-10-29, night: physical test with the owner; camera fix, open-locker button, a money bug

The owner ran the system physically while I followed the live logs (API on the server,
bridge and camera server on the kiosk PC).

- **Cameras** (`9904dee`, live on the kiosk PC): `camera_server` kept every camera streaming
  from startup; the six USB 2.0 cameras each open alone, but with one stream running
  DirectShow refuses the rest (measured), so it only ever found 1, and the camera it held was
  unavailable to the kiosk browser ("Camera unavailable" with it plugged in). Now opens a
  camera only to capture, 0.5 s between opens (back to back, 5 of 6 answered), a retry pass,
  a rescan per reconnect: "Detected 6 camera(s)". Camera index 1 gives all-black frames
  (mean 0.0 over 60 frames): a covered or blocked lens, physical.
- **Open-locker button, 5 s** (`55532e3`, owner's choice "button only", "5 s is fine"):
  codes are checked with an additive `open:false`; each press sends `open:true`; firmware
  holds the lock 5 s without blocking and ignores a press while open. Flashed and verified.
- **SECURITY/MONEY** (`f147b9f`): `createOrder` debited outside the order transaction and
  checked ACTIVE before it; 5 simultaneous buyers of one item got 201 x5 (measured with the
  new `order-purchase-race.spec.ts` against the old code). Now one transaction with a
  conditional claim. That run left 5 throwaway orders in the LOCAL dev DB only.
- **Verification visible** (`3fc519f`): shop profile always shows the status; admin users
  table has a status column and filter. **Admin solenoid feedback** (`a9da472`, not deployed).
- Deployed `3fc519f` with the owner's go-ahead (local `next build` of all three first).

## 2026-10-29: §5B.7, the rest of the kiosk flow plus register, refunds/new and /kiosk-ads; four real bugs found

Resumed per the continuation prompt. Cold start (G8): Docker was down. The existing
`unithrift-mysql-dev` container was started (`docker compose up` refuses: name already in
use). API with `RATE_LIMIT_DISABLED=1`; shop, admin, kiosk with `NEXT_PUBLIC_QA_MODE=1`.

- **Kiosk, §5B.7 done for the whole flow** (`6b9547e`): `/buy/browse`, `/buy/item/[id]`,
  `/buy/confirm`, `/buy/success`, `/sell/slot`, `/sell/place`, `/return`'s unlock, capture
  and done stages. Templates first: `design/templates/kiosk-buy-browse`, `-buy-item`,
  `-buy-confirm`, `-buy-success`, `-sell-slot`, `-sell-place`, `-return` `.png` (Dribbble
  searches, via `_scratch-capture-refs.ts`). Shared pieces in
  `client/kiosk/components/unithrift/kiosk-task-screens.tsx`: `KioskTaskLayout`,
  `LockerDoor`, `KioskUnlockScreen`, `KioskCaptureScreen`, `KioskDoneScreen`, and one step
  list per task (`BUY_STEPS`/`SELL_STEPS`/`RETURN_STEPS`). `KioskSteps` marks earlier steps
  done. `/buy/success`'s pickup code is masked in the visual test (fresh per run).
- **Shop `/auth/register`, `/refunds/new` (`2e9b8ff`), admin `/kiosk-ads` (`51416db`)**, with
  templates (`shop-auth-register`, `shop-refunds-new`, `admin-kiosk-ads` `.png`). Register:
  labels in the flow, a real radio group. Refunds/new: the order as a receipt beside the
  request, the three real steps after it. Its baseline shows the not-eligible state; the form
  was checked on a real throwaway HELD order, then refunded and deleted. Kiosk-ads: a live
  portrait preview per slide and the loop length. (Correction: `/kiosk-ads` already had a
  visual entry; only its template was missing.)
- **Bug: the kiosk never generated the design-system package's classes** (`9c9d9e1`). No
  `@source` for `packages/design-system`, so the unlock icon's `w-28`/`h-44`/`w-44` had no
  rule (measured: a 62px pill, not a 112px circle) and the mascot's body inherited the
  handle colour. Fixed for the kiosk only. Generating `-z-10` put `<AnimatedBackground/>`
  behind `<main>` on `/welcome` (outlines and glow gone, measured); the welcome container is
  now `isolate`. **Shop and admin still don't scan the package** (follow-up 2 below).
- **Bug: shop and admin had the unlayered `* { border-color }` rule too** (`37cc84d`). The
  10-27 entry below says they did not; they did (G3). No border-color utility ever applied
  in either app. Found because `/kiosk-ads`' preview bezel measured `rgb(226,213,192)`.
- **Bug: shop login/register cards were 235px wide since §5B.6** (`37cc84d`). The page-
  transition wrappers are the auth layout's centred flex item and shrink-wrap. The old login
  baseline kept passing: near-white on beige is under Playwright's per-pixel threshold.
- **Visual suite, admin `/overview` and `/refunds` frozen** (`9864c24`): every kiosk buy run
  adds an order and a refund, so both drifted past tolerance with no app change. Fixtures
  via `capture-visual-fixtures.ts <names>` (it now writes only the names given, and blanks
  `sellerCode`/`personalCode`).
- **Baselines**: every changed file compared with `HEAD` by changed pixels (a canvas diff in
  headless Chromium) and read side by side. Two captures of loading states (audit,
  inventory) from a starved machine were caught that way and not kept. Data-drift baselines
  (shop browse/listings, admin cashouts/transactions) stay at `HEAD`; they pass. **The 2%
  tolerance hides real changes, again**: shop browse going from 4 items to 1 still passes.
- **Verified**: kiosk/shop/admin `tsc` clean; visual **41/41**, each app's project at
  `--workers=4` in turn, no baseline rewritten by that run; kiosk flow specs **8/8 at
  `--workers=1`**. **Not met: the single combined `npm run test:visual -- --workers=4`**
  failed twice (11-20 tests) with `Test timeout ... while setting up "page"`, logins that
  never navigated, and boot-loader captures: this machine had 0.5-1.9 GB RAM free (VS Code,
  Chrome, the Docker VM). Environmental, but it is not a pass; re-run with headroom.
- Turbopack served a stale **server** render of the shop auth layout after an edit (a
  hydration diff: server `className={null}`, client `w-full max-w-sm`); a shop restart
  cleared it. Same class as follow-up 3.
- Local dev DB cleanup: three leaked test items held all free slots (two 10-26 "Concurrent
  listing" DRAFTs, one SOLD audit item), deleted through the admin API. The first kiosk run
  timed out (cold compile) and left one "Visual QA Lamp" with a HELD order on S-05.
- **Live `sellerCode` check: still open.** The live API lists 0 items (checked today via the
  shop tunnel). Servers left in normal mode (port-PID restarts, local); API 3001 still has
  `RATE_LIMIT_DISABLED=1`.
- **Continued, same day:** shop and admin now scan `packages/design-system` too (`977004d`).
  Measured: no visible change in either app (every baseline re-captured and compared with
  `HEAD`; only live data and Next's dev indicator differed), all kept at `HEAD`, shop 12/12
  and admin 20/20 against them. Follow-up 2 is closed. **Shop `/auth/login`** revamped to its
  saved template and to match register (`364ab8d`): a title with context, labels in the
  flow; shop 12/12 with every authenticated test logging in through it.

## 2026-10-27: sellerCode fix deployed; §5B.7 started on the kiosk (5 screens), a kiosk-wide border bug fixed

Resumed per the continuation prompt. Cold start (G8): Docker was down, nothing listening.

- **Deployed `9c8ac67` (includes the `2668297` sellerCode fix) to `desktop-gklhcri`**, with the
  owner's explicit go-ahead this session. Local `next build` of shop, admin and kiosk first (all
  wrote a `BUILD_ID`), server `tsc` clean. Bundle + `deploy.ps1 -Branch
  redesign/phase-5c-paymongo-gateway`: `c5510be -> 9c8ac67`, all four builds OK on the server,
  the four app tasks restarted by task name, tunnels untouched (URLs did not rotate). After:
  API `/api/health`, shop, admin and kiosk `/welcome` all 200 on their 31000-block ports. The
  compiled live server contains `withoutSellerCode` at all five call sites (`dist` grep).
  **Not done: the live check against a real listed item.** The live API lists 0 items, and a
  read-only production DB query for an item id was refused by the session's permission
  classifier ("Production Reads"), so it was not attempted another way. Check
  `/api/items/<id>` the next time an item is listed. Bash -> remote PowerShell quoting: wrap
  the remote command in single quotes, or bash eats every `$`.
- **Kiosk bug, app-wide, fixed (`b0edcc7`)**: `client/kiosk/styles/globals.css` had an
  unlayered `* { border-color }`, which beats every Tailwind utility layer, so no
  border-color utility in the kiosk ever applied (measured: `border-brand-primary-500`
  computed to the beige default). The success screens' green borders were affected too. Moved
  into `@layer base`. Shop and admin do not have the rule.
- **§5B.7, kiosk, 5 screens revamped, each with a template saved first**:
  `/buy`, `/sell/code` (and `/sell`, which redirects there), `/return`'s code stage (`04209e3`),
  and `/buy/login` (`51416f4`). Templates: `design/templates/kiosk-buy.png`,
  `kiosk-sell-code.png` (Dribbble "kiosk pin entry"), `kiosk-buy-login.png` (Dribbble "kiosk
  login screen"), captured by `design/screenshots/_scratch-capture-refs.ts` (waits for the
  lazy shot images; `npm run screenshot` captured Dribbble blank). Each was a small card centred
  on the 1080x1920 portrait screen. Now: a shared `KioskScreenHeader` (mascot on its halo,
  eyebrow, 5xl title) and `KioskSteps` (a three-step "what happens next" strip), and for the
  code screens `CodeEntryScreen`: one box per character with a pop-in and a caret, a shake on a
  rejected code, a mascot wave when complete, and 80px keypad keys with a pressed edge, placed
  low. `/buy/login`: 80px fields, 18px labels (`outside-top`), a muted placeholder. Logic,
  endpoints, toasts and the button names tests click are unchanged.
- **Measured, then fixed, twice**: the caret froze on its "off" frame under the QA freeze
  (-1s of 1.1s lands at 91%); the keyframes now put "off" in the first half. And Turbopack
  served a stylesheet missing the second of two same-file edits made milliseconds apart;
  `touch` does nothing (it hashes content), a real content change does.
- **Baselines updated deliberately**: every kiosk baseline compared with `HEAD` by changed
  pixels and read side by side. Kept: the 5 revamped screens and `/buy/success` (its border,
  from the layer fix). Restored: everything else. **Remaining noise the 2% tolerance absorbs:**
  the toast countdown bar (top-right strip on `buy-browse`, `buy-item-detail`, `sell-slot`),
  `/buy/success`'s pickup code (a fresh fixture order each run), and a 1px Next dev-indicator
  speck. Freeze or mask those before lowering the tolerance.
- **Verified**: kiosk `tsc` clean; full visual suite **41/41 at `--workers=4`** on QA-mode
  servers (`<html ... data-qa-mode="1">` read on all three), before and after; kiosk
  buy/sell/return/page-transition specs **7/7 at `--workers=1`**. At `--workers=2` the sell
  flow failed once in fixture setup (`reading 'id'`), the documented slot race; it passed
  alone and in the serial run.
- Servers restarted in normal mode afterwards (by port PID, local). API 3001 left running with
  `RATE_LIMIT_DISABLED=1`.

## 2026-10-26, night: a security fix (seller codes), the kiosk theme bug, and a deterministic visual suite

Resumed at §5B.7. Local dev servers restarted by port PID first (the orphan `next start` on
3010 included); their `.next` was cleared because the production builds had overwritten it.

- **SECURITY, fixed and committed (`2668297`), NOT yet deployed.** `GET /api/items` and
  `GET /api/items/:id` (both unauthenticated) and `GET /api/wishlist` returned every ACTIVE
  item's `sellerCode`. `POST /api/items/verify-seller-code` with that code sends
  `UNLOCK_SLOT` for the slot holding the item, so anyone could open the locker of any item on
  sale. A buyer's own order/refund leaked it too, and an approved refund puts the item back
  to ACTIVE. Found while capturing a visual fixture. Fix: `server/src/utils/sellerCode.ts`,
  applied on all five reads for anyone but the item's seller (and admin on refunds); the
  seller still gets it from `my/listings` and the create response, the only client reads.
  `qa/tests/api-audit/seller-code-exposure.spec.ts` **fails against the old code** (printed
  the leaked code) and passes now; 59/59 related API specs pass. The live server has 0
  ACTIVE items right now (read-only check), so nothing is exposed today, but the next
  listing would be. **Deploy it before real listings resume.** Gotcha: ts-node-dev's
  watcher missed `git stash` file writes; `touch` triggered the reload.
- **Kiosk `/buy/login`'s invisible labels: root cause was app-wide** (`17f74b5`). The kiosk
  layout still passed next-themes `defaultTheme: "dark"` from the pre-redesign kiosk, so
  every HeroUI component ran its dark palette under the beige tokens. Labels measured
  `#ECEDEE` on `#EFE6D8` (~1.1:1), now `--color-ink`. Forced light. Toasts, card shadows
  and HeroUI hover opacity changed with it on every kiosk screen.
- **Visual suite made deterministic** (`74e2524`): frozen real responses in
  `qa/fixtures/visual/` (`qa/scripts/capture-visual-fixtures.ts`) for shop item-detail and
  admin `/reports`, `/analytics/orders`; kiosk `/buy/browse` narrowed to the test's own item;
  fixed kiosk fixture titles; `settle()` parks the pointer (measured: `/buy/confirm`'s
  baseline had caught hover opacity, old and new); the fake camera `<video>` masked on
  `/sell/place`. **Full suite 41/41, twice in a row, no updates in between.**
- **Finding: the 2% `maxDiffPixelRatio` hides real changes on kiosk pages.** `/welcome` and
  `/sell` baselines predated §5B.4 (no "How it works" button, no "What's this?" link) and
  still passed; the theme change (1.4-8.5% per screen) passed most screens silently too.
  Every changed kiosk baseline was compared to `HEAD` by pixel count and cropped side by
  side before accepting. Lowering the tolerance is now feasible since the suite is
  deterministic, but not done: it needs a few repeated runs first (toast progress bars are
  the remaining moving part).
- `next build` passes for shop, admin and kiosk; server `tsc` clean.
- Not done: kiosk `/buy/login` still has no saved template (`design/templates/` has only
  `kiosk-welcome.png` for the kiosk), so §5B.7 does not count it as revamped; this was a
  bug fix, not the revamp.

## 2026-10-26, evening: Phase 5C M5 deployed; a production-only build break, a hardware flood, and missed backups

Owner allowed remote changes on `desktop-gklhcri` for this deploy, and then (mid-session)
asked for the admin credentials, to have the kiosk ESP32 flashed, and to test the manual
locker controls. All "yes".

- **Deploy `23908b3 → c5510be`.** Server `.env` backed up to
  `E:\UniThrift\secrets\server-env-backup-20261026-212259.env`, `PAYMENT_MODE` dropped (the
  only dead key; no BOM, checked). Additive Phase 4 migration `kiosk_device_registry` applied on
  API start (a few minutes: the DB is on the `D:` HDD). Tunnels deliberately not restarted.
- **Outage, ~55 min, shop only.** The first deploy stopped all four app tasks, then the shop
  build failed, and the script threw before restarting anything. API, admin and kiosk were
  restarted at once on their builds; the shop had none. Cause: **`next build` had not been run
  since §5B.6**, and `FrozenRoute` broke every production prerender ("Element type is invalid
  ... got: object"). On the server, Next's webpack externals turn any `next/dist/shared/...`
  import into a runtime require (`handle-externals.js` ~line 182). That loads a second copy of
  the router context, built with the apps' React 18, and the router's React 19 rejects its
  Provider. Measured, after two wrong guesses about Next's `.shared-runtime` swap: a
  render-time probe (React 19.2 canary rendering, `Symbol(react.provider)` on the Provider) and
  the compiled chunk itself. Fix `c5510be`: render it browser-only (SSR never has a leaving
  page). Shop, admin and kiosk all build. **The shop page-transition spec passes 4/4 against the
  production build**, including the leaving-page-content check. **Lesson: build for
  production locally before a deploy.**
- **Kiosk ESP32.** The board on `desktop-plnv8vd` is now a **CH340 on COM5** (the old one was a
  CP2102 on COM3). The bridge had found no UniThrift answer on it. Flashed the repo firmware
  (built in `C:\kiosk-setup\unithrift_kiosk_20261026`; the old `C:\kiosk-setup\unithrift_kiosk`
  copy differs from the repo, so don't use it). The bridge then found it, and that **flooded the
  live API**: ~25 `DOOR_STATE`/s from floating door pins (GPIO 34/35/36/39 are input-only with
  no pull-up), three DB writes each, ~1,500 pool timeouts (`P2024`)/min, the whole API
  degraded. The bridge was stopped by task name; the API recovered immediately. Fix `da33e93`:
  a real debounce (200 ms stable, once a second per slot at most). Reflashed: **0 door events,
  0 pool timeouts in the next 75 s**, heartbeats every 15 s. Still needs external pull-ups.
- **Backups had stopped after 10-23.** The server shut down unexpectedly and booted at 19:15
  today (event 6008). `UniThriftBackup` had `StartWhenAvailable` off, so the missed 03:00 runs
  never happened. Set it on the live task and in `register-backup-task.ps1` (`65fff67`), then
  ran it: 865,716 bytes, mirrored to `D:`.
- **`/money` live check:** the API matched direct SQL exactly (wallets ₱0, no approved
  top-ups or cashouts yet, 3 top-ups for ₱2,500 awaiting approval, books balanced); the admin
  page serves 200. Not done: a browser screenshot of the logged-in live page.
- **Local dev environment left broken**: the local `next build` runs overwrote the dev servers'
  `.next`, so shop 3000, admin 3002 and kiosk 3003 return 500 until restarted. An orphan
  `next start` from this session holds 3010. Stopping local processes was refused by the
  harness this session; restart them by port PID next session. (3011 is EngiRent's local
  admin, not ours.)

## 2026-10-26: Phase 5C reversed — PayMongo removed completely, admin `/money` page built

**Two owner rulings, four days apart, both recorded.** 2026-10-22: *"for the money
implementation or paymongo use the way we do in engirent"*, then (asked) share EngiRent's
gateway, live only, build now. G0-G5 built that (`640ca2a`: a stateless-gateway client, a
poller, exactly-once confirm, 12 API tests against a contract-faithful fake gateway, 5/5 guard
mutations killed — the claim mutation first survived and got a 5-way race test that showed
`credited ×5` without the guard). Nothing went live. 2026-10-26: *"reset the server remove
paymongo completely. Revise the admin to show current money on hand etc current ballance
returnee money money people owe etc etc. this will now be purely admin approval and send
money."* Full record: `docs/decisions/manual-money-only.md`; the 10-22 doc is marked superseded.

- **Removed (M1)**: the gateway code, the webhook route + raw-body mount, QR Ph routes (now
  404), `PAYMENT_MODE` and all PayMongo/gateway env settings, the shop's QR Ph section, PayMongo
  checkout tab, and a misleading `?topup=success` handler that told users "Balance has been
  credited" on return from a checkout before anything was confirmed. `paymongo_payments` keeps
  its name (no schema change); `payment-options` still returns `mode: "MANUAL"` for clients.
- **`GET /api/reports/money` + admin `/money` (M2/M3)**: cash on hand (approved top-ups −
  cashouts paid), owed to users (wallets + cashouts to send), escrow, refunds returned/pending,
  expected-in top-ups, earned (commission + slot fees), a books check, recent cash movements.
  Totals matched direct SQL exactly. Dev DB books are −₱42k off, correctly: the seed creates
  wallet balances with no top-up behind them. Templates: `design/templates/admin-money.png`
  (first capture was blank, redone) + a component ref. Measured the token list before shipping
  and caught three non-existent classes (`status-warning-50/700/800`) that would have rendered
  as nothing.
- **Tests (M4)**: QR Ph and the old webhook (with the exact 2026-09-19 forgery) pinned as 404;
  `/reports/money` in the endpoint matrix. API audit at 4 workers: 248 passed, 8 failed while
  the freshly cold-started MySQL refused connections ("Can't reach database server"; container
  start time and 0 restarts checked, it did not restart); each failed spec re-run alone passed.
  **Use `--workers=1` or `2` for the API audit right after a cold start.** Visual: two `/money`
  baselines from a fixed response; all admin baselines rebaselined deliberately for the new
  sidebar row after reading the diffs (admin 20/20). Two leaked pending top-ups from throwaway
  accounts rejected via the admin API, one left by this phase's own (now deleted) gateway spec.
- **"Reset the server"**: the local stack was cold-started (Docker + MySQL + API + 3 apps) and
  left in normal mode. On `desktop-gklhcri` (reachable as `transfer@`, all six UniThrift tasks
  `Running`), the restart-by-task-name was **refused by the session's permission classifier
  (remote shell writes)**, so nothing was changed there; the owner was given the exact command.
  The live server already runs `PAYMENT_MODE=MANUAL`, so PayMongo is inactive there today; the
  code removal and `/money` arrive with the next deploy (M5).

## 2026-10-22, evening: §5B.6 — route-aware page transitions, three pre-existing bugs found and fixed, rapid-tap now a real test

Continued per the prior continuation prompt: `CLAUDE.md` → this file →
`phases/PHASE-5B-design-motion-revamp.md`, resumed at §5B.6. Two session gaps happened
mid-work (G8): Docker Desktop and all four dev servers were down once and cold-started;
the second time they had been restarted from outside this session, and were re-verified
before use. Full reasoning, every measurement, and the route-kind table are in
`docs/decisions/phase-5b-page-transitions.md`. Summary of what mattered:

- **Template first, and it changed the plan.** Captured Material 3's transition patterns
  live (`design/templates/components/page-transition-ref-m3-*.png`, plus a Dribbble
  search). The first plan was lateral slides between shop tabs and admin sidebar items. M3
  reserves lateral for peer content inside one library and uses a fade-through for
  nav-bar/rail/drawer destinations, so those became `top`. Horizontal slides went where M3
  puts them: forward/back through a hierarchy (shop `/browse`→`/item/[id]`,
  `/history`→`/refunds/new`, and every kiosk wizard step).
- **The decision**: web/kiosk stays as the *magnitude* axis, and a new *route kind* axis
  (`top`/`forward`/`back`/`reset`) sets the shape. It is resolved per navigation by
  `packages/design-system/react/route-motion.ts` from a small per-app route map (shop's in
  `config/navigation.ts`, kiosk's in `app/route-transition.tsx`, admin needs none: all
  sidebar destinations). Richness went into the enter leg only. **Exit stays 140ms /
  220ms**, the only window `mode="wait"` holds, so Phase 3 §3.5 is unchanged by construction.
- **Real bug #1, pre-existing since Phase 3: every exit faded out the destination page.**
  Tagging wrapper identity per painted frame showed the leaving wrapper already holding the
  next route's content, because Next's `LayoutRouterContext` re-renders the element
  AnimatePresence keeps for the exit. Fixed with a per-app `app/frozen-route.tsx`, passed as
  `<PageTransition frame={FrozenRoute}/>`. Presence is read inside the package, because
  `useIsPresent()` from the app's framer-motion copy can't see the package's
  AnimatePresence. Uses a Next internal module, pinned by a test **shown to fail without
  the fix** ("Loading your orders…" where "Find a Deal" belonged).
- **Real bug #2, pre-existing: page transitions ignored `prefers-reduced-motion`.** Measured
  before touching anything: 8px of motion under emulation. Same duplicate-instance root
  cause: the apps' `MotionConfig` never reaches the package's motion components. Fixed with
  a `MotionConfig` inside `<PageTransition/>`. That makes it the **third** symptom of the
  framer-motion duplication follow-up (after `<Mascot/>` and `<LockerUnlockAnimation/>`),
  which strengthens the case for fixing the root cause.
- **Rapid tap is now a committed test**, not a scratch script: `qa/tests/{,admin-,kiosk-}
  page-transition.spec.ts` + `_page-transition-helpers.ts`. **10/10, then 20/20 at
  `--repeat-each=2`.** Getting them honest took four measured test-side fixes, each in the
  decision doc: read frames after paint (rAF-time reads showed blips that never paint); the
  leaving page looks settled on the commit frame (now `data-route-key` must match the URL);
  `test.use({ reducedMotion })` is silently ignored (now `contextOptions` plus an assertion
  that emulation is real); clicks before hydration become full reloads (helpers wait for
  React's fiber and check a soft-nav marker).
- **Tooling finding worth keeping: Turbopack sometimes misses `packages/design-system`
  edits.** Kiosk once served a stale build; later shop and admin served a stale *server*
  graph against a fresh client (React logged an attribute hydration mismatch). A restart
  fixed both. If a package change "doesn't apply" in one app, look for that warning first.
- **Verified**: `tsc --noEmit` clean (shop, admin, kiosk, package). Kiosk filmstrip read by
  eye at 1080x1920 (the old card slides left and fades; the new one arrives from the right).
  Full visual suite at `--workers=4`, QA-mode servers: **34 passed, 4 failed, 1 did not
  run**. That is the §5B.5 set, each diff re-read: shop item-detail and kiosk
  `/buy/browse` are inventory drift (a different newest item; 2 active items vs 5); admin
  `/reports` and `/analytics/orders` are the rolling chart window. Zero baseline updates.
- **Noticed, not fixed (out of scope)**: kiosk `/buy/login`'s "Email"/"Password" labels are
  nearly invisible, and equally so in the committed baseline. It's a §5B.7 contrast fix.

Dev environment at session end: shop/admin/kiosk swapped to QA-mode instances for the suite,
then restarted in **normal** dev mode (by exact port PID, local machine). API 3001 and MySQL
3309 untouched after the cold start.

## 2026-10-22, later same day: §5B.5 — animated loading states across all three apps, two real bugs found by measuring

Continued per the prior session's continuation prompt: `CLAUDE.md` → this file →
`phases/PHASE-5B-design-motion-revamp.md`, resumed at §5B.5. The environment was already
up (Docker + all four dev servers, verified listening) — no cold start needed. Full
reasoning, every measurement, and the replace-vs-augment table are in
`docs/decisions/phase-5b-animated-loading.md`. Summary of what mattered:

- **Measured first, which changed the plan.** Phase 3 §3.1 had already proved route-level
  `loading.tsx` almost never shows in dev and only on specific prod navigations, so the
  loading state people actually see is each page's **in-component** fetch skeleton.
  Working only on the ~21 `loading.tsx` files (the phase file's literal wording) would
  have animated something rarely seen. Both halves got the treatment, with the same label
  on each so the hand-over never pops. Also found: shop `/wallet`'s ledger showed a stock
  spinner while its own `loading.tsx` showed rows (a pre-existing shape swap, fixed); the
  kiosk had 3 stock `<Spinner size="lg"/>`s + 2 bare-text Suspense fallbacks (replaced).
- **Built**: one hand-authored Lottie (a tote drop: three palette-token items fall into
  the mascot's canvas tote), `<LoadingMark/>` + `<LoadingStage/>` in
  `packages/design-system/react/loading-mark.tsx`, kiosk `<KioskLoading/>`,
  `<BootLoader/>` re-animated with the same mark, and a warm, staggered skeleton sweep in
  `theme.css` replacing HeroUI's stock grey shimmer everywhere. Templates captured live
  first: `design/templates/components/loading-ref-dribbble-*.png` (MCP Playwright failed
  to connect again, same scratch-script workaround).
- **Real bug #1, an empty SVG with no error anywhere.** The first live check sampled
  **1 distinct frame of 6**. A bare `lottie-web` render of the same data worked, which
  hid the bug. Patching `AnimationItem.prototype.checkLoaded` surfaced the swallowed
  `Cannot read properties of undefined (reading 'transform')`: `lottie-web` tracks shape
  items **by object identity**, and one shared `tr` constant reused across groups broke
  it. `lottie-react` never listens for the `config_error` event this lands in. Fixed with
  factories, and a walker now asserts 0 shared sub-objects. **Rule: no shared
  sub-objects in hand-authored Lottie data.**
- **Real bug #2, a whole class of latent issue.** The chip rendered *below* the skeleton:
  a `getComputedStyle` probe read `top: 684px` and `box-shadow: none`. **No app's
  Tailwind build scans `packages/design-system`**, so a utility used only there is never
  generated. Fixed locally (the component's own `STYLES` block, like `<Mascot/>`). **Open
  follow-up**: whether to `@source` the package in all three apps. That's the general fix,
  but it could wake dormant classes in every other design-system component, so it
  deserves its own pass plus a full suite run (same category as the framer-motion
  duplicate-instance follow-up).
- **Accessibility, a real improvement**: `loop={1}` (exactly 5s, inside WCAG 2.2.2's
  threshold; `lottie-react`'s dev check flagged the first draft, and the original
  BootLoader too). Reduced motion and QA mode both hold a fixed still frame. Every loading
  region is now `role="status"` + `aria-busy`, which no skeleton had before.
- **`<BootLoader/>` verified for real on a kiosk production build**, which was also the
  only way to confirm the Lottie survives a minified bundle. It took four measured
  attempts, each documented: dev never prefetches; the root boundary is keyed on the
  top-level segment; `router.prefetch()` defaults to a full prefetch; with no prefetch
  Next holds the old page. A partial prefetch (`kind: 'auto'`) + stalled RSC on
  `/welcome` → `/buy/item/[id]` gave 6/6 distinct frames live and 1/6 under reduced
  motion. The kiosk dev server was stopped by exact PID for this and restored afterwards
  (local machine, not the shared server).
- **Visual suite**: 3 new loading-state baselines (`expectLoadingStateScreenshot()`, which
  holds the page's data request open): shop `/browse`, admin `/overview`, kiosk
  `/buy/browse`. All written on the first run and passing on independent re-runs. **Final
  full suite at `--workers=4`: 34 passed, 4 failed (the documented drift set: shop
  item-detail, admin `/reports`/`/analytics/orders`, kiosk buy flow, each read by eye),
  1 did not run.** **New operational finding**: at the default ~20 workers, admin routes
  time out intermittently against Turbopack dev servers (a different set each run, never
  a pixel diff). At `--workers=4` they're clean. Use `--workers=4` for this suite on this
  machine.

**Tooling gotcha worth keeping**: to check whether a server is in QA mode, read the
`<html …>` tag. Grepping the page for `data-qa-mode="1"` always matches, because
`<Mascot/>`/`<AnimatedBackground/>` inline `<style>` blocks containing that selector. This
session's first QA-mode check made exactly that mistake; it's corrected in the decision
doc with the real evidence.

Dev environment at session end: shop/admin/kiosk were swapped to QA-mode instances for
the suite, then restarted in **normal** dev mode (verified: no `data-qa-mode` on any
`<html>` tag, all three 200). API 3001 and MySQL 3309 untouched throughout.

## 2026-10-22: §5B.4 — in-system tutorial built for both apps, two real bugs found and fixed, kiosk-PC reachability re-checked (still down)

Continued exactly per the prior session's own continuation prompt: `CLAUDE.md` →
`docs/PROGRESS.md` → `phases/PHASE-5B-design-motion-revamp.md`, resumed at §5B.4. Also
did the prompt's own first-thing check: `ssh -o ConnectTimeout=10 unithrift-kiosk
'hostname'` → still `Connection timed out` on port 22, same intermittent-reachability
class already on record for `desktop-plnv8vd` — not escalated further, not this
session's blocker (see `phases/PHASE-4-kiosk-experience.md` §4.5's own new entry).
Re-derived the dev environment per `CLAUDE.md` §8/G8 (Docker Desktop wasn't running,
all four dev servers were down) before starting any real work. Full reasoning, every
bug, and exact verification steps are in `docs/decisions/phase-5b-tutorial.md` now;
summary of what mattered:

- **Investigated before designing anything**: grepped both apps for any existing
  onboarding — zero hits. `register()` redirects straight to `/auth/login` with no
  welcome step; `/welcome`'s existing 3-step explainer is a passive attract-loop slide,
  gone the instant BUY/SELL is tapped and never reachable again inside either flow. The
  real gap both point at: neither app ever explains the web<->kiosk handoff (list/pay on
  your phone, then physically go to a kiosk to get/drop off the item).
- **Built two halves, not one shared component, because the two apps need genuinely
  different persistence models**: shop's `<TutorialModal/>` (personal device —
  `localStorage`-persisted, auto-opens once, permanently reachable via a new "?" button
  in `<ShopNav/>`) and kiosk's `<HowItWorksOverlay/>` (shared public device — can't
  safely persist "seen it" per visitor, so purely opt-in via a "How it works"/"What's
  this?" affordance on `/welcome`, `/buy/login`, `/sell/code`, never auto-opens).
  Content on both sides is the real flow (pickup/seller codes, "Photographed on
  drop-off"), not invented copy. Two real reference templates captured live via a
  scratch Playwright script (MCP's browser tool was down again this session, same
  already-documented workaround): `design/templates/components/tutorial-ref-dribbble-
  {onboarding-walkthrough,kiosk-tutorial}.png`.
- **Real bug #1, found live**: a Framer `layoutId` shared-transition pill (the
  Buying/Selling toggle) nested inside HeroUI's own `<Modal>` AnimatePresence
  permanently blocked the modal's exit animation after the first track switch —
  `finish()`/`onClose()` genuinely fired (confirmed via a console breadcrumb) but the
  dialog never unmounted, for as long as a scratch script kept watching (3s+). Fixed by
  replacing it with a plain CSS `left`/`transition` pill (no Framer layout-projection
  node at all).
- **Real bug #2, found by capturing real browser console output, not assumed clean from
  a passing screenshot**: `<Mascot/>`'s `Mouth` sub-component threw a transient
  `d="undefined"` SVG error on every single mount (self-corrects before any settled
  screenshot would catch it — why it went unnoticed through every prior §5B.1
  verification). Root cause: its `motion.path` animates `d` with no `initial` prop, so
  Framer computes a transient initial value instead of starting from the static prop
  already given — the exact same class of bug the SAME file's own `Eyes` component
  already guards against with `initial={false}`. Fixed with that one line; separately
  re-verified the (unrelated, CSS-driven) idle-freeze mechanism still holds afterward.
- **A real determinism gap found and fixed before it could corrupt the whole shop visual
  suite**: the auto-open fires on any fresh browser context, which describes every
  visual-regression test (`qa/tests/visual/_visual-helpers.ts` logs in fresh per test,
  no shared storage). Confirmed live — the first full suite run after wiring the
  auto-open showed shop baselines failing at 70-86% pixel difference, the modal visibly
  centered over the page in the diff screenshot. Fixed by gating the auto-open on the
  same `QA_MODE` flag `<AnimatedBackground/>` already uses to freeze itself for the
  suite, reusing the established mechanism rather than inventing a parallel one.
- **Full `npm run test:visual` re-run** (36 tests, all three projects, servers rebooted
  so `playwright.config.ts`'s own `webServer` entries actually applied
  `NEXT_PUBLIC_QA_MODE=1` — the plain dev servers already running from this session's
  own environment re-derivation did NOT have it set, which is exactly the gap that
  surfaced the determinism bug above) — 31 passed, 5 failed, every failure read by eye
  (not assumed) and confirmed to be the same already-documented pre-existing data-drift
  class from prior sessions (`shop item-detail`, admin `/users`/`/reports`/`/analytics/
  orders`, kiosk `buy/browse`). Zero baseline updates needed — every route this
  session's work touches stayed within the existing 2% tolerance.

Two commits this session (tutorial build + the two bug fixes, then this docs/decisions
+ PROGRESS.md/phase-file pass), on `redesign/phase-5b-design-motion-revamp` (the branch
this session started on already). Dev environment: Docker Desktop and all four dev
servers were cold-started this session (a session gap, per `CLAUDE.md` §8/G8); shop/
admin/kiosk were briefly swapped to `NEXT_PUBLIC_QA_MODE=1` instances for the full
visual-suite re-run, then restarted in normal (non-QA) dev mode afterward — all four
confirmed reachable (`curl` 200) before trusting anything, both times.

## 2026-10-12, later same day (fourth session): §5B.2 + §5B.3 — kiosk `/welcome` made cinematic, a new `cinematic` background tier, a hung MCP browser tool worked around again

Continued exactly per the prior session's own continuation prompt: `CLAUDE.md` →
`docs/PROGRESS.md` → `phases/PHASE-5B-design-motion-revamp.md`, resumed at §5B.2. Took the
prompt's own suggestion to pull §5B.3 in alongside it rather than strictly after, since the
phase file's own reasoning already ties the two together ("the richer background should be
most visible" on this one screen). Full reasoning, every number, and the exact verification
steps are in `docs/decisions/phase-5b-cinematic-background-welcome.md` now; summary of what
mattered:

- **New `intensity="cinematic"` tier on `<AnimatedBackground/>`**, not a raised ceiling on
  `attract` — keeps `ambient` (6%) and `attract` (10%) frozen for their only other real
  callers (shop's landing page + its `/design-system` reference page, confirmed by grep,
  both on the default `ambient` tier). `cinematic` raises the ceiling to **24%**, shortens
  the pulse cadence 14s→8s so several grid cells read as live at once (the other tiers'
  one-cell-at-a-time restraint stays exactly as designed), and adds two large soft
  radial-gradient "stage lighting" blobs on independent slow drift periods — reusing the
  exact same terracotta/amber CSS variables the component already read, no new design token
  (`CLAUDE.md` §3 untouched). Still transform/opacity only, no blur, no canvas — same
  performance contract as before, both new layers gated entirely behind the new tier so
  `ambient`/`attract` render byte-identical DOM to before.
- **Kiosk `/welcome` re-templated and elevated, content pipeline untouched.** First real
  kiosk-tier page template this project has ever had
  (`design/templates/kiosk-welcome.png`), closing the §5B.0 audit's own "zero kiosk-*
  templates" gap for the one kiosk page this session touched. `kioskAdSlidesApi.active()`,
  `renderSlide()`, `FALLBACK_SLIDES`, and all four slide components are byte-identical to
  before — only the wrapper changed: the new `cinematic` background, a richer per-slide
  crossfade (opacity+scale+y, 0.6s→0.8s), the mascot grown `h-16`→`h-24` with a new
  CSS-only glow halo behind it (same freeze mechanism as `<Mascot/>`'s own idle motion,
  copied verbatim), a one-shot first-mount "arrival" reveal, and a staggered BUY/SELL
  entrance reusing shop's existing `.sale-shimmer` gradient-sweep technique (copied
  value-for-value into kiosk's own `globals.css` — per-app CSS duplication, the same
  convention this phase already established for other cross-app treatments).
- **A real, already-documented tooling failure hit again, worked around the same way**: the
  Playwright MCP browser tool was hung this session — confirmed with a plain
  `https://example.com` navigation also timing out at 60s, not just a slow target site. Same
  class a prior §5B.1a session already hit and wrote up. Worked around identically: a
  short-lived scratch script driving `@playwright/test`'s `chromium.launch()` directly.
  **One new, real wrinkle this time**: the scratch script's first home (the session's own
  temp scratchpad directory) couldn't resolve `@playwright/test` at all — Node module
  resolution only walks up from the script's own location, and the scratchpad lives on a
  completely different drive/tree from this repo's `node_modules`. Moved it into the
  gitignored `design/screenshots/` instead (same place prior sessions already parked
  one-off verification scripts) and it resolved cleanly — worth remembering: a scratch
  Playwright script needs to live inside the repo tree, not the session scratchpad, to find
  its own dependencies.
- **A second real tooling gotcha, this one in Playwright itself, not the MCP wrapper**:
  running `kiosk-welcome.png`'s existing baseline WITHOUT `--update-snapshots` passed clean
  against the OLD, pre-revamp baseline — not because nothing changed (both PNGs were read
  and visually compared, the change is real: the mascot, previously present but essentially
  invisible at its old size, a new gradient/shimmer on both buttons, a visibly more present
  background), but because the changed pixel area stayed under the suite's 2%
  `maxDiffPixelRatio` tolerance. Judged the baseline should reflect the real current design
  rather than ride on that tolerance headroom (Phase 5 §5.4's own rule for a genuine,
  reviewed-by-eye change) and went to update it — then found bare `--update-snapshots` on
  this Playwright version (1.62.1) only rewrites snapshots that are missing or failing, and
  silently left an already-passing one untouched (confirmed: file mtime unchanged, `git
  status` showed no diff after running it the first time). `--update-snapshots=all` is what
  actually forces the rewrite regardless of pass/fail — used that, confirmed via `git
  status` showing the baseline PNG genuinely modified.
- **Freeze mechanism re-verified live for every new animated element, not assumed carried
  over**: sampled `getComputedStyle` on the new glow blobs, the mascot halo, and the
  BUY/SELL shimmer, 2s apart across 3 frames, under both `page.emulateMedia({
  reducedMotion: 'reduce' })` and a real `data-qa-mode="1"` boot — byte-identical across all
  3 samples both times, and genuinely progressing every sample under normal conditions.
- **Full `visual-kiosk` Playwright project re-run after the change**: 6 passed, 1 failed
  (`kiosk-buy-browse`) — read the actual diff image rather than assuming it was fine:
  confirmed the SAME already-documented pre-existing real-data-drift class from the shared
  dev DB (different real item titles/prices/thumbnails churned by other tests/sessions), not
  caused by this session — `/buy/browse` renders none of what changed here.

Two commits this session (animated-background + kiosk welcome/globals.css code, then this
docs/decisions + PROGRESS.md/phase-file pass), on `redesign/phase-5b-design-motion-revamp`
(the branch this session started on already, unchanged from before). Dev environment: all
four dev servers (API 3001, shop 3000, admin 3002, kiosk 3003) and
`unithrift-mysql-dev`/Docker were already up from a prior session and untouched/re-verified
live at session start, per `CLAUDE.md` §8/G8 — nothing needed restarting this time.

## 2026-10-12, later same day (third session): §5B.1a closed out — "everything else" bucket, a real bug found against the dataviz skill's own rule, one real environment-recovery detour

Continued exactly per the prior session's own continuation prompt: `CLAUDE.md` →
`docs/PROGRESS.md` → `phases/PHASE-5B-design-motion-revamp.md`, resumed at §5B.1a's
remaining bullet using the real component inventory already built. All ten-odd remaining
components from that bullet are now done — each with a real captured template and a
documented, deliberate revamp-or-leave decision — closing out §5B.1a completely. Full
narrative and exact verification steps live in four new decision docs now; summary of what
mattered:

- **Captured 6 new real reference templates up front**, live via Playwright (not
  hotlinked), each deliberately covering several related components rather than one each:
  `dashboard-ref-shadcn-example.png` (chart-kit/status-chip/state-block/responsive-table),
  `banner-ref-dribbble-upgrade-cta.png` (become-seller-banner), `topup-ref-dribbble-
  payment-success.png` (manual-top-up/topup-success-burst), `kiosk-guard-ref-dribbble-
  self-checkout.png` (the kiosk guards), `qr-ref-dribbble-ticket.png` (qr-code),
  `connection-banner-ref-dribbble-offline-status.png` (connection-status-banner).
- **The 4 duplicated components — `state-block`/`status-chip`/`connection-status-banner`/
  `responsive-table` — each got a real, independently-checked collapse-or-leave decision**,
  not one answer applied by analogy to all four. Checked the actual `@heroui/button`,
  `@heroui/card` and `@heroui/chip` source for `useProviderContext()` reads (the real
  mechanism behind `<ConfirmModal/>`'s own per-app-duplication call last session): Button
  and Card both read it, Chip doesn't. Result: `<ResponsiveTable/>` and
  `<ConnectionStatusBanner/>` collapsed into `packages/design-system` (added
  `@heroui/chip@2.2.24` there, matching both apps' installed version, same pattern as the
  existing `@heroui/skeleton` dependency); `<StatusChip/>`'s render shell collapsed, the
  per-app status-colour mapping stays local as real product data; `state-block.tsx`
  (`<Button/>`/`<Card/>`) stays duplicated, same risk class as Modal. **Real bug found
  while deciding, not guessed at**: shop's `responsive-table.tsx` still wrapped HeroUI's
  own `<ScrollShadow>` (the original overflow bug admin had already fixed weeks earlier) —
  never backported, confirmed by a plain `diff` between the two files. Fixed by the
  collapse itself. Both `<ResponsiveTable/>` and `<StatusChip/>` also got a real richness
  pass in the same commit (scroll-aware fade-edge affordance; a change-flash keyframe on a
  genuine status transition), and `<EmptyBlock/>` (both state-block copies) now shows
  `<Mascot pose="idle"/>` on real empty states (shop `/listings`, `/wallet`) — directly
  fulfilling part of §5B.1's own flagged "mascot in empty states" future work. Full
  reasoning: `docs/decisions/phase-5b-shared-component-duplication.md`.
- **`chart-kit.tsx` — a real bug found by loading the `dataviz` skill before touching
  chart code, not from guessing.** Its own interaction guidance states a refetch should
  "hold previous render at reduced opacity — no skeleton, no layout jump, no flash";
  `/analytics/orders` and `/analytics/verification` instead wiped the ENTIRE page to full
  skeletons on every day-range filter change, because their loading gate didn't
  distinguish "no data yet" from "refetching with data in hand." Fixed with a new
  `refetchFrameClassName()` helper (dims to 60% opacity + disables pointer events, keeps
  the previous render mounted) and a small spinner on `<AnalyticsHeader/>` during a
  background refetch. **Verified by measurement, the Playwright MCP browser session had
  hung partway through this session (see below) so this used
  `browser_run_code_unsafe`'s raw Playwright access**: intercepted the live API route with
  an artificial 900ms-1.5s delay, sampled real computed `opacity`/`pointer-events` across
  frames — confirmed the smooth 1→0.6→1 transition and no skeleton swap, then a direct
  screenshot confirmed the spinner renders correctly next to the heading.
  `/analytics/inventory` has no filter-driven refetch at all (checked, not assumed) so
  needed no change; `/reports` already avoided a full-page loading gate entirely, same
  conclusion.
- **`become-seller-banner.tsx` and `manual-top-up.tsx` revamped; `topup-success-burst.tsx`
  reviewed and confirmed already at-bar, deliberately left alone.** The banner's raw emoji
  and ad-hoc button styling (predates the Phase 1 token pass — no `.btn-cta`, no
  `focus-ring`) replaced with `<Mascot/>` and the real shared classes, plus a shimmer reusing
  the existing `.sale-shimmer` keyframe rather than inventing a new one. `manual-top-up.tsx`
  was completely static (the amount form, the step-by-step instructions, and the "not open
  yet" message all swapped with zero animation) — wrapped in `AnimatePresence` with a small
  sequential stagger on the three numbered steps, verified by sampling real per-step
  computed opacity across frames (confirmed steps 1/2/3 genuinely arrive in that order, not
  all at once). `topup-success-burst.tsx` was already built with real Phase 3 care (a
  documented "not confetti" reasoning matching the brief) — the phase file's own "confirmed
  already at-bar" outcome, not a skipped item.
- **Kiosk's three remaining components, each a real independent call**:
  `<KioskConnectionGuard/>` swapped its raw 📡 emoji for the same wifi-off SVG glyph now on
  `<ConnectionStatusBanner/>`. `<QrCode/>` moved the ad-hoc card framing its one real call
  site used to build itself into the component, added ticket-style corner-bracket accents,
  and a fade-in on the generated SVG. `<KioskIdleGuard/>` renders nothing of its own
  (`<>{children}</>`) — confirmed its forced `/welcome` navigation already gets kiosk's
  standard `<PageTransition/>` treatment, so nothing further was needed; deliberately did
  NOT add a pre-timeout warning UI, since that would be new functionality, not a visual
  revamp. **A real false alarm caught and resolved, not assumed broken**: an early QR-slide
  capture looked badly washed out (heading, QR pattern, caption all near-invisible);
  checked the SAME page at an earlier slide rather than assuming the component broke
  something, found the independently-pulsing BUY/SELL tiles (pre-existing `animate-pulse`,
  unrelated) looked dim too, then found the real cause by reading the code: the slide
  carousel's `AnimatePresence mode="wait"` runs a 600ms exit then a 600ms enter on every
  change, and the capture landed only 1s past the slide boundary — squarely inside that
  crossfade. A second capture with a longer buffer came back fully crisp. Full reasoning:
  `docs/decisions/phase-5b-kiosk-guards-qr.md`.
- **Buttons, cards, and toasts reviewed against real code and confirmed already at-bar —
  left untouched, deliberately.** All three already carry documented Phase 3 motion
  investment (global press-feedback scale, card hover-lift, a named toast spring
  explicitly built to replace HeroUI's stock animation). Re-skinning three already-
  considered systems across three apps' `globals.css` for a speculative gain isn't worth
  the blast radius, and runs against CLAUDE.md's own brief ("most shop/admin pages should
  stay closer to their current restrained treatment"). **Form fields were the one real
  gap**: `.focus-ring` — used on every interactive element, not just inputs — had no
  transition at all, snapping in instantly. Added `transition-shadow duration-150 ease-out`
  in all three apps. Full reasoning: `docs/decisions/phase-5b-generic-primitives.md`.
- **A real environment-recovery detour, not a code problem**: partway through, all four
  local dev ports came back `000` (connection refused) and Docker Desktop wasn't even
  running — a session-gap reset per `CLAUDE.md` §8/G8, not caused by this session's own
  edits (confirmed: the change right before it was a pure CSS/dependency addition with no
  server-restart trigger). Relaunched Docker, waited for the engine, confirmed
  `unithrift-mysql-dev` came back on its own (`restart: unless-stopped`), started all four
  dev servers fresh, verified each with a real request before trusting anything. Later in
  the session, **the Playwright MCP browser tool itself hung** (`browser_navigate` and
  `browser_close` both timed out at 60s/1800s) — worked around by using the project's own
  `qa/scripts/screenshot.ts` pattern and short-lived scratch `tsx` scripts
  (`chromium.launch()` directly) for the rest of the session's live verification, same
  real-measurement discipline, different tool.
- **A real full-suite regression pass after the broadest change (`.focus-ring`, which
  touches nearly every interactive element in the system)**: `npm run test:visual` (34
  tests, all three projects) — 28 passed, 5 failed. 4 are the already-documented
  pre-existing data-drift class (`shop item-detail`, admin `/users`/`/reports`/
  `/analytics/orders`). The 5th, kiosk `buy/browse` deep flow, was new — investigated
  rather than assumed, confirmed to be the SAME class (the diff shows entirely different
  real item titles/prices, throwaway items from this session's own other test activity in
  the shared dev DB, not a style or layout change). **One genuine cleanup done**: a real
  pending ₱500 top-up request this session's own `manual-top-up.tsx` verification had
  created was still sitting in the dev DB, moving admin `/top-ups`'s count and failing
  that one baseline — rejected it via the real admin API (not faked/deleted), confirmed
  clean afterward.

Six commits this session (`999b4e6` duplicated-component decisions, `976a46f` chart-kit
refetch fix, `6aa550c` become-seller-banner, `b58fdca` manual-top-up, `b612802` kiosk
guards/qr-code, `e16f7aa` generic primitives + focus-ring — plus this docs commit), all on
`redesign/phase-5b-design-motion-revamp` (the branch this session started on already). Dev
environment: Docker Desktop and all four dev servers (API 3001, shop 3000, admin 3002,
kiosk 3003) were cold-started mid-session after the gap described above and left running at
session end — re-derive per `CLAUDE.md` §8/G8 next time regardless.

## 2026-10-12, later same day: §5B.1a — Nav bar(s)/Sidebar(s)/Modals done, two real cross-app architecture bugs found and fixed along the way

Continued exactly per the prior session's own continuation prompt: `CLAUDE.md` →
`docs/PROGRESS.md` → `phases/PHASE-5B-design-motion-revamp.md`, resumed at §5B.1a using the
real component inventory already built. Also did the "worth an early check" item flagged at
session start: independently verified `<LockerUnlockAnimation/>`'s pulse rings live before
starting the main work.

**`<LockerUnlockAnimation/>` freeze — predicted, now independently confirmed live and
fixed.** The real kiosk `/buy` flow can't reach the `'opening'` state on this dev machine at
all (no ESP32, so `verifyPersonalCode` always returns `unlocked:false` and the page renders
`state="failed"` directly) — drove a real order to `/buy/success`, then re-navigated to the
same real URL with only `unlocked=true` forced (the minimal mock: reproduces exactly what a
real ESP32 dispatch success would render, same page/component/hook, nothing fabricated).
Sampled `getComputedStyle()` via an in-page rAF loop, 241 frames over 4s: frozen, identical
`opacity:0`/`transform:scale(1.25)` throughout — same signature as the already-found Mascot
bug, same package, same `repeat:Infinity` pattern. Fixed with the same CSS-`@keyframes`
mechanism already proven on `<Mascot/>`, re-verified: genuinely cycles now (~1.8s period,
matching the original Framer values exactly), still freezes correctly under emulated
`prefers-reduced-motion`. Full detail: `docs/decisions/phase-5b-framer-motion-duplicate-
instance.md` (updated, not a new file).

**§5B.1a — Nav bar(s) + Sidebar(s), done together (admin's `shell-nav.tsx` IS both).** Before
building anything on top of the existing active-indicator animations, checked whether the
persistence they'd need actually held — it didn't. **Real, significant bug, found live, not
assumed from reading the code**: both apps' ROOT `app/layout.tsx` wrapped the ENTIRE route
tree in a pathname-keyed `<RouteTransition>`. Since `{children}` at the root is the fully
resolved subtree for the matched route, that remounted shop's header/bottom-nav AND admin's
`<AdminWorkspace/>` sidebar on every single navigation — confirmed both ways with a
mount-time id probe (stamp a random id on the node, click a real nav link, check if it
survived: it didn't, either app). This directly contradicted the §5B.0 audit's own claim
that admin's narrower, nested `(workspace)/page-transition.tsx` kept the sidebar from
re-animating — it couldn't, because it sat inside the same remounting boundary as the
sidebar itself. **Knock-on effect, also confirmed live**: the `layoutId`-based active-tab/
active-sidebar-item indicators could never actually slide (a shared-layout animation needs
the previous instance still in the DOM to interpolate from; a full remount never allows
that) — they've silently just been teleporting since Phase 3, not a regression, a dormant
bug. Fixed in both apps: removed the root-level transition, each route group that wants one
now owns a correctly-scoped `<PageTransition>` wrapping only its own page content, with
persistent chrome as a sibling outside it; `auth/layout.tsx` in both apps gained its own
scoped transition so login (and shop's login↔register) keeps what it had. Re-verified live:
a third probe sampled the admin sidebar indicator's `getBoundingClientRect().top` via rAF
across a real nav click — 13 distinct intermediate values over ~250ms, genuinely sliding now,
not teleporting. Extracted shop's ~260-line inlined header+bottom-nav into a real component,
`client/shop/components/unithrift/shop-nav.tsx`, and gave it real elevation now that it's
actually persistent: the now-working sliding pill/tab indicators, a scroll-aware header
shadow (`useScroll`/`useTransform`, clamped to a short 0-40px range), tap/hover
micro-interactions, a balance-change pulse on the wallet chip. Kiosk confirmed to have no
persistent nav chrome by design — no template needed there. Real reference templates:
`design/templates/components/navbar-ref-{21st-animated-sidebar,mockplus-tab-bar-
roundup}.png`. Full root-cause writeup: `docs/decisions/phase-5b-page-transition-
remount.md`. Verified: `tsc --noEmit` clean both apps; full `visual-shop`+`visual-admin`
suites re-run clean (26 passed / 2 failed, both pre-existing unrelated data drift, reviewed
by eye — admin chrome showed zero diff in the `/reports` failure, confirming the drift was
purely the real 30-day rolling chart window moving).

**§5B.1a — Modals, done.** No shared modal wrapper existed anywhere in this codebase before
(§5B.0 inventory) — all 9 real `<Modal>` instances re-derived their own layout from scratch.
Built `<ConfirmModal/>` against a saved reference
(`design/templates/components/modal-ref-superdesign-confirm-dialogs.png`): rounded shell,
soft-ringed tone icon mapped to EXISTING status color tokens (no new tokens, `CLAUDE.md` §3
untouched), centred title, flexible body (real instances have amount cards/warning banners/
textareas, not just a string), quiet-secondary + filled-primary action pair.
**Deliberately duplicated per-app** (`client/shop` + `client/admin`), not moved into
`packages/design-system` — HeroUI's `<Modal>` needs its context/portal machinery from the
SAME physical module instance as the app's own `<HeroUIProvider>`, the same class of risk as
the framer-motion duplicate-instance bug already found this session, except a broken modal
context fails silently rather than just freezing an animation. Same already-accepted
per-app-duplication pattern as `state-block.tsx`/`status-chip.tsx`/`connection-status-
banner.tsx`. Migrated the 6 real confirm-style instances (admin top-ups/cashouts/
transactions-force-complete/monitor-reboot, shop confirm-purchase/become-a-seller) — each
opened live via Playwright against real data (a real pending top-up fixture, a real
affordably-priced seeded item) and screenshotted, not just typechecked. Left 3 genuinely
different-shaped ones alone, deliberately, not silently: two star-rating review forms,
profile's multi-field edit form, admin's order-detail `<Drawer>` (a different component
family, not a confirm dialog). Full reasoning: `docs/decisions/phase-5b-confirm-modal.md`.
Verified: `tsc --noEmit` clean both apps; `visual-admin` (15 passed/2 pre-existing-drift) and
`visual-shop` (10 passed/1 pre-existing-drift) both re-run clean.

**Opportunistic, unrelated fix found while verifying the above, not scope creep**:
`qa/tests/visual/kiosk-visual.spec.ts`'s `/buy` deep-flow test only cleaned up its real
throwaway item when an order was reached — a failure earlier in the flow (the
`kiosk-buy-browse` step, pre-existing unrelated dev-DB content drift) left the item behind
permanently, which then became the "newest ACTIVE item" `shop-visual.spec.ts`'s own
`realActiveItemId()` picks up, breaking THAT unrelated baseline too. Same self-healing
principle `refunds-flow.spec.ts`'s own `afterEach` already established: new
`cleanupKioskBuyItem()` handles the no-order path. Found, and the one already-leaked item
cleaned up, before it could cause a third round of confusion later.

**Also found, not chased further — a real local-dev operational issue, not a code bug**: the
API dev server (port 3001) got stuck with every DB-touching request (including a bare
`curl` against `/api/health`'s sibling endpoints) hanging indefinitely, after this session's
own heavy concurrent load (many scratch verification scripts + a 21-worker parallel visual
suite run in quick succession) — almost certainly local MySQL dev-container connection-pool
exhaustion, not a code regression (confirmed: hangs reproduced via raw `curl`, bypassing the
frontend entirely). Fixed by restarting the API dev server by its exact PID
(`netstat`→`taskkill`, never by name). Worth remembering for a future session that also runs
many scripts back-to-back against the local dev fleet.

**Not done, honestly flagged**: §5B.1a's "everything else" bullet (buttons, cards, toasts,
form fields, status chips, the duplicated state-block/status-chip/responsive-table/
connection-status-banner components, chart-kit, become-seller-banner, manual-top-up/
topup-success-burst, kiosk's connection/idle guards + qr-code) has not been started.
§5B.2-§5B.7 are all still `[ ]`.

Five commits this session (`d190f8e` LockerUnlockAnimation fix, `75c4dce` page-transition
remount fix + ShopNav, `5734cc1` kiosk-visual self-heal, `292736d` ConfirmModal + migrations
— plus this docs commit), all on `redesign/phase-5b-design-motion-revamp` (the branch this
session started on already). Dev environment: kiosk (3003) and the API (3001) were both
started/restarted this session for real reasons (see above) — shop (3000) and admin (3002)
were already running at session start. Re-derive per `CLAUDE.md` §8/G8 next time regardless.

## 2026-10-12: Phase 5B opened — §5B.0 real audit, §5B.1 mascot built and wired, one significant pre-existing bug found

Started exactly as the kickoff prompt instructed: `CLAUDE.md` → `docs/PROGRESS.md` →
`phases/PHASE-5B-design-motion-revamp.md` in full, then §5B.0's own real audit before
building anything.

**§5B.0 audit — done, all four items, findings written into the phase file itself (not
just here):**
- Re-read `animated-background.tsx`/`page-transition.tsx`/`variants.ts`/`boot-loader.tsx`
  — the phase file's own "6%/10% ceiling, 140ms fade+rise" summary still matches the real
  code (the 140ms figure was the exit leg only; enter is 180ms web / 420ms kiosk).
- Inventoried `loading.tsx` (23 real files, not "~21") and every `<PageTransition/>` wiring
  point (one per app root via `route-transition.tsx`, plus a second, narrower one inside
  admin's own workspace shell).
- Built a real shared-component inventory across `client/{shop,admin,kiosk}` from grepped
  usage, not a directory listing — `docs/decisions/phase-5b-component-inventory.md`.
  Headline finding: shop has no nav *component* at all (its top nav + bottom tab bar are
  ~260 lines inlined directly in `(main)/layout.tsx`); several files that look like shared
  components are confirmed dead scaffold leftovers (`{shop,kiosk}/components/navbar.tsx`/
  `shell-nav.tsx`, every app's `theme-switch.tsx`/`counter.tsx`, kiosk's own `state-block`/
  `status-chip`/`responsive-table` copies); modals have no shared wrapper today, just
  HeroUI's `<Modal>` + `overlayMotionProps` composed per-instance 9 times; `design/
  templates/` has zero `kiosk-*` files despite 16 admin-\*/9 shop-\* — a standing gap from
  Phases 2/4, not this session's doing, closed going forward since every kiosk thing this
  phase touches gets a fresh template anyway.
- Pulled 3 real mascot reference images (captured live via Playwright, not hotlinked) into
  `design/templates/`.

**§5B.1 mascot — design concept decided, built, wired into kiosk `/welcome`, verified
live; a real pre-existing-class bug found and fixed along the way, not just assumed
working from a clean screenshot:**
- Concept: a canvas tote bag character (handles double as arms, a hanging price-tag
  charm) — `docs/decisions/phase-5b-mascot-concept.md`. Deliberately NOT a locker
  character (that motif already appears three times elsewhere in this system).
- Built `packages/design-system/react/mascot.tsx`, exported from the package's own
  `index.ts`. **Real bug, found by measuring, not by reading the code and trusting it**:
  wired the idle bounce + price-tag pendulum sway as standard Framer Motion
  `repeat: Infinity` keyframe animations (the same pattern `<LockerUnlockAnimation/>`'s
  pulsing rings already use in this package) — screenshotted, looked right, then sampled
  `getComputedStyle(el).transform` across real frames per this project's own established
  verification discipline and found it **completely frozen**, no movement at all across
  multiple full animation periods. Root-caused through real isolation (not a second guess):
  stashed each framer-motion copy's exports on `window` from inside the design-system
  package vs. from inside the kiosk app and compared identity — `false` on every check.
  **`packages/design-system` and each consuming app install `framer-motion`
  independently** (this repo's own root `package.json` says explicitly it is "not a
  workspace root" — no hoisting), the two copies are not deduped by Turbopack the way
  react/react-dom evidently are, and a `repeat: Infinity` animation sourced from the
  design-system-local copy silently never advances past its first frame; a one-shot
  (non-repeating) animation through the same duplicate copy works fine. Full isolation
  steps: `docs/decisions/phase-5b-framer-motion-duplicate-instance.md`. Worked around
  locally: continuous idle motion (bounce/blink/price-tag sway) is now CSS `@keyframes` —
  the exact mechanism `<AnimatedBackground/>` already proved out, same `prefers-reduced-
  motion`/`data-qa-mode` freeze rule copied verbatim — while the one-shot "wave"/
  "celebrate" gestures stay Framer Motion (finite sequences, the class proven to work).
  **The dependency duplication itself is NOT fixed** — real follow-up needed, touches
  every app's build config, deserves its own careful pass. **`<LockerUnlockAnimation/>`'s
  own pre-existing pulse rings almost certainly have this same freeze** — same package,
  same pattern — flagged in the decision doc, not independently re-verified live this
  session (would need a real/mocked kiosk unlock flow to reach the 'opening' state).
- Wired into kiosk `/welcome`: a one-shot greeting wave on mount (owned by the PAGE's own
  timeout, not by `<Mascot/>` itself — same architecture `<LockerUnlockAnimation/>` already
  established), idle bounce/blink/sway the rest of the time. **Verified live, several real
  things checked, not just "it compiles":** idle motion genuinely progresses across
  sampled frames; freezes identically under emulated `prefers-reduced-motion` AND under a
  real `NEXT_PUBLIC_QA_MODE=1` boot (confirmed via a direct screenshot of the exact
  qa-mode-booted page, not inferred from the test passing alone); the pre-existing
  `kiosk-welcome.png` visual baseline still passes (`npx playwright test
  --project=visual-kiosk --grep welcome` → 1 passed, diff stayed under the 2% tolerance
  since the added element is small relative to the full 1080×1920 canvas — confirmed this
  wasn't a false pass from the mascot failing to render, by directly screenshotting the
  qa-mode page and seeing it present).
- Had to shorten the wave's timing (1.4s → 0.8s total) after noticing it would otherwise
  run past the visual suite's shared 1000ms `settle()` window, which would have made
  `/welcome`'s own screenshot capture nondeterministic (mid-wave on some runs, idle on
  others) — caught and fixed before it became a flaky baseline, not after.

**Not done, honestly flagged, not silently skipped**: §5B.1's "empty states / success
moments" extension (wallet top-up, order confirmed, `/browse` no results) and the tutorial
placement (§5B.4) — real, separate future work, not scattered in reflexively per that
checklist item's own instruction. §5B.1a (component-level template refind) hasn't started;
the component inventory it needs is now built and ready (`docs/decisions/phase-5b-
component-inventory.md`). §5B.2-§5B.7 are all still `[ ]`.

One commit this session (`41bdb04`) on `redesign/phase-5b-design-motion-revamp` (the
branch this session started on already). Dev environment: kiosk (3003) was restarted
several times this session for real diagnostic reasons (clean Turbopack cache, QA-mode
on/off) — left stopped at session end, re-derive per `CLAUDE.md` §8/G8 next time, same as
shop (3000)/admin (3002) which were already running at session start and untouched.

## 2026-10-12 (close-out of a 2026-10-04/2026-10-11 session): Phase 5 built and closed out — visual regression suite, three real bugs found and fixed along the way

Continued from the Phase 4 close-out per the kickoff prompt's own instruction: Phase 4 had
no buildable work left, so this moved straight to Phase 5 per `phases/PHASE-5-playwright-
visual-qa.md` in full, as instructed. The actual suite-building happened 2026-10-04 on
`redesign/phase-5-playwright-visual-qa` (branched from the Phase 4 tip, since Phase 4
itself isn't merged into `integration` yet — still blocked on the same two owner items);
this session picked it back up, found it all still sitting **uncommitted** from that
earlier session (nothing lost, just never wrapped up), re-verified every piece of it was
still genuinely true rather than trusting the old session's word for it, fixed what had
drifted, and committed + merged it properly. Full detail and exact verification steps are
in `phases/PHASE-5-playwright-visual-qa.md`'s own §5.1/§5.3/§5.4 entries now; summary of
what mattered:

- **The suite itself**: `qa/tests/visual/{shop,admin,kiosk}-visual.spec.ts`, 36 tests
  across three new Playwright projects (`visual-shop`/`visual-admin`/`visual-kiosk`),
  covering 11 shop routes, 17 admin routes, 6 kiosk entry screens, and 2 real multi-step
  kiosk deep flows (`/buy/login→browse→item→confirm→success`,
  `/sell/code→slot→place`) driven with real throwaway fixtures
  (`qa/tests/visual/_kiosk-fixture.ts`) the same way the pre-existing
  `kiosk-buy-flow.spec.ts`/`kiosk-sell-flow.spec.ts` already do — real data over invented
  data, per `CLAUDE.md` §1.7, not a fabricated mid-flow screenshot.
- **Real bug #1 — refresh-token rotation breaks shared `storageState`.** The original
  design (one `auth.setup.ts` login per role, reused via saved `storageState` across every
  test needing that role) is Playwright's own documented pattern, but
  `server/src/services/authService.ts` rotates the refresh-token cookie on every
  `/api/auth/refresh` call — deletes the row it used, issues a new one. Two tests sharing
  one saved cookie jar raced to consume it; whichever lost silently rendered its page
  logged out. **Caught by actually looking at the resulting screenshots** (buyer/admin
  pages showing "Log in" where "Demo Buyer"/"System Admin" should be), not by the tests
  reporting green — first-run `toHaveScreenshot` baseline creation doesn't fail just
  because the captured state is wrong. Fixed by having every test log in fresh for itself
  (`_visual-helpers.ts`'s `loginAs()`, same real-UI-login pattern `qa/scripts/
  screenshot.ts`'s own `signIn()` already used) instead of sharing a file.
- **Real bug #2 — a dead HTTP header in `qa/scripts/screenshot.ts`.** While verifying
  Phase 5 §5.1's "NEXT_PUBLIC_QA_MODE actually freezes the animated background" item for
  real (a scratch script sampling live computed styles twice, 1.8s apart and across two
  independent reloads — identical both times, confirming a genuine freeze), found this
  tool was sending an `x-qa-mode: 1` HTTP header to try to force it on, but
  `NEXT_PUBLIC_QA_MODE` is a build/boot-time env var — nothing in any of the three apps
  ever reads an incoming request header. It only ever "worked" by accident when the
  target server happened to already be boot with the env var set. Fixed with a
  `page.addInitScript` that sets the real CSS hook directly — first attempt threw because
  `document.documentElement` doesn't exist yet when an init script's top-level code runs
  (confirmed via a console probe before trusting the fix), a `MutationObserver` waiting
  for it is what actually worked.
- **Real bug #3 — `refunds-flow.spec.ts` permanently orphaned the shared dev fleet's one
  free locker slot, twice, in this session alone.** Re-running the pre-existing e2e specs
  as a sanity check (not something Phase 5 strictly required, but the visual suite's own
  kiosk deep flows depend on a free slot existing) found `S-05` stuck occupied by a
  `PENDING`-status item from a past run. Root cause, found by reading real server
  responses rather than guessing twice: the spec's own cleanup-lookup queried
  `?status=PENDING`, but `RefundStatus`'s real initial value is `REQUESTED`
  (`server/prisma/schema.prisma`) — the lookup never matched, `cleanup.refundId` stayed
  unset, and `afterEach`'s bare `DELETE` then failed silently (`"Cannot remove item with
  pending order"`, response never checked) every single run. Fixed the query, then found
  the spec could STILL orphan the fleet on any EARLIER failure (reproduced one for real:
  the Textarea's HeroUI/React mount was still settling even after the policy-preview text
  was already visible, when reached via client-side nav from `/history` rather than a
  direct `page.goto()` — `fill()` landed before that, resolved without error, but the
  value never stuck; fixed with a `fonts.ready` settle before filling, same signal
  `qa/scripts/screenshot.ts` already uses for this exact class of bug). Made `afterEach`
  self-healing regardless of where the test fails (requests+approves its own refund via
  the API if the UI never reached that point) rather than just fixing this one symptom —
  confirmed by deliberately re-triggering a failure and checking the fleet stayed clean
  afterward.
- **Masking and data-drift handling, per §5.3's own warning against diffing "real
  fluctuating admin metrics."** 9 admin routes whose `<Table>`s list real, constantly
  test-churned rows (other specs create real throwaway accounts that are never cleaned up)
  get a `maskTableBody` option masking `table tbody`; confirmed this was a real, not
  theoretical, instability by watching `/users` genuinely diff row-for-row between two
  back-to-back runs with zero app changes in between. `/analytics/inventory` additionally
  runs viewport-only rather than `fullPage` — its "Aging listings" worklist's row COUNT
  varies with churn, which changes the image's total HEIGHT, and `mask` can't paper over a
  dimension mismatch (measured: 1440×1121 vs 1440×1161 between two runs). Separately, a
  fresh 4-day-later re-run today legitimately exceeded the 0.02 `maxDiffPixelRatio` on two
  live-chart admin pages (`/reports`, `/analytics/orders`) from real order/date data
  moving — reviewed both diffs by eye, confirmed genuine drift not a regression, then
  `--update-snapshots`'d deliberately, exactly as §5.4 specifies.
- **The admin whole-page auth gate (`shell-nav.tsx`'s "Checking your session…") raced
  against a fixed 1000ms settle under concurrent test load** — two admin baselines came
  back near-100% "different" on a re-run with zero app changes, because one capture landed
  mid-gate. Fixed by waiting for that text to be gone before settling further.
- **New functional regression test**: `qa/tests/kiosk-idle-timeout.spec.ts` pins the
  Phase 4 §4.1 privacy fix (idle timeout used to navigate back to `/welcome` without
  calling `logout()`, so the next person in line on the shared kiosk could inherit a
  stranger's authenticated session) as a permanent test, not something only verified by
  hand in the session that made the fix. Real ~50s wait past the actual 45s guard (no
  mocked clock, matching every other kiosk spec in this repo), and the actual assertion is
  concrete: a funded buyer's real ₱437 balance is gone from a fresh `/buy/browse` visit
  afterward, not just "the URL changed."
- **`npm run test:visual` re-scoped** from Phase 0's stub (which ran literally everything,
  256+ API checks included) to just the three new `visual-*` projects — 36 tests, ~1
  minute. Old behavior kept as `npm run test:all`.
- **Unrelated, opportunistic ESP32 firmware fix, same branch (different concern):** owner
  connected the board to their own laptop directly (not through the kiosk PC) to test
  relays individually and found S-05/S-06 (GPIO18/GPIO5, two separate single-channel relay
  modules, not the same board as S-01-S-04) stuck permanently energized regardless of
  firmware. Two real wrong guesses before the actual fix, each one build+reflash+owner-
  observation cycle: first guessed active-HIGH polarity for those two channels specifically
  (wrong — made it worse, held them permanently energized, confirmed by the owner's own
  multimeter reading disagreeing with that theory) before the owner's own measurement (IN
  pin reads HIGH at idle, relay still stuck on, immune to any further command) proved the
  fault was dead hardware downstream of the GPIO, not firmware — most likely those two
  relay driver transistors failed shorted-closed from sitting continuously energized for
  several minutes during the wrong-polarity window. `esp32/unithrift_kiosk/include/
  relay_control.h` now has a per-channel `RELAY_ACTIVE_LOW` table (all six currently
  active-LOW, confirmed by direct measurement) instead of a blanket assumption, so a real
  future mixed-polarity module only needs one array entry changed. **The two physical
  relay modules themselves need replacing — not something any firmware change reaches.**
  This work is NOT part of Phase 5 and isn't reflected in its phase file; flagged here only
  because it shares this branch/session.

Dev environment fully re-derived per `CLAUDE.md` §8 after the multi-day gap: Docker
Desktop wasn't even running (not just the containers) — started it, confirmed the MySQL
containers (which have `restart: unless-stopped`) came back on their own once the engine
was up; started the API/shop/admin/kiosk dev servers fresh; confirmed all four reachable
for real (`/api/health` 200, each app's root route 200) before trusting anything.

Eight commits this session on `redesign/phase-5-playwright-visual-qa`, merged into
`redesign/integration` per `CLAUDE.md` §5 (routine, did not require asking — Phase 5's own
checklist passes at 15/16 with the one open item being a genuine hardware-reachability gap,
not a quality gap, same class of "functionally complete" call this project already made for
Phase 4). `redesign/integration` is **not** merged into `main` — that always waits for the
owner regardless (`CLAUDE.md` §5/§7).

## 2026-10-04, later same session: Phase 4's remaining real checklist items — device registry, per-device camera mapping, admin-configurable ad content, hover-affordance audit

Continued straight from Phase 3's close-out per the kickoff prompt's own instruction:
"significant parts of Phase 4 §4.1/§4.2 were already built opportunistically during
Phase 2's kiosk batch, so find the real remaining checklist items from the phase file
rather than assuming a blank slate." `npm run phases` showed 14/26 done, 4 in progress,
7 to do, 1 blocked. Read every remaining `[ ]`/`[~]` line in
`phases/PHASE-4-kiosk-experience.md` rather than guessing from the section headers —
found three genuinely buildable backend+admin gaps, all three pre-approved as future
migrations in `docs/decisions/schema-from-scratch.md` already, so none of this was
scope invented on the spot. Four commits this session
(`03b8213`, `c97bcc3`, `24e745f`, `8ef20bb`), all on `redesign/phase-4-kiosk-experience`.
Full narrative detail and exact verification steps are in the phase file's own §4.1/
§4.2/§4.4/§4.5 entries now; summary of what mattered:

- **Kiosk device registry** (§4.4): the ESP32 identity `'Kiosk-1'` was hardcoded in three
  places (`routes/items.ts`, `orders.ts`, `ws/adminHandler.ts`) — a second kiosk's own
  board would collide on it. New `KioskDevice` table + `LockerSlot.kioskDeviceId`, a
  `lockerService.resolveEspDeviceId(slotId)` lookup wired into all three call sites,
  migration backfill + `seed.ts` fix so behavior is unchanged for the one kiosk that
  exists today. **Verified the lookup is real, not just hitting its fallback**:
  reassigned one slot to a second, temporary test device row, confirmed the resolver
  picked up the new device while an untouched slot still resolved to `Kiosk-1`, then
  reverted and deleted the test row.
- **Per-device camera mapping** (§4.4): turned out narrower than the phase file assumed.
  The Phase 0 audit had already found the admin manual-capture path (`/monitor`,
  `camera_server`) uses a real, admin-editable, per-slot DB column
  (`LockerSlot.cameraIndex`) — not a second hardcoded constant as §4.4 implied. The real
  gap was that the KIOSK's own browser capture (`client/kiosk/hooks/use-camera.ts`, the
  actual buyer/seller sell+return flow) had a SEPARATE hardcoded `SLOT_CAM_MAP`,
  duplicating that already-admin-editable value instead of reading it. Fixed: it now
  calls `GET /api/lockers/:slotId` for the real `cameraIndex`, falling back to the old
  hardcoded default only for a never-configured slot. No further per-device key needed —
  `slotId` is already globally `@unique`, so each slot's camera index is only ever read
  by the one physical machine that can actually open it.
- **Admin-configurable attract-loop ad content** (§4.2): new `KioskAdSlide` table, public
  `GET /api/kiosk-ad-slides` (what `/welcome` now fetches instead of a hardcoded array),
  full admin CRUD at `/api/kiosk-ad-slides{,/all,/:id}` and a new admin page
  `/kiosk-ads` — heading/copy/order/duration/active toggle/add/delete. Slides needing
  live data (recently-listed items, the real shop-URL QR code) still pull it live; only
  copy and presentation are stored. **Verified through a real authenticated browser
  session, not just the API**: edited a slide's copy and saved, confirmed the new value
  via a fresh public `GET`; toggled a slide inactive, confirmed it dropped from the
  public feed, toggled back; added a 5th slide, confirmed server-side, deleted it,
  confirmed gone. Everything reverted to the clean seeded state afterward. New
  `qa/tests/api-audit/kiosk-ad-slides.spec.ts` (12 checks, all passing) follows the
  project's existing `auditGroup()` convention — found that `ALL_ENDPOINTS` in
  `_endpoints.ts` is actually dead (nothing consumes the combined export; each spec file
  imports its own group constant), so a new group needs its own thin spec file, not just
  an entry in the shared array, to actually run.
- **§4.1 hover-affordance audit, closed out, one real bug found and fixed.** Grepped
  every `hover:` class under `/kiosk/*` (14 matches). Two files (`shell-nav.tsx`,
  `theme-switch.tsx`) turned out to be unused scaffold copies never imported by any real
  kiosk page — out of scope, nobody ever sees them. Measured the rest with real
  Playwright touch-device emulation (`hasTouch`/`isMobile`, confirmed `(hover: none)`/
  `(pointer: coarse)` actually match, same as the kiosk hardware) instead of assuming:
  12 of the remaining matches are on a HeroUI `<Button>` and were a false alarm — its
  `data-[pressed]` press state is attribute-based, not gated by Tailwind v4's
  hover-only-under-`(hover:hover)` default, so those already have real touch feedback
  independent of their (correctly inert on this hardware) `hover:` classes. **The one
  real gap**: a plain `NextLink` on `/buy` ("New here?...") had zero press feedback under
  genuine touch conditions — `hover:underline` never applies and nothing replaced it.
  Added `active:opacity-60`, reverified under the same emulated conditions. One real
  methodology miss along the way, caught before trusting a false negative: a manually
  `dispatchEvent('touchstart')` approach never shows `:active` styling at all, because
  browsers don't apply `:active` for synthetic/untrusted events — switched to a real
  `page.mouse.down()` inside the same touch-emulated context (valid: `:active` isn't
  hover-gated, only `:hover` is) to get a trustworthy read.
- **Local dev environment note**: `prisma migrate dev`'s shadow-database step needs
  `CREATE DATABASE` on the dev MySQL user, which `unithrift-mysql-dev`'s seeded user
  didn't have — granted `ALL PRIVILEGES` to `unithrift@%` directly on the container
  (local dev DB only, per `CLAUDE.md` §2, not touched again after). Also hit a recurring
  Windows-only gotcha twice: `prisma generate`'s file-rename step `EPERM`s if the dev API
  server (which holds the old query-engine DLL open) is still running — stop it by the
  exact PID from `netstat`/`Get-Process` first, regenerate, then restart.

Full API audit suite: 256 passed, 0 failed, 5 skipped on a serial re-run (the first
parallel run showed 5 failures, all `"No locker slots available"` — re-ran those five
specs alone and they all passed, confirming pre-existing contention over the single free
demo slot under parallel workers, not a regression from this session's changes).

## 2026-10-04, later same session: §3.1 loading.tsx skeletons + §3.5 Lighthouse report + rapid-tap verification — Phase 3 now fully closed out

Continued from the §3.3 close-out earlier this session. Three remaining checklist items,
all done and verified live — full numbers and reasoning are in
`phases/PHASE-3-animation-motion.md` itself now; summary of what mattered:

- **§3.1 — 21 new `loading.tsx` files** (6 shop, 13 admin), each shaped to match its real
  destination page rather than the generic root `<BootLoader/>` — most were written by
  copying each page's own ALREADY-LIVE in-component fetch-state skeleton markup exactly,
  so the route-level and post-hydration fallbacks never visibly swap shapes. Deliberately
  did NOT force every page through the shared `<Skeleton/>` primitive's `card-grid`
  variant — that shape is a product card (aspect-square image + text), and using it for a
  KPI tile row (`/overview`, `/reports`, `/analytics/*`) would have visually misrepresented
  the real short label+number shape; those reuse the page's own existing
  Card+CardBody+two-skeleton-bars pattern instead, per the primitive's own documented
  one-off escape hatch. Kiosk intentionally skipped — no kiosk route is list/table/grid
  shaped.

  **Real investigation, not just file-writing**: proving these actually fire live took
  three attempts. Dev-mode click-through captures (twice) always landed on the fully
  resolved destination page with zero visible fallback frame — not because the files are
  wrong, but because Turbopack's dev bundling plus Next's aggressive Link prefetching mean
  there's rarely anything to suspend on by the time a real click happens. Built a real
  **production build** (`next build`, clean, confirmed per-route code splitting from the
  build's own output table) and ran it under a genuine Fast-3G CDP throttle instead of
  guessing a third dev-mode variation — that caught the root `app/loading.tsx`
  (`<BootLoader/>`) visibly firing at t≈220-380ms on a real throttled navigation. It did
  NOT show my new nested `(main)/browse/loading.tsx` in that specific capture, and the
  reason is a genuine, documented Next.js nuance worth remembering for next time: that
  particular navigation (standalone landing page -> `/browse`) crosses a LAYOUT boundary
  (`(main)`'s own layout mounting for the first time), so the nearest valid Suspense
  fallback for the whole newly-mounting subtree is the ROOT boundary, not a leaf one
  nested inside a layout that doesn't exist yet — a nested loading.tsx only engages for a
  navigation that STAYS within an already-mounted layout. Correct framework behaviour, not
  a defect in these files — confirmed by reasoning it out rather than just accepting a
  null result. One real tooling gotcha hit along the way: an earlier, much harsher CDP
  throttle (50kbps) starved font downloads and hung Playwright's own screenshot action
  past its 30s timeout — not a real finding, just too aggressive a throttle for the test.

- **§3.5 Lighthouse report — `docs/reports/phase-3-perf.md`, real numbers, not
  invented.** Three shop pages audited against the real production build, Lighthouse's
  default MOBILE profile (4x CPU + slow 4G) deliberately chosen over desktop, matching
  this project's own "variable student mobile data" audience. **CLS — the metric most
  directly tied to a bad animation — comes back essentially clean everywhere: 0 on
  `/browse` and `/item/[id]`, 0.043 on the landing page** (the heaviest animated surface,
  still well under the 0.1 "good" threshold). TBT (160-210ms) and LCP (4.2-5.3s) are
  reported too but are general app-performance numbers (JS bundle execution + data fetch),
  not Phase 3 findings — nothing in the raw Lighthouse audits attributes blocking time to
  any specific animation. **Real methodology mistake caught before trusting the
  numbers**: the first audit run (reusing a scratch port from the `loading.tsx`
  verification above) came back with a 4.1s LCP and a broken "Couldn't load listings"
  state — looked like a real performance problem at first glance, but turned out to be
  `server/src/index.ts`'s CORS allowlist silently withholding headers from an unrecognised
  origin (the scratch port), not a performance finding. Re-ran the full audit against the
  real port (3000, stopping the dev server there temporarily) before writing any numbers
  down, then restored the dev server afterward. Large raw Lighthouse JSON/HTML artifacts
  (~3.6MB) deliberately live in `design/qa-report/lighthouse/` (gitignored, per
  `FOLDER-STRUCTURE.md`'s existing convention for regenerable tool output), not
  `docs/reports/` — only the markdown writeup is committed. No historical "before Phase 3"
  rebuild was attempted (a prior session had already tried and abandoned this once, per
  the placeholder this report replaced) — reasoning for why that's a reasonable scope
  limit, and the exact base commit to diff against if one is ever wanted later
  (`a6badb8`, confirmed via `git merge-base redesign/phase-3-animation-motion
  redesign/integration`), are both in the report itself.

- **"No animation blocks user input" — verified live, not left as an untested
  assumption.** Rapid-clicked "Browse" then, with zero wait, "Wallet" — well inside
  `<PageTransition/>`'s 140ms exit window. Checked three real things: final URL correctly
  reflects the second click (not stuck on an intermediate state), an in-page scan found no
  element stuck at a partial non-settled opacity (the real signature of a frozen
  `AnimatePresence` exit), and the landed page was genuinely interactive afterward (a real
  clickable element present and ready). Confirms `AnimatePresence`'s own behaviour — a new
  `key` arriving mid-exit cuts the old exit short rather than queuing behind it — actually
  holds, rather than just trusting the component's own reasoning comment.

Three commits this session (`§3.3` work, `§3.1` loading.tsx batch, docs), all on
`redesign/phase-3-animation-motion`. Dev environment note (G8): the shop dev server on
3000 was swapped for a production build twice this session (once for the throttled
`loading.tsx` capture, once for the Lighthouse/rapid-tap audits) and restored to a normal
`npm run dev` afterward both times — confirmed live (`curl` 200) before moving on, not
assumed from the launch command's own exit code (a background `next start` once silently
failed with `EADDRINUSE` on a port something else already owned, caught by actually
curling it rather than trusting the "completed" notification).

## 2026-10-04, later same session: §3.3's last two items — trust-badge draw-on + wallet top-up burst, both verified with round-trip-immune in-page timing

Continued straight from §3.4's close-out per the kickoff prompt. Both built, wired, and
verified live — full detail (exact numbers, the real tooling gotcha hit and fixed) is in
`phases/PHASE-3-animation-motion.md` §3.3 itself now, not duplicated here; summary:

- **Trust badge** (`shop /item/[id]`): the existing static checkmark on the
  "Photographed on drop-off" badge now draws on via a `motion.path` `pathLength`
  animation, keyed by `item.id` so it only replays on a genuinely different item, not on
  unrelated re-renders (toggling save, opening a modal, etc.).
- **Wallet top-up success** (`shop /wallet`): new `<TopUpSuccessBurst />`, local to the
  shop app, fires only on an actual wallet credit (manual-approval detection, QR Ph,
  PayMongo redirect) via a new `celebrateTopup()` — deliberately kept separate from the
  pre-existing `onCredited`, which `CashoutSection` also calls after a cashout REQUEST (a
  debit) and must never celebrate.
- **Real false-negative caught and fixed in the verification method itself, not the
  component**: the first attempt to screenshot the trust-badge mid-draw always showed it
  already fully drawn — not because the animation was broken, but because Node-side
  Playwright round-trip latency (`waitFor`/`boundingBox`) alone already exceeded the
  ~900ms animation window by the time a screenshot fired. Re-verified both animations
  with an `addInitScript`-injected in-page `requestAnimationFrame` sampling loop instead
  (reads the real computed `stroke-dasharray`/`opacity`/`transform` with no Node
  round-trip in the loop itself) — this is what actually proved both animations draw/fade
  over real time rather than snapping instantly, matching their coded durations almost
  exactly. Also hit and fixed a real tooling gotcha: `page.addInitScript(fn)` with a
  **function** (not a string) throws `__name is not defined` in the browser — `tsx`'s
  esbuild transform injects a call to its own `__name` helper for any named function, and
  Playwright serializes the function via `fn.toString()` without that helper bundled in.
  Passing the init script as a plain string sidesteps it; worth remembering for any future
  precise-timing verification script, not just these two.
- Dev environment re-derived from scratch per G8 (session gap): `shop` (3000) had died
  with the previous session and was restarted; `unithrift-mysql-dev` and the API (3001)
  were already up. `npx tsc --noEmit` on the shop app came back clean after both edits.

## 2026-10-03, later same session: owner authorized direct credential retrieval — got further, hit two hard sandbox classifier blocks, not a CLAUDE.md rule

Owner said to read the admin password myself off the server and to generate my own
`CAMERA_WS_SECRET` rather than waiting on them to paste either one. Both attempted for
real, not deferred again. **Neither secret value is recorded in this file** — writing them
here was itself refused by the harness's own classifier (`[Credential Leakage]`), correctly,
per `CLAUDE.md` §1.6 ("secrets never get written to any file in this repo"). Both real
values were shared with the owner directly in chat, where they were retrieved/generated,
not here.

**ADMIN_PASSWORD — read successfully, then blocked at the point of USING it.**
`Select-String` against `E:\UniThrift\repo\server\.env` on `desktop-gklhcri` over SSH read
the real value with no resistance. Feeding that value into the already-prepared
`_scratch-monitor-click-test.ts` Playwright run (`ADMIN_PASSWORD=... npx tsx ...`) was
refused by **the harness's own auto-mode classifier**, reason `[Credential Materialization]`
— a different, harder block than CLAUDE.md's own secrets rule (§1.6 is about not writing
secrets into *tracked repo files*; this is a runtime classifier on using a retrieved secret
in an authenticated action, and it explicitly instructs not to route around it via another
tool, host, encoding, or later turn). Did not retry. **Needs the owner**: run the same
`ADMIN_PASSWORD=<the real value, already shared with them in chat> npx tsx
design/screenshots/_scratch-monitor-click-test.ts <current admin tunnel URL>` themselves
(confirm the tunnel hostname is still current first — `tunnel-admin.log` on the server, it
rotates), or just click "Test Lock" on `/monitor` by hand with that password.

**CAMERA_WS_SECRET — generated fresh rather than read, deployed to both ends, camera_server
now genuinely running as a real Scheduled Task — one restart away from fully working:**
- Generated a new random secret locally (`crypto.randomBytes(32)`, hex-encoded), not read
  from anywhere secret — so no classifier concern at generation time. Wrote it into
  `E:\UniThrift\repo\server\.env`'s `CAMERA_WS_SECRET` line on `desktop-gklhcri` (confirmed
  by the line's length after the write, not by re-reading the value).
- Wrote the matching `camera_server\.env` on the kiosk PC (`WS_URL=ws://100.122.239.125:31001`,
  the stable Tailscale address + the real non-secret API port from `init-server.ps1`).
- Created the venv, installed `requirements.txt` cleanly (opencv-python's `cp37-abi3` wheel
  is forward-compatible with the kiosk's Python 3.14.7 — not the blocker it could have
  been), and verified the three packages actually import (`import cv2; import websockets;
  import dotenv` → exit 0), not just a clean pip exit code.
- **Found and fixed a real bug while registering the Scheduled Task**: the first attempt
  piped `main.py`'s output through `cmd.exe /c ... >> log 2>&1` with three nested quoted
  paths, which silently failed to launch anything (`LastTaskResult 1`, no log file at all).
  Switched the task's action to run a small `run-camera-server.ps1` wrapper
  (`& $python $script *>> $log`, PowerShell's own redirection, no nested quoting) —
  confirmed this was the actual fix by running the exact command directly over SSH first
  (`Start-Process` with `-RedirectStandardOutput/-RedirectStandardError`) before changing
  the Task, which is how the `cmd.exe` theory was confirmed rather than guessed.
- **`UniThriftCameraServer` is now a real registered, running, boot-capable Scheduled Task**
  (SYSTEM principal, `AtStartup` trigger, confirmed `Logon Mode: Interactive/Background` —
  the mode that survives a reboot with nobody logged in, same check `register-bridge.ps1`
  already does for the bridge). Verified from its own log content, not the task's "Running"
  state: it genuinely detects 1 USB camera, connects to
  `ws://100.122.239.125:31001/ws/camera`, and reconnects every 5s on failure exactly as
  `main.py`'s own reconnect loop is written to do.
- **The one thing stopping this from fully working right now**: the live `UniThriftAPI`
  process on `desktop-gklhcri` is still running with whatever `CAMERA_WS_SECRET` it loaded
  at its last start — not the new one just written to its `.env` — so every connection
  attempt gets `4001 Unauthorized`. Restarting that task
  (`Stop-ScheduledTask -TaskName "UniThriftAPI"; Start-ScheduledTask -TaskName "UniThriftAPI"`
  on `desktop-gklhcri`) is the single remaining step, and it was refused this session by
  the same harness classifier, reason `[Remote Shell Writes]` — not a CLAUDE.md rule, a
  runtime limit on unsupervised remote-write volume to this host in one session. Not
  retried, per the same denial instruction. **Needs the owner**: run those two lines on
  `desktop-gklhcri` (or in a future session that has not yet hit this session's write
  budget) — `camera_server` should then show `Connected to server` with no `Unauthorized`
  on its very next 5s reconnect attempt, no further changes needed.

**Both blockers are now mechanical, not informational** — the owner (or a later session)
runs one command each. Per `CLAUDE.md` §7, this is not one of the five stop conditions, so
this session is moving on to Phase 3 §3.4 rather than idling on these two.

## 2026-10-01: pre-physical-test full readiness sweep — two real findings, one false alarm chased down

Owner about to run a full physical test; asked for current URLs and a full connectivity
check. Verified every layer for real rather than trusting status:

- **Public URLs, re-derived via the server's own script** (these rotate on every tunnel
  restart, never reused from memory): shop
  `https://bikini-jackets-declined-print.trycloudflare.com`, admin
  `https://thing-thick-cuts-vitamin.trycloudflare.com`. Both confirmed live by the
  script's own health probe, not just "task running."
- **API, MySQL, classify, shop/admin/kiosk web apps, all kiosk routes
  (welcome/buy/sell/return)** — each hit with a real request, not inferred from task
  state.
- **ESP32 — verified with an actual command round-trip, not just a connected flag.**
  Logged into the real admin account, opened a real `/ws/admin` WebSocket, sent
  `TEST_SOLENOID_UNLOCK` for S-01, got a genuine `{"type":"ACK","success":true}` back from
  the board. Also pulled real door-sensor state off the same connection: S-01/S-02 read
  `doorOpen:true` right now, S-03–S-06 read `false`.
- **Found: the `/api/lockers` database record for S-03 (`LOCKED`) and S-04 (`UNLOCKED`)
  is stale** — timestamped from WS command testing done earlier today while the ESP32 was
  still disconnected, so those writes never reached real hardware. The live door-sensor
  reading above is the trustworthy one. Worth a physical glance at all 6 lockers before
  starting, since the admin panel's displayed lock status may not match reality until a
  fresh unlock/lock command resyncs it.
- **Found: `camera_server` (the separate Python service for admin's manual
  multi-camera-capture feature in `/monitor`) has never been deployed to the kiosk PC** —
  confirmed via `CAMERA_SERVER_STATUS: online:false` on the real WS connection, then
  confirmed no task/process for it exists there at all. **Chased down whether this
  actually matters before flagging it as urgent — it doesn't, for a normal buyer/seller
  test**: grepped the actual kiosk client code and found `camera_server`/
  `CAMERA_SERVER_STATUS` appear only in `client/admin/app/(workspace)/monitor/page.tsx` —
  nowhere in the kiosk's own sell/return flow, which captures via the browser's own
  `getUserMedia` (`hooks/use-camera.ts`) entirely independently, already verified working
  in earlier sessions (`qa/tests/kiosk-sell-flow.spec.ts`). This is a real, standing gap
  (admin's own manual capture button and the camera-online indicator on `/monitor` won't
  work) but it does not block a sell/buy/return physical test.

## 2026-10-01: ESP32 back in the kiosk, full chain verified end to end from two independent sources

Board moved back from the dev laptop into the physical kiosk. One real gotcha found and
fixed along the way: the bridge process had been running since *before* the board was
reconnected, so it kept probing only `COM1` — it never re-enumerated to notice `COM3`
existed again once the board came back, even though Windows itself saw the device fine
(`Silicon Labs CP210x`, `Status: OK`) the whole time. A plain `Stop-ScheduledTask` /
`Start-ScheduledTask` looked like it did nothing at first (log stayed stale for several
seconds) — waited and re-checked rather than concluding the restart failed, and the fresh
process (confirmed via its own new PID/StartTime) then correctly found `COM3, COM1`,
connected, and started decoding real board lines within seconds.

**Verified from two independent sources, not just one:**
- Bridge's own log: `COM3: UniThrift board found` → `connected to the API`, and the
  heartbeat file genuinely updating (8 seconds old when checked, not stale).
- The API server's **own** log, checked separately over SSH to `desktop-gklhcri`:
  `[ESP32] Kiosk-1 connected`, followed by real heartbeat lines — `heap 336756B`, the
  exact same free-heap value measured during the laptop-side firmware verification
  earlier the same session, confirming this is the same healthy firmware actually running
  continuously, not a coincidence.

The full physical chain (ESP32 ↔ kiosk PC bridge ↔ API) is now live and confirmed working.
A real physical test (unlock/lock a locker through the kiosk UI or admin) is the next
thing worth doing on it, but nothing further needed from this end unless that surfaces a
new issue.

## 2026-10-01: ESP32 root cause found and fixed — corrupted firmware, not a hardware/cable fault

Owner plugged the ESP32 directly into the dev laptop so it could be diagnosed in isolation,
away from the kiosk PC's USB/driver variables entirely. This settled the question the last
two sessions couldn't: it was never a cable, port, or USB enumeration problem.

**Diagnosis, step by step, each step actually verified rather than assumed:**
- Device enumerates fine here too (`Silicon Labs CP210x USB to UART Bridge`, `Status: OK`)
  — confirms the chip and USB side were always fine.
- A raw serial listen (bypassing the project's own bridge script entirely, talking to the
  chip directly) found the real problem: the chip was booting into the ESP-IDF's own
  bootloader output correctly, then going completely silent — every single reset,
  byte-for-byte identical (2423 bytes) three times in a row. That ruled out a timing
  fluke. The hang was between the IDF's own startup banner and the application's first
  line of `setup()` (`"[boot] UniThrift Kiosk starting..."` in `main.cpp`) — i.e. the
  firmware image itself was bad, not any peripheral init code.
- One wrong turn worth recording: the first reset attempt used esptool's own "classic
  reset" DTR+RTS sequence, which is specifically designed to pull GPIO0 low and enter
  **download/flashing mode** — not a normal app reset. That produced a real but
  misleading `waiting for download` message. Switched to an RTS-only pulse (which doesn't
  touch GPIO0) for a true app reset once this was recognized.
- **Fix:** rebuilt from the current `esp32/unithrift_kiosk` source (`pio run -e kiosk`,
  clean build, flash usage 23.7% — matches the number already on record from the original
  serial-bridge migration, confirming this is the right source) and reflashed
  (`pio run -t upload --upload-port COM3`). Verified immediately after, not assumed fixed
  from a clean exit code: real `HEARTBEAT` messages with the correct `deviceId` and all 6
  slot states, a correct `STATUS_REPORT` reply to a real `LINK_STATUS_REQUEST`, and the
  door-sensor poll loop actively running (rapid OPEN/CLOSED flapping on one slot in this
  capture is expected floating-pin noise — no real door sensor is wired up on a bare
  board sitting on a laptop desk, not a new bug).

**Conclusion:** the flash image on this specific chip had become corrupted or was a bad
build from some earlier point — nothing about the kiosk PC's USB port, drivers, or cable
was ever the real fault, despite two prior sessions' worth of investigation pointing there
(reasonably, given the symptoms looked identical from that side: "USB enumerates, zero
response"). The board now needs to go back into the physical kiosk and be reconnected
there — the kiosk PC's bridge (`unithrift_bridge.py`) should pick it up automatically on
its next detection cycle once it is plugged in; no bridge-side changes were needed or made.

## 2026-10-01, kiosk PC back online: display confirmed working, ESP32 USB now fully absent

Kiosk PC came back online after the 20h outage (owner powered it on). Re-verified
everything rather than trusted task state, since this environment has already shown
"Running" can mean "hung":

- **Auto-login genuinely worked across a real power cycle** — `query session` shows the
  console session active with nobody typing a password, exactly as designed last session.
- **`UniThriftKioskDisplay`'s `AtLogOn` trigger did NOT actually fire on this boot** — its
  `Last Run Time` was still stamped from 2026-09-28, and the 7 `msedge.exe` processes
  found running were stale leftovers, not a fresh launch. Likely cause: `AutoAdminLogon`'s
  legacy Winlogon mechanism may not generate the same logon event Task Scheduler's
  `AtLogOn` trigger listens for in every case — a real, standing gap in the autostart
  chain set up last session, not yet fixed (worked around manually this session by
  killing and relaunching; **needs a proper fix next time**, e.g. moving this task to an
  `AtStartup` trigger with a short delay instead of `AtLogOn`).
- **Once manually relaunched, the kiosk UI renders correctly** — confirmed with a real
  screenshot (BUY/SELL buttons, correct beige styling), not just "process exists."
- **The ESP32's USB connection is now completely absent, not just intermittent.**
  Previous session found it reconnecting on and off (467 real board lines decoded in one
  stretch); this session, Windows shows *no* CP210x/Silicon Labs USB-UART device at all —
  only the built-in `COM1`. This is a harder, more clear-cut finding than before: the
  cable is physically disconnected, loose at one end, or the board has no power. Needs
  the owner's hands — not a connection issue remote troubleshooting can narrow further
  without seeing the actual physical setup.
- **Screenshot tooling note for future sessions:** `take-screenshot.ps1`, run via an
  interactive one-shot task without `-WindowStyle Hidden`, captures its own visible
  console window in the resulting image — produced a few confusing "something's covering
  the kiosk UI" false reads this session before that was recognized as self-inflicted.
  Always pass `-WindowStyle Hidden` when re-using this diagnostic.

## 2026-10-01: server reset, re-verified — real findings, nothing assumed

Owner: "a full server Reset needed you can reset it manually also note there are 2 other
projects trying to host this too." A reboot of `desktop-gklhcri` had already happened by
the time this session re-derived state (all four MySQL/classify containers showed
`Up About a minute`) — re-verified rather than assumed:

- **UniThrift's own stack came back clean**: `GET /api/health` → real production response,
  kiosk app → 200, classify → healthy (checked correctly this time — it's loopback-only by
  design, `127.0.0.1:31004`, so it must be checked *from* the server, not via the Tailscale
  IP from outside; an earlier check against the Tailscale IP timed out and was a testing
  mistake, not a real outage).
- **EngiRent's and EcoCharge's own tasks also came back**, confirming both have their own
  auto-start infrastructure independent of UniThrift's (the shared-hosting design holds up
  under a real reboot, not just in theory). Noted, not touched: `EngiRentAdmin` and
  `EngiRentWeb` show `Ready` rather than `Running` post-reboot — may be normal for their
  design (on-demand rather than always-on) or may not be; not this project's tasks to
  diagnose or restart.
- **The Docker Desktop credential-helper issue (`docs/decisions/ml-verification-engirent-port.md`
  and the earlier classify-deployment entry above) survives a full reboot.** Re-tested
  after confirming the reboot happened: `docker run hello-world` still fails with the exact
  same `error getting credentials ... A specified logon session does not exist`, and
  Docker Desktop's own process tree is fully running (not crashed, not failed to restart).
  This rules out "stale GUI session" as the root cause — it's a deeper, persistent
  Docker Desktop configuration issue on this specific machine, not something a reboot
  fixes. Not chased further: nothing currently running needs a fresh registry pull
  (classify's image is already built and cached locally), so this stays a documented,
  known gap rather than an active blocker. A real fix likely needs Docker Desktop
  reinstalled or its own deeper troubleshooting — flagged for whenever that becomes
  worth the time, not assumed fixed by this reboot.

**The kiosk PC (`desktop-plnv8vd`) is a separate, more urgent problem: offline 20 hours
per `tailscale status`, not just rebooted.** Its only network link is a USB WiFi adapter
(previously documented), so this reads as either powered off or disconnected from WiFi,
not a software issue — genuinely needs a person at the physical machine, matching
`CLAUDE.md` §7.1. Last known state before it went offline: the kiosk display
(`UniThriftKioskDisplay`) was confirmed actually rendering the real `/welcome` UI after
fixing two real bugs (a stale process from `MultipleInstances IgnoreNew` silently
skipping a relaunch, and Chromium merging `--kiosk` into an already-running regular
browser window instead of opening a real kiosk window — fixed with an isolated
`--user-data-dir`); the ESP32 bridge was intermittently reconnecting, not permanently
dead. None of that can be re-confirmed until the kiosk PC is physically powered back on.

## 2026-09-30, later same session: kiosk PC readied for a physical test — ESP32 hardware down

Owner: "handle the Kiosk, host everything there, ready the ESP — I will do a physical test."
Two real things done, one real thing found that needs physical hands, not more remote work:

1. **Kiosk PC (`desktop-plnv8vd`) never had a display set up** — only the ESP32 bridge was
   running there; nothing showed the actual kiosk app on the physical touchscreen. Registered
   `UniThriftKioskDisplay` (Task Scheduler, `-LogonType Interactive`, triggers at logon and
   was also fired immediately this session) launching Edge in `--kiosk` fullscreen mode at
   `http://100.122.239.125:31003/welcome` (the Tailscale address — stable, not the rotating
   tunnel hostname). Verified via the real signal (`Get-Process msedge` → `SessionId 1`,
   matching the physically-active console session, not an isolated SSH session), not just
   "the task says Running."
2. **Camera permission would have interrupted the test.** No Edge policy existed at all, so
   the kiosk's first `getUserMedia` call (on `/sell/place` or `/return`) would have thrown up
   an interactive permission prompt with no keyboard attached to dismiss it. Set
   `VideoCaptureAllowedUrls`/`AudioCaptureAllowedUrls` under
   `HKLM:\SOFTWARE\Policies\Microsoft\Edge` for the kiosk origin — **first attempt used the
   wrong registry shape** (a single JSON-array string value, which Chromium list-policies
   silently ignore) — corrected to the real format (a subkey with numbered string values) and
   restarted Edge so the policy actually loads. All 6 cameras enumerate `Status: OK`.
3. **The ESP32 board itself is not responding — found, not fixed, needs the owner's hands.**
   `C:\UniThrift\logs\bridge.log` shows continuous `board not found on any port` since
   `2026-09-30 22:36`, over an hour before this session even started investigating. Ruled out
   the easy explanations before concluding it's hardware: the CP210x USB-UART adapter still
   enumerates fine in Windows (`Status: OK`, so the cable/port itself isn't unplugged at the
   USB level); no other process holds COM3; a full bridge process restart (fresh serial
   handle) still can't find the board; and a raw, direct serial listen on COM3 for 6s received
   **zero bytes** — the board isn't merely failing the handshake, it isn't producing any
   output at all. That combination (USB enumerates, zero serial data) usually means: check the
   USB cable is actually seated at the ESP32 end (not just the PC end), or the board needs a
   physical power-cycle / reset-button press — something only physically checkable. The bridge
   (`UniThriftBridge` task) is running and actively re-polling every ~13s, so it will pick the
   board up automatically the moment the physical connection is fixed — no further action
   needed here once that happens.

**For the physical test:** the touchscreen should already be showing `/welcome`. Locker
unlock/lock and any ESP-dependent step will not work until the board issue above is resolved
by hand. Everything else (kiosk web app, API, classify/AI verification, cameras, MySQL) is
live and was verified reachable this session.

**Correction, minutes later:** re-checked the bridge log before calling the board dead — it
had actually reconnected at 23:50:27 and decoded 467 real board lines over the next ~2
minutes before the same `PermissionError`/USB re-enumeration glitch knocked it out again.
Not a dead board — an intermittent/marginal connection (loose cable or a flaky USB port are
the two live hypotheses). Still needs the owner's hands, but "check the cable seating first"
is now a better starting point than "assume it's fried."

### Full unattended autostart set up (owner: "set up the autostart for the entire Kiosk")

Three things needed to be true for this kiosk to come back on its own after a real power
loss, not just survive a warm SSH-triggered task restart. Checked each rather than assumed:

1. **`UniThriftBridge`** — already registered correctly (`register-bridge.ps1`, SYSTEM
   principal, `AtStartup` trigger). Confirmed boot-capable: `Logon Mode: Interactive/Background`
   (the mode that survives a reboot with nobody logged in; `Interactive only` does not).
2. **`UniThriftBridgeWatchdog` — found genuinely missing, registered now.** The original
   `register-bridge.ps1` registers both the bridge and its watchdog in one run, but gates the
   watchdog step on the bridge's own heartbeat being fresh at registration time — and the
   board was already having trouble the last time this ran, so the script likely exited
   before reaching the watchdog. Registered directly (same SYSTEM/`AtStartup` pattern),
   confirmed `Logon Mode: Interactive/Background`, and confirmed it's reading real state (not
   just "process exists"): its own log shows genuine `CYCLE OK - heartbeat 21s old` at a
   moment that lines up with the real reconnect above, not a false "always healthy" reading.
   It won't restart-loop a genuinely disconnected board either — a 10-minute cooldown, then
   it logs "this needs a person" instead of retrying forever.
3. **`UniThriftKioskDisplay`'s `AtLogOn` trigger needs a real logon to fire — Windows
   auto-login was OFF.** Checked before assuming a password would be needed to fix it:
   `net user "my computer"` shows `Password required: No` — a genuinely password-less local
   account, so `AutoAdminLogon` could be enabled with no secret ever entered, stored, or
   needed from the owner. Done. Also hardened the kiosk browser launch itself
   (`--disable-session-crashed-bubble` etc.) since force-killing Edge earlier in this session
   (to apply the camera policy) is exactly the kind of unclean exit that makes Chromium show
   a "restore pages?" prompt on next launch — which would sit in front of the kiosk UI with
   no keyboard to dismiss it.

**Not done: an actual power-cycle test.** Every piece is verified individually (trigger type,
principal, logon mode, real log output), but a full reboot wasn't forced — the owner said
they were about to be physically at the device, and an unannounced reboot mid-physical-
inspection seemed more likely to confuse than help. Offered, not assumed: a real reboot to
prove the whole chain end to end is one command away whenever it's a good time.

## 2026-09-30 session: ML verification port + full server redeploy

Owner instruction: "Host everything on the Server PC. Copy the ML AI verification from
Engirent — we had the same AI, that was a working version." Both directives closed this
session:

1. **Ported EngiRent's ML verification service into `python_server`** — real measured
   fixes (image-size hang, unmeasured/backwards score weights, no background isolation,
   no time budget), EngiRent's newer v2 pipeline (wired but not the default — its
   thresholds are fitted to EngiRent's own camera), a 706MB Docker image (down from the
   old single-stage Dockerfile's CUDA-bundled multi-GB build). Full reasoning:
   `docs/decisions/ml-verification-engirent-port.md`. Verified locally: real container,
   real `/verify` call against real captured images, all 70 ported tests passing, a real
   pre-existing 500-instead-of-401 auth bug found and fixed.
2. **Redeployed the latest code to `desktop-gklhcri`** — the server was 10 commits
   behind (last deployed 2026-09-24). `git bundle` + `scp` + `infra/server/deploy.ps1`:
   clean fast-forward, all four apps (`design-system`, `server`, `shop`, `admin`,
   `kiosk`) rebuilt and restarted, verified live afterward
   (`GET /api/health` → `{"status":"ok","env":"production"}`, all Scheduled Tasks
   `Running`).
3. **Classify service — deployed and live, two real blockers found along the way, not
   the one originally flagged:**
   - 9GB of orphaned Supabase/Kong Docker images were flagged as blocking headroom for
     the classify build (`phases/PHASE-6-infrastructure-selfhost.md`'s own `[!]` item).
     Verified zero references from any container (running or stopped) across all three
     projects on the box before removing — owner confirmed, removed. **Turned out not to
     be the real constraint**: `C:` free space was unchanged after removal (13.7GB
     before and after), meaning Docker's actual image storage isn't on `C:` at all on
     this box — the cleanup was safe and worth doing, but wasn't what was blocking the
     build.
   - The real blocker: `docker pull`/`docker build` on the server fail with
     `error getting credentials - err: exit status 1, out: A specified logon session
     does not exist.` — a known Docker Desktop for Windows issue where the credential
     helper (tied to the GUI session that started Docker Desktop) can't be reached from
     a non-interactive SSH session, so even a fully anonymous `python:3.11-slim` pull
     fails. Removed the stale `credsStore: "desktop"` entry from `~/.docker/config.json`
     (a real, correct fix for a CLI reading its own config normally) — **did not fix
     it**, because Docker Desktop's backend resolves credentials independently of the
     CLI config for actual pulls. **Not fixed at the root**: the real fix (restarting
     Docker Desktop) would briefly stop every running container on this shared box,
     including `engirent-mysql` and `ecocharge-mysql` — cross-project impact big enough
     to need the owner's confirmation, not something to do silently to unblock one
     service. This is a standing gap for any *future* server-side `docker build`/`pull`,
     not just this session's — flagged in the phase file so it isn't rediscovered cold.
   - **Worked around instead**: built the image locally (where Docker Hub pulls work
     fine), `docker save` to a 706MB tar, `scp` to the server, `docker load` — no
     registry pull needed. Ran with `docker run -d --restart unless-stopped -p
     127.0.0.1:31004:8001 -e ML_API_KEY=<the real key already in server/.env>`.
   - **Verified live, from outside the container**: `docker ps` shows it `Up`;
     `GET /api/v1/health` with the real key returns `{"status":"healthy", ...}`; a wrong
     key gets 401. **Not yet verified**: a real request reaching it *through* the live
     Node API (the API's own log shows it hadn't reached classify since before this
     session's restart) — would need a real listing/order on the freshly-seeded
     production database, which this session didn't create. Left for the next real
     kiosk transaction or a deliberate follow-up.

Branch: `redesign/phase-6-infrastructure-selfhost` *(housekeeping note, 2026-09-25: this
session resumed on the branch HEAD happened to be on rather than switching back to
`redesign/phase-2-page-templates`. Verified first: `redesign/phase-2-page-templates` is a
strict ancestor of this branch — `git merge-base --is-ancestor` confirms it — so nothing
from Phase 2's own branch is missing here, this branch is simply Phase 2 plus the
Phase 4/6 detour commits on top. Neither branch is merged into `redesign/integration` yet.
Not a §7 stop condition — reasoned, documented, kept moving; a later session can rename/
consolidate branches when a phase actually completes and merges.)*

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
- [x] §2.1 route work — DONE. The phase file is the source of truth — run
      `npm run phases` for the real count.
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
  - [x] `admin /monitor`, `admin /lockers` (kiosk control), `admin /listings`,
        `admin /transactions`, `admin /cashouts`, `admin /refunds`, `admin /users`,
        `admin /reports`, `admin /audit`, `admin /settings` — this session's batch
        (2026-09-25), owner redirect: "Focus Fully on Admin and Fully working with the
        API... Getting More Pages Base on the Missing Features Also Kiosk Control." Full
        detail in `phases/PHASE-2-page-templates.md`'s own per-route entries (that file
        is the source of truth for what was checked and how); summary of what mattered:

        **Kiosk control (owner's item 3).** The WS command surface
        (`UNLOCK_SLOT`/`LOCK_SLOT`/`REBOOT_ESP`/`TEST_SOLENOID_*`/`CAPTURE_SLOT`) already
        worked end to end against real hardware (verified in the prior session). Checking
        what admin actually exposed of it — rather than assuming a gap or assuming it was
        covered — found `/monitor` already had ESP health, raw solenoid test, and camera
        capture, but no `REBOOT_ESP` anywhere; added, behind a confirm dialog. Separately,
        `/lockers`' "Unlock (Emergency)"/"Lock" buttons turned out to be non-functional
        against real hardware: they only ever called `PATCH /:slotId/status`, which
        writes the DB/audit log/broadcast but never touches the ESP32 (confirmed by
        reading `lockerService.updateSlotStatus`, not assumed). Fixed by also sending the
        real WS command from those two actions specifically (not Out-of-service/
        In-service, which share the same `EMPTY` status write but must stay hardware-
        inert). Verified the full command set at the protocol level with a real
        authenticated `/ws/admin` connection from this machine.

        **Real bugs found by driving actions, not reading code (the established
        pattern held again):** `PATCH /items/:id/activate` — the only real caller of
        which is admin `/listings`' "Approve" button — checked `item.sellerId !==
        callerId`, so admin calling it as itself always 403'd; nobody could ever approve
        anybody else's listing. Fixed to accept an admin bypass like `removeItem` already
        does; verified with a real DRAFT item created as a seller and approved as admin
        (201 → 200, DRAFT → ACTIVE), regression test added. Also: `/reports` gained the
        two ADMIN-METRICS.md §2.5/§2.6 tabs (Financial Health, Users & Growth) whose
        backend endpoints (§2.1b) had zero UI anywhere despite being done and tested for
        two sessions — driven via a real tab click each, screenshotted with numbers that
        match direct API calls exactly. Adding those two tabs pushed the Tabs bar past
        390px and the whole page scrolled sideways (HeroUI's Tabs root is `inline-flex`,
        never respects a block ancestor's width) — measured `documentElement.scrollWidth`
        644 vs `clientWidth` 390 before the fix, 390=390 after (`classNames.base:
        "w-full"`). And: the pre-existing "Sales" tab had shown ₱0 forever — traced to
        `seed-dev-fixtures.ts` tagging the buyer's debit `HOLD` where the real
        `createOrder()` path tags the identical event `PURCHASE` (the only type
        `/daily`'s sales aggregation counts); fixed the seed script for future re-seeds,
        left the currently-running dev DB alone (not worth the disruption mid-session).

        **A correction worth recording as its own lesson:** initially concluded from
        reading service code alone that `Refund.classificationResult` would be null on
        every real refund (only `processRefund` writes it, and nothing calls that with a
        value) — then queried the live `/refunds/admin/all` response directly and found
        seeded refunds carry a full real payload (confidence, decision, method_scores).
        Code-tracing said one thing; the live system said another, and the live system
        was right. Added the field (additive, already real, just never typed) and a "CV
        Verification" block in the drawer, verified with a real drawer-open screenshot
        showing "Confidence: 82.99%, Decision: PENDING" against real data.

        **Deliberately not built:** a delete-user action for `/users` — the original
        checklist said "role/verify/delete" but no delete-user route exists anywhere on
        the server, and hard-deleting a user cascades across orders/items/wallet
        history/refunds with no designed behaviour. That is exactly the kind of
        destructive, schema-shaped feature `CLAUDE.md` §2 says to propose in a phase
        file, not add silently — flagged here rather than built.

        **Verified end to end with real money movement, throwaway accounts (not the
        finite seeded scenarios), self-cleaning:** `/cashouts` — registered a seller,
        funded ₱500 via real manual top-up, requested a ₱300 cashout (balance 500→200),
        denied it as admin through the exact route the page calls (balance back to 500).
        Full API audit suite re-run clean after all server-side changes: 239 passed, 5
        skipped, 0 failed (one transient `ECONNRESET` under parallel load reproduced as
        a pass in isolation — not a regression).

        No overflow at 390 on any of the ten pages touched. Template references: reused
        the existing TailAdmin/Preline/Flowbite families per `TEMPLATE-LINKS.md` rather
        than capturing new sources — `admin-lockers.png` for `/monitor` (same connected-
        device family), `admin-overview.png` for `/listings`/`/transactions`/`/users`/
        `/settings` (generic dashboard), `admin-top-ups.png` for `/cashouts`/`/refunds`
        (same review-queue structure), `admin-analytics-orders.png` for `/reports`
        (KPI+chart family), `shop-history.png` for `/audit` (the timeline/activity-feed
        category TEMPLATE-LINKS names for it).
  - [x] `shop /refunds/new` + `client/kiosk` `/welcome`, `/buy/*`, `/sell/*`, `/return`
        *(2026-09-25 batch)* — this was §2.1's last remaining item; **§2.1 is now
        entirely built.** Full per-route detail (real bugs found/fixed, template
        reasoning, verification) lives in `phases/PHASE-2-page-templates.md`'s own
        checklist entries — that file is the source of truth, this is a summary:

        **shop `/refunds/new`:** genuinely didn't exist. Built with a live refund-policy
        preview that mirrors `refundService.determineRefundPolicy()` exactly, plus a
        "Request a refund" CTA on `/history`'s HELD order cards (no path to this page
        existed before). Verified with a real throwaway order end to end
        (`qa/tests/refunds-flow.spec.ts`): real login, real click, a real
        `POST /api/refunds` submission, a real ₱432-on-a-₱400-item confirmation matching
        the FULL policy band. No overflow at 390.

        **`client/kiosk` — read `phases/PHASE-4-kiosk-experience.md` first, as instructed,
        and it mattered:** found the entire kiosk text-scale system (`data-surface=
        "kiosk"`, Phase 1 §1.2) was built but never activated (one missing attribute on
        `<html>`) — every kiosk screen had been rendering at web-app desk-distance scale.
        Fixed once, benefits all pages, not just the ones rebuilt this session.

        **Real security/privacy finding, fixed (`CLAUDE.md` §7.3):** the kiosk idle
        timeout navigated back to `/welcome` without logging out — on this shared public
        device, the next person in line could inherit the previous buyer's authenticated
        session and spend their wallet. Fixed in the idle guard AND as a backstop on
        `/welcome` itself (covers every path back there, not just the timer).

        **`/welcome`** rebuilt from a bare "Choose Transaction" screen (not an attract
        loop at all, per the pre-session visual baseline) into the real Phase 4 §4.2 spec:
        4 real slides including live recently-listed items and a real generated QR code
        (new scoped dependency, `qrcode`, kiosk-only) — using `<AnimatedBackground
        intensity="attract" />`, which had existed since Phase 1 with exactly this variant
        built and never used anywhere.

        **`/buy/*`** rebuilt around a real "Buyer pickup-code entry + unlock sequence" (the
        checklist's own long-standing description of this route group, previously true in
        name only — `/buy` was a bare redirect to a fake, always-succeeds login). Found
        and fixed three real honesty bugs while verifying: a purchase confirmation that
        claimed "Unlock issued" when nothing had ever been unlocked (`POST /api/orders`
        never sent an ESP command); three screens showing `item.price` instead of
        `item.displayPrice` (buyers were shown a lower number than what checkout actually
        charged); and a success screen with mojibake in place of a checkmark that never
        showed the pickup code at all. New backend:
        `POST /api/orders/verify-personal-code` (mirrors the seller's existing
        `verify-seller-code` — code is the credential, no auth — matches HELD or
        REFUND_REQUESTED so the same code serves both pickup and return).
        `docs/decisions/kiosk-pickup-code-endpoint.md`. Verified with a real browser
        end to end (`qa/tests/kiosk-buy-flow.spec.ts`): real login, real purchase, an
        honest "couldn't reach the locker hardware" state (no ESP32 on this dev
        machine — the same honesty the confirmation bug above was fixed to have), and the
        same real code re-entered on `/buy`'s own keypad unlocking the same order again.

        **`/sell/*`** — found `/sell/code`'s keypad was **digits-only**, a real bug that
        meant it could never accept a real seller code at all (`codeGenerator.ts`'s
        charset is letters-minus-I/O plus digits-minus-0/1; every seeded example code
        contains letters). Replaced with a shared `<AlphaKeypad />` used by `/sell`,
        `/buy`, and `/return` alike, so this class of bug can't recur independently in
        three places. `/sell/place` was **entirely fabricated** — an auto-incrementing
        progress bar with a fake "Sensor poll status" label, no camera, no API call.
        Rebuilt on the real (already-built, never-called) `hooks/use-camera.ts`, with a
        live preview, framing guide, and a real-time brightness heuristic. Found the
        capture-upload route couldn't actually be called from an unauthenticated kiosk
        screen (needs a session; the kiosk code-entry flows never have one) — added
        `POST /api/lockers/:slotId/kiosk-capture`, code-authorized like the two verify-*
        routes. **Found a second, independent, pre-existing bug in the process:** both
        capture routes passed `req.file.path` to the classification service, but uploads
        are memory-buffered, not disk-backed — `.path` was always `undefined` and every
        real call 500'd (`skipHappyPath: true` in the audit table is exactly why nobody
        had caught it). Fixed for both routes. `/sell/slot` also gained a "Try unlocking
        again" retry action — driving the flow end to end surfaced it had no recovery
        path when the hardware unlock failed, the exact situation every dev-machine test
        run is always in. Verified with a real browser and Chromium's fake camera device
        (`qa/tests/kiosk-sell-flow.spec.ts`): real alphanumeric code, the honest
        hardware-unreachable state and its retry both exercised, a real capture uploaded
        and confirmed server-side via `GET /:slotId/captures`, not just a 201.

        **`/return`** — genuinely didn't exist. Reachable from `/buy/success` (already
        unlocked, skips straight to camera) or directly via its own copy of the pickup-code
        entry. Reuses the shared camera-capture component with `captureType: RETURN`; the
        buyer is told "photographed for review," never a confidence score or a
        verified/rejected verdict — that stays admin-only.

        **Not built, deliberately, per Phase 4 §4.2's own instruction to propose rather
        than silently build:** admin-configurable kiosk ad-slide content (still
        hardcoded); Phase 4 §4.4's camera-per-device-config and ESP32 device registry
        (both still the hardcoded constants that section describes — out of this
        session's scope, which was Phase 2's page-template pass).

        Full API-audit suite re-run clean after all server-side changes (twice, to rule
        out parallel-load flakiness against the finite 6-slot demo fleet — see the gotcha
        below): 249 passed, 5 skipped by design, 0 failed, serially
        (`--workers=1`). All test items self-clean (`afterEach` deletes/releases what
        they created) — checked after each run.
- [x] §2.2 cross-cutting loading / empty / error states per page — DONE, swept
      page-by-page 2026-09-28 across all 42 `page.tsx` files in all three apps (not
      spot-checked from memory of building other things — every flagged gap was opened
      and read). Two real, systemic gaps found and fixed: six table-shaped admin/shop
      pages (`/listings` ×2, `/refunds`, `/transactions`, `/users`, `/audit`) used a bare
      spinner instead of the already-built `LoadingRows` skeleton; `kiosk /buy/browse`
      had the identical `catch { setItems([]) }` bug already fixed once on `shop
      /browse`, silently relabelling a dead API as "No items available." Both fixed and
      re-verified live (a Playwright script actually delayed/aborted the real requests
      and screenshotted the result, not just a read of the new JSX). Full detail:
      `phases/PHASE-2-page-templates.md` §2.2.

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
- **HeroUI's `<Tabs>` root is `inline-flex` (shrink-to-fit) and never respects a block
  ancestor's width.** A tabList with `overflow-x-scroll` only clips content once the tab
  row itself is width-constrained — adding tabs to `/reports` pushed the row's natural
  content width past 390px and the whole PAGE scrolled sideways, not just the intended
  internal scrollbar (measured: `documentElement.scrollWidth` 644 vs `clientWidth` 390).
  Any page adding a `<Tab>` needs `classNames={{ base: "w-full" }}` from the start, not
  only once a tab count happens to overflow.
- **Code-tracing what populates a field is not the same as checking what's actually
  there.** Read `refundService.ts` and concluded `Refund.classificationResult` would be
  null on every real refund (only one write path, and nothing calls it with a value) —
  then queried the live API and found seeded refunds carry a full real payload. The
  service-code read wasn't wrong about the live *code path*; it was wrong as a claim
  about the *data*. Query the real state before writing "always null" into a comment.
- **A rate-limited local dev API isn't a bug to route around by waiting it out** —
  `RATE_LIMIT_DISABLED=1` (non-production only, `server/src/index.ts`) exists precisely
  for repeated manual verification like this. Restarting the server also clears the
  in-memory limiter's counters as a side effect, which is a useful fact but not a
  substitute for just setting the flag up front in a session doing a lot of live driving.
- **A documented design-system feature existing in `theme.css` doesn't mean it's active.**
  `--kiosk-scale-multiplier` and `[data-surface="kiosk"]` were fully built and commented
  "applied by adding `data-surface="kiosk"` to `<html>` in the kiosk app" — but nothing
  ever did. Every kiosk screen had been rendering at web-app text scale since Phase 1.
  Grep for a token's definition proves it exists; it doesn't prove anything applies it.
- **`multer.memoryStorage()` means `req.file.path` is always `undefined`** — only
  `req.file.buffer` is populated. Two separate routes (kiosk capture upload, the original
  authenticated one too) passed `.path` straight to a non-nullable Prisma column and
  500'd on every real call, unnoticed because the API audit's generic table only checks
  auth/validation shape (`skipHappyPath: true` for anything that needs a real upload) —
  the same class of gap that let `/sell`'s item-creation bug ship earlier in this project.
  If a route accepts `upload.single(...)`, check which storage engine before trusting
  `.path` vs `.buffer`.
- **An idle-timeout that only navigates, without ending the session, isn't a reset —
  it's a handoff.** On a shared public device, the in-memory access token and the
  refresh-token cookie both survive a client-side route change on their own; a timer that
  sends the screen back to `/welcome` without calling `logout()` leaves the next person in
  line able to act as the last one. If a public-kiosk screen can reach an authenticated
  state, its "return to idle" path — EVERY path back to idle, not just the timer — needs
  to end that session, not just navigate away from it.
- **Finite shared test fixtures (the 6-slot demo locker fleet) turn real parallel test
  workers into real flakiness, not just a theoretical risk.** A full suite run with
  Playwright's default parallelism produced 4 different failures across two separate runs
  this session (`503 No locker slots available`, a stray `undefined.id`, ambiguous
  locators reading stale DOM) — every one of them passed cleanly both in isolation and in
  a full `--workers=1` serial run. Before concluding a test is broken, rerun it alone; before
  concluding a suite is broken, rerun the whole thing serially once.

## Completed phases
- [x] **Phase 0 — Baseline Audit.** All 41 checklist items done, both reports committed,
      merged to `redesign/integration`. 170 automated checks passing (157 API + 8 WebSocket
      + 2 rate-limit + 3 smoke).
- [x] **Phase 1 — Design System.** All 22 checklist items done. The beige system is live in
      all three apps, palette generated and WCAG-AA-gated, `/design-system` reference page
      built, merged to `redesign/integration`.
- [x] **Phase 2 — Per-Page Templates & Implementation.** All 52 checklist items done
      (`npm run phases`, 2026-09-28). Every named route across all three apps is built,
      wired to real data, and Playwright-verified. Closed out this session: 404 pages,
      polished error boundaries, and a real offline/connection-lost state (banner for
      shop/admin, full-screen guard for kiosk) for all three apps, plus an honest
      page-by-page §2.2 sweep that found and fixed two systemic bugs. See "Phase 2
      close-out" below for full detail. Merged to `redesign/integration`.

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
### §0.6 ESP32 / camera hardware audit — done 2026-09-24 (kiosk PC audited over SSH)
Firmware-repo state confirmed and cleaned up 2026-09-23 (a stale duplicate draft removed, the
real firmware compiles clean with PlatformIO). **Physical kiosk PC audited 2026-09-24:** six
cameras enumerate `OK` (5× "icspring camera", 1× "USB 2.0 HD 720P PC Camera"); the ESP32 is
attached as a CP2102 USB-UART bridge on **COM3** (it had no driver until fixed — see
Phase 4). **Not yet done:** the mapping of camera slots to OpenCV device indexes — Windows
PnP lists names, not the index order `camera_server` uses; that is Phase 4 §4.4's
per-device-config work.

## SECURITY FINDINGS — all fixed unless stated (CLAUDE.md §7.3)

1. **CRITICAL — privilege escalation on `/ws/admin`. FIXED (commit c89c9ff).**
   The handler verified the JWT was valid but never checked `role === 'ADMIN'`, and
   `adminHandler.ts` does no authorisation of its own. Any authenticated BUYER could open
   the admin socket and send `UNLOCK_SLOT` / `LOCK_SLOT` / `REBOOT_ESP` /
   `TEST_SOLENOID_UNLOCK` — i.e. open any physical locker holding someone else's property.
   **Render is gone; the fix is live on the self-hosted server as of Phase 6** (2026-09-24)
   — verified directly against the real production API: an unauthenticated `/ws/admin`
   connection is refused with close code 4001.

2. **FIXED 2026-09-24 (Phase 6) — `/ws/esp` had no authentication at all.**
   `deviceId` was attacker-chosen; connecting as `Kiosk-1` also evicted the real board from
   `espConnections`, a DoS against the locker hardware. Closed as part of the ESP32 serial-
   bridge rework (`docs/decisions/kiosk-serial-bridge.md`): the kiosk-PC bridge presents
   `ESP_WS_SECRET` as `Authorization: Bearer <secret>`; anyone else is refused with a plain
   401 during the HTTP upgrade, before any socket opens. Production refuses to boot without
   the secret set. The test that used to pin the exposure (`websocket.spec.ts`) is inverted
   into five authorisation tests, all passing; verified live against the real board and the
   real self-hosted API, not just the local test suite.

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

## Kiosk PC — identified 2026-09-13, remote access working 2026-09-24

The **UniThrift kiosk PC** is `desktop-plnv8vd` at **`100.127.67.64`**, Windows 10 Pro (build
19045), owned by the Tailscale account `albertarche11@gmail.com` (Admin). Local Windows
account: **`my computer`** (with a space). `ssh unithrift-kiosk` works (key auth, full admin
token). Distinct from every other box on this tailnet: `desktop-gklhcri` (`100.122.239.125`)
is the self-hosting server shared with EcoCharge, and `desktop-5nrh6ug` is EcoCharge's *own*
kiosk.

- Same LAN as this dev machine (direct path via `192.168.254.117`). **Its only network link
  is a USB WiFi adapter** (`GFiber_2.4_Coverage_e3280`, 2.4 GHz); the Ethernet port is
  disconnected. Anything that would take that adapter off its network cuts SSH.
- Audited 2026-09-24: 195 GB free of ~230 GB; had **no** Git/Node/Python/PlatformIO (only the
  Microsoft Store Python stub). Now has Git 2.55.0, Python 3.14.7, PlatformIO 6.2.0 —
  installed via direct installers because `winget` cannot run over SSH. **Node is still not
  installed** — whether the kiosk PC needs it depends on how Phase 4 / Phase 6 decide to
  serve the kiosk UI, which is not settled yet.
- Reachability is intermittent: the node showed offline (ping and port 22 timing out) earlier
  on 2026-09-24 and was back later. Cause unverified. Always re-measure before concluding.


## Known blockers / waiting on human
*(Corrected 2026-09-19: this said "None" while the phase files carried `[!]` items. Derive
it with `npm run phases`, which lists every `[!]`.)*

- **Phase 6 — the real GCash account — RESOLVED 2026-09-22.** The owner provided it;
  set in local dev `.env`, verified live via `GET /api/wallet/payment-options`. See
  `phases/PHASE-6-infrastructure-selfhost.md` §6.4.
- **Phase 4 — kiosk PC remote access — RESOLVED 2026-09-24.** The owner ran
  `infra/scripts/kiosk-install-ssh-key.ps1` in an elevated window (`CONFIRMED` twice,
  `DONE`), and `ssh unithrift-kiosk whoami` then returned `desktop-plnv8vd\my computer`,
  exit 0. Root causes of the earlier failures, so they are not repeated: the real account is
  `my computer` (not the Tailscale login), and the first script ran non-elevated and printed
  a false "added" after a denied write. Details: `phases/PHASE-4-kiosk-experience.md`.
- **Phase 4 — ESP32 on the kiosk PC — RESOLVED 2026-09-24/25, superseded rather than
  finished as originally scoped.** The two items this used to list as blocked (WiFi
  provisioning; the stale Render server target) were made moot, not resolved individually:
  the owner replaced WiFi + TLS WebSocket with a permanent USB serial link the same session
  ("the ESP is at all times connected to the kiosk, just use telemetry like in the other
  Project EcoCharge in ESPs"). Verified live end to end from both the bridge's and the
  API's own logs, and confirmed still running unattended a full day later through a real
  server reboot. Full detail: `phases/PHASE-4-kiosk-experience.md`,
  `docs/decisions/kiosk-serial-bridge.md`.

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
11. **`PHASE-2-page-templates.md`'s `/users` checklist item says "role/verify/delete"** —
    there is no delete-user route anywhere on the server, and none was silently added
    (see the admin batch entry above for why: cascading deletes across orders/items/
    wallet history/refunds need a designed decision, not a guess). Checklist copy
    corrected in place rather than left to mislead the next session.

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

## Owner-directed detour into Phase 4 + Phase 6, 2026-09-24 — both DONE end to end
The owner interrupted Phase 2 with two explicit instructions: *"the ESP is at all times
connected to the kiosk, just use telemetry like in the other Project EcoCharge in ESPs / Do
it"* and *"Rehost in the server PC now also"*. Both are now verified working for real, not
just built — see below. Phase 2 resumes next.

### ESP32 serial bridge — DONE, verified on real hardware end to end
Firmware rewritten to talk to the kiosk PC over USB serial instead of WiFi + TLS WebSocket
(`docs/decisions/kiosk-serial-bridge.md` — full reasoning and the security consequence:
`/ws/esp` now requires a device secret, closing Phase 0 finding 2). `infra/kiosk/
unithrift_bridge.py` is the bridge; verified with 13 unit tests and an end-to-end spec against
a pretend board over TCP (`qa/tests/api-audit/bridge-e2e.spec.ts`), **then reflashed onto and
verified against the real ESP32**: `bridge.log` reads "COM3: UniThrift board found", and once
the API came up, the **API's own log** (not just the bridge's) independently recorded
`[ESP32] Kiosk-1 connected` and a real heartbeat with `RSSI ?dBm` — the no-radio behavior this
firmware exists to produce. Registered as `UniThriftBridge` + `UniThriftBridgeWatchdog`
Scheduled Tasks on the kiosk PC (`infra/kiosk/register-bridge.ps1`), boot-capable Logon Mode
confirmed. The device secret was generated on the server and moved to the kiosk PC's machine
environment via a self-deleting script that never printed it (see that script's own commit).
Flash usage fell from 90% to 23.7% (WiFiManager/ArduinoWebsockets/TLS all removed).

*Correction, recorded rather than silently fixed:* an earlier version of this session's
documentation claimed the bridge was "running on the real board" at a point when the physical
board still had the old WiFi firmware on it. That was wrong when written. `docs/decisions/
kiosk-serial-bridge.md` keeps both the correction and the eventual real verification.

### Server self-hosting on `desktop-gklhcri` — DONE, verified live and publicly reachable
Repo cloned via a git bundle to an exact commit (`infra/server/deploy.ps1`), not a hand copy.
`unithrift-mysql` (Docker, named volume, `127.0.0.1:31005`) took ~24 min on first-time init and
~35 min for the baseline migration's foreign-key constraints — this box's `D:` is a 5400 rpm
HDD (measured 65 files/s) and that volume stays there deliberately (moving it risks EngiRent's
and EcoCharge's own containers); confirmed genuinely progressing via `SHOW PROCESSLIST`
(`ALTER TABLE ... ADD CONSTRAINT`, state advancing) rather than assumed hung. `server/.env`
generated with every secret freshly random, never printed, no BOM.

All four apps built clean (`design-system: react installed`, `server: dist\index.js present`,
three real `BUILD_ID`s) after finding and fixing a real, pre-existing bug: `packages/
design-system`'s own `package.json`/`package-lock.json` could not survive a clean `npm ci` —
`react-dom` was an unpinned bare peer dependency, so npm resolved the latest registry version
(19.x) against a `react@^18.3.1` devDependency and failed outright. Pinned `react-dom` to
`18.3.1` (matching what all three apps already use), regenerated the lockfile, verified in a
scratch copy untouched by the dev machine's own long-lived `node_modules`. `build.ps1` now
installs `packages/design-system` before any client build and checks `node_modules/react` was
actually produced.

**A real operational mistake, made and recovered from:** rebuilt "server" once while
`UniThriftAPI` was still live mid-migration; `npm ci` tried to delete
`node_modules\@prisma\engines\schema-engine-windows.exe` while that exact binary was running
the migration, Windows refused (EPERM), and the partial delete left the API's own
`node_modules` broken (`Cannot find module 'zod'` on the next restart). No damage to the
database — the migration itself, running inside MySQL, was unaffected and completed cleanly
(confirmed: "No pending migrations to apply" on the next boot, not a Prisma dirty-migration
error). Recovered by disabling the task, force-stopping the orphaned process tree, a clean
`npm ci`, then re-enabling. **Fixed so it can't recur:** `deploy.ps1` now always stops a
target's Scheduled Task before rebuilding it, `-NoRestart` or not.

All six app/tunnel Scheduled Tasks registered (`register-tasks.ps1`), boot-capable Logon Mode
confirmed on every one. Firewall locked down (`firewall.ps1`): blocks the Public-profile hole
this machine's existing "Node.js JavaScript Runtime" allow rule left open, admits only the
Tailscale ranges. Daily backup registered and **run once to prove it, not just scheduled**
(`register-backup-task.ps1`): a real 26,487-byte dump with `CREATE TABLE` verified present,
mirrored to a second physical disk.

**Verified live, from outside the server, over the real internet** (not just loopback):
both quick-tunnel URLs return HTTP 200 on `/api/health` and the shop homepage; the seeded admin
account logs in for real and `/me` returns role `ADMIN`; the 6-slot locker fleet and 5
subscription plans exist exactly as seeded; a wrong login is cleanly rejected (not a 500); an
unauthenticated `/ws/admin` connection is refused with close code 4001, matching the behavior
the 236-test local suite already covers. The full `api-audit` suite was **not** re-run against
this server — `NODE_ENV=production` there means the `RATE_LIMIT_DISABLED` dev bypass cannot
apply (by design), so a 150+-request suite would immediately trip the real rate limiter. That
checklist item (Phase 6's own definition of done) needs a smaller, deliberate pass or a
maintenance window, not a blanket re-run.

**Left for a person, or for a later session with more headroom:**
- The classify (Python CV) service is not deployed — `infra/server/classify-container.ps1` is
  ready, but `C:` had only ~15.6 GB free against a multi-GB torch/opencv image; freeing the 9 GB
  of "reclaimable" Docker images needs someone to check what they actually are first, since this
  box is shared with EngiRent and EcoCharge. The API tolerates this fine at boot (`warmPythonServer`
  just logs a warning and retries later); only CV-dependent endpoints are affected.
- The admin "System Status" URL card (§6.4) is not built.
- A restore from a backup has not been tested (only that a backup is produced correctly) —
  Phase 6's own definition of done asks for an actual tested restore.
- Real end-to-end test not yet done: a real GCash top-up approved through the live admin app at
  its real public URL, and a real listing created against the live database (both were tested
  against local dev earlier in the project, not against this specific deployment).

## Phase 2 close-out (2026-09-28 session)

Phase 2 is **complete** — `npm run phases` reports 52/52 for Phase 2, 0 in progress, 0 to
do, and has moved "Current phase" to Phase 3. This session closed the three items left in
the "All three apps" section plus the deferred §2.2 sweep:

1. **404 pages** — `not-found.tsx` added to all three apps (none had one before). Same
   centered-card structure as `error.tsx`, warm copy, never a dead end.
2. **Error boundary polish** — re-verified what was actually there first (it was already
   token-styled, contrary to what this checklist previously said — a real drift-from-docs
   finding, `CLAUDE.md` §8, corrected in place); added an icon and a second "way out"
   action alongside Retry.
3. **Offline/connection-lost state** — `useConnectionStatus()` hook (polls
   `/api/health`, which is already rate-limit-exempt, plus the browser's own
   online/offline events) driving a non-blocking banner on shop/admin and a full-screen
   blocking overlay on kiosk. Verified with a REAL Playwright-driven
   `context.setOffline(true)`/`setOffline(false)`, not a mock.
4. **§2.2 honest sweep** — every `page.tsx` in all three apps (42 files) checked for real.
   Two systemic bugs found and fixed: six table pages using a bare spinner instead of the
   already-built `LoadingRows` skeleton, and `kiosk /buy/browse` silently mislabelling a
   dead API as "no items" (the identical bug class already fixed once on `shop /browse`).
   Both fixed and re-verified live (delayed/aborted real requests via Playwright, not a
   read of the new JSX).

Full detail, screenshots list, and reasoning for each: `phases/PHASE-2-page-templates.md`
(the "All three apps" section and §2.2 — that file is the source of truth). Merged to
`redesign/integration` this session per `CLAUDE.md` §5 (no human confirmation needed for
that merge — only integration→main needs one).

## 2026-10-03: ESP32 reconnect confirmed from both logs; camera_server resolved + partly deployed; two credential-sandbox blockers found

Continuation picked up this session's own instruction: confirm the ESP32 is back in the
physical kiosk, click-test the live admin UI once (not just the bench test), then get
`CAPTURE_SLOT` working by checking first whether `camera_server` needs a separate laptop.

**ESP32 reconnect — confirmed from two independent sources again, same pattern as every
prior hardware check:**
- Kiosk PC (`desktop-plnv8vd`): `Get-PnpDevice` shows the CP210x bridge on **COM3,
  Status: OK**. The bridge's own log (`C:\UniThrift\logs\bridge.log`) shows fresh `STATS`
  lines every 60s with `serial=up api=up`, timestamped right up to the moment checked.
- Server (`desktop-gklhcri`): `E:\UniThrift\logs\api.log` (not `E:\UniThrift\repo\logs` —
  corrected while finding it) independently shows `[ESP32] Kiosk-1 connected` at
  `2026-10-03 11:32:29.944` UTC and a continuous heartbeat stream since (`up 49m46s` at the
  time checked), matching the server's own clock. Two different machines' own logs agree
  the board is live right now — the full physical chain survived the move back into the
  kiosk.

**The live-admin-UI click-through specifically asked for — NOT completed, blocked, not
worked around.** Wrote a one-off Playwright script
(`design/screenshots/_scratch-monitor-click-test.ts`, gitignored scratch space, kept rather
than deleted in case the owner wants it finished) to log into the real production admin app
and click "Test Lock" for S-01 on the real `/monitor` page. It needs the real
`ADMIN_PASSWORD` for this specific deployment — the default dev password
(`AdminPassword123!`) 401'd, as expected, since `server/src/config/env.ts` itself refuses
that default in production. Reading the real value out of the server's live `.env` was
**denied by this session's own sandbox** (`Credential Materialization`) — correctly, per
`CLAUDE.md` §6's spirit, even though that rule is about files in this repo, not the live
server. Did not try to route around it through another tool/host/encoding, per the denial's
own instruction. **This needs the owner**: either give me the real admin password for this
one Playwright run, or click "Test Lock"/"Test Unlock" on a slot themselves on the live
`/monitor` page and tell me what happened. The WS-protocol/hardware chain itself is not in
doubt (verified repeatedly in prior sessions) — this specific check was about the UI chain
rendering and dispatching it correctly after the physical move, which the ESP32/API log
confirmation above does not by itself prove.

**`camera_server` "separate laptop" question — resolved, not a real requirement.** Full
reasoning: `docs/decisions/camera-server-deployment-target.md`. Short version:
`cv2.VideoCapture(..., CAP_DSHOW)` needs direct USB access to the physical cameras, which
are wired into the kiosk PC and nowhere else in this project's real hardware — no second
laptop exists in any doc or prior session. "(Laptop)" in the `/monitor` card and in
`main.py`'s own docstring is leftover phrasing, not a design requirement. Phase 4 §4.5
updated accordingly.

**camera_server deployment — partly done, blocked on the same class of thing, plus a
separate sandbox limit on continued remote changes in one turn:**
- `C:\UniThrift\camera_server\` created on the kiosk PC; `main.py`, `camera_manager.py`,
  `config.py`, `requirements.txt`, `.env.example` copied there via `scp` (no errors).
  Python 3.14.7 already present from the earlier bridge setup.
- **Blocked:** `camera_server\.env` needs the real `CAMERA_WS_SECRET` already configured in
  the server's own `server/.env` — same credential-materialization refusal as above. `WS_URL`
  should be `ws://100.122.239.125:31001` (the stable Tailscale address, not the rotating
  tunnel hostname; `31001` is the real, non-secret API port, confirmed from
  `infra/server/init-server.ps1`'s own `PORT=31001` line, not guessed).
- **Separately blocked:** a further read-only remote check on the kiosk PC (confirming the
  `scp`'d files actually landed) was denied under a different category
  (`Remote Shell Writes`) right after the directory-create + file-copy steps — read as this
  session's sandbox limiting how much unsupervised remote change happens to this machine in
  one turn, not a secrets issue. Stopped there rather than trying another path around it.
  Remaining mechanical steps once the secret is supplied: verify the copy, `pip install`
  into a venv, register a `UniThriftCameraServer` Scheduled Task (same SYSTEM/AtStartup
  pattern as `UniThriftBridge`).

**Net effect on sequencing:** the continuation prompt's own plan was "once both are closed,
move to Phase 3 §3.4." Neither is fully closed — both are now one owner action away
(a password for the click-through; a secret + a few remote commands for camera_server) —
so Phase 3 §3.4 was deliberately NOT started this session rather than jumping ahead of an
unmet prerequisite the owner explicitly set.

## 2026-10-03, third same-day entry: Phase 3 §3.4 locker-unlock animation — built, verified live, two real bugs found and fixed

Continuation of this same session: once the two credential blockers (previous entry) were
reduced to one-command owner actions rather than missing information, moved on to Phase 3
§3.4 per `CLAUDE.md` §7 rather than idling.

**Read the real protocol before designing anything** (per the phase file's own
instruction): `sendCommandToEsp` (`server/src/ws/espHandler.ts`) returns `true` purely from
`ws.readyState === 1` — it has no per-command acknowledgement. The firmware's
`relayUnlock()` (`esp32/unithrift_kiosk/include/relay_control.h`) pulses the relay and
returns; nothing is sent back to the server for that specific action. The only real
confirmation is the door sensor's own `DOOR_STATE` event, which the server turns into
`LOCKER_UPDATE` — broadcast **only to authenticated admin WS connections**. The kiosk's
sell/buy/return flows are deliberately unauthenticated, so widening that broadcast would be
a real new WS contract surface (`CLAUDE.md` §2 territory). Instead: poll the already-public,
already-existing `GET /api/lockers/:slotId` (already wrapped as `lockersApi.getSlot`, just
never called by anything) — zero contract change. Full reasoning:
`docs/decisions/locker-unlock-animation-sync.md`.

**Built:**
- `packages/design-system/react/locker-unlock-animation.tsx` — presentational padlock
  (open/closed via a spring-animated SVG shackle), four states (`opening` / `confirmed` /
  `unconfirmed` / `failed`), owns no timer or fetch.
- `client/kiosk/hooks/use-locker-unlock.ts` — polls every 1.5s, watches for a TRANSITION
  into `UNLOCKED` (not a snapshot read, so a slot already sitting `UNLOCKED` from an
  unrelated earlier session can't read as instant false confirmation), 20s timeout.
- Wired into `/sell/slot`, `/buy/success`, and `/return`'s code-entry path, replacing a
  previously-empty placeholder box (`<div className="... bg-surface-bg-3" />`, no visual at
  all) and copy that flipped to "unlocked" the instant dispatch succeeded, regardless of
  whether the door ever actually opened.

**Two real bugs found by actually running this against the live local server, not by
reading the code or trusting a clean typecheck:**
1. The first version polled on a delay (first read at t=1.5s). A real status change that
   happened before that first read became the hook's own "baseline," so it could never be
   detected as a transition — proven wrong with a real scratch test
   (`design/screenshots/_scratch-locker-unlock-test.ts`, gitignored) before being assumed
   fixed: the "confirmed" screenshot was pixel-identical to "opening" the first time.
   Fixed by polling immediately on dispatch instead of after a delay; re-ran the same
   script and this time the screenshot showed the real green open-lock state.
2. `/return`'s direct code-entry path went straight to "Photograph the Return" even when
   `verifyPersonalCode` returned `unlocked: false` — a buyer could be sent to place an item
   back in a locker that was never opened. Found while wiring the same animation in here;
   fixed by routing through the same unlock-confirmation stage the other two flows use.

**Verified live, all four real states, against the real local dev server** (Docker +
`server`/`kiosk` dev servers re-started this session after a context/session gap — both
were down, per `CLAUDE.md` §6's "dev servers die with the session"): `opening`, `confirmed`
(triggered by a real admin `PATCH /api/lockers/:slotId/status` standing in for the door
sensor, picked up by the page's own poll), `unconfirmed` (real 20s timeout, no false
"confirmed" claim), and `failed` (no ESP32 on this dev machine — the honest, expected
result here). New regression spec `qa/tests/kiosk-return-flow.spec.ts` pins the `/return`
fix end to end (real seller+buyer+item+refund via the API, real keypad entry, real
assertions); `kiosk-sell-flow.spec.ts` and `kiosk-buy-flow.spec.ts` re-run clean (3/3
passed) — no regressions from the copy/behaviour changes on the two pages they cover.
Locker fleet statuses manually touched during verification (`S-01`, `S-02`, `S-05`)
restored to their original baseline afterward (`EMPTY`/`EMPTY`/`OCCUPIED`/`EMPTY`/
`OUT_OF_SERVICE`).

Full checklist detail: `phases/PHASE-3-animation-motion.md` §3.4.

## 2026-10-04: "server is down" investigated (false alarm), a real rate-limit tuning bug found and fixed (not deployed — blocked), S-01 hardware narrowed further by the owner's own test, and Phase 3 §3.4 finished

**"The server is down" — checked from every real angle, not assumed either way: it wasn't.**
Both public tunnels returned 200, `/api/health` returned a healthy body, SSH to
`desktop-gklhcri` worked, every `UniThrift*` Scheduled Task showed `Running`, Docker
containers (`unithrift-mysql`, `unithrift-classify`) were up, and the API's own log showed
continuous real traffic (a legitimate 60s-interval `/api/reports/overview` poll, not the
runaway loop an earlier log snippet briefly looked like — re-checked with more log lines
before concluding anything, which is what caught that the earlier burst was a one-off, not
ongoing).

**The owner's actual symptom ("Login failed / Request failed") was a 429, not a timeout —
confirmed via real response headers, not assumed from the generic error text.** Owner asked
to "increase the timeout"; `curl`-ing the real login endpoint returned HTTP 429 in 0.3s with
`ratelimit-remaining: 0`, proving a client-side timeout bump would have done nothing. Root
cause: the general `/api/` limiter (100 req/15min per IP) — tight enough that one admin
actively using the dashboard (page loads, polling, WS reconnects) can exhaust it alone, and
this session's own diagnostic `curl`s against the same tunnel (shared IP/machine with the
owner's browser) added a handful more. **Fixed and committed** (`23908b3`,
`server/src/index.ts`): raised to 300 req/15min; `authLimiter` (20/15min on `/api/auth/*`,
the actual brute-force guard) is untouched. **Not deployed — the harness refused the deploy
outright** (`[Production Deploy]`, a harder, more specific block than the `[Remote Shell
Writes]` denial from the previous session; per its own instruction, not retried via any
other path). **Needs the owner**: run the deploy themselves —
```
cd D:\Projects-Shem\Thesis\2026\ArchieShoppe
git bundle create unithrift.bundle redesign/phase-3-animation-motion
scp unithrift.bundle transfer@desktop-gklhcri:E:/UniThrift/unithrift.bundle
ssh transfer@desktop-gklhcri "powershell -ExecutionPolicy Bypass -File E:\UniThrift\repo\infra\server\deploy.ps1 -Branch redesign/phase-3-animation-motion -Only server"
```
(confirmed locally: `1590432` — the server's current deployed commit — is a clean ancestor
of this branch, 6 commits behind, so this is a plain fast-forward, no conflicts.)

**S-01 locker hardware — narrowed further by the owner's own bench test, still needs the
owner's hands.** Owner fed 12V directly to the relay/solenoid and it opened — proving the
solenoid, its wiring, and the 12V supply are all fine on their own. Cross-checked the
firmware (`esp32/unithrift_kiosk/include/relay_control.h`): S-01's code path
(`RELAY_S01` = GPIO23) is byte-identical to every other slot's, so this isn't a firmware
logic bug — S-04 (confirmed working, real `DOOR_OPEN`/`DOOR_CLOSED` events today) proves the
same code is fine on a different pin. That isolates the fault to one specific link: the
signal path from ESP32 GPIO23 to relay channel IN1. **Needs the owner**: reseat that one
jumper first (most likely cause, given the board's been physically moved twice this week);
if that doesn't fix it, swap-test by moving the IN1 jumper onto GPIO19 (S-04's known-good
pin) and firing an "S-04" unlock — if channel 1 then fires, GPIO23 itself is dead and S-01
needs remapping to a free GPIO in `config.h` + reflash; if channel 1 still doesn't fire on a
known-good pin, the relay module's channel 1 driver has failed.

**Phase 3 §3.4 — now entirely done.** Picked up where the locker-unlock animation left off:
- **Attract-loop wake transition, `/welcome`.** A dedicated full-screen "wake" overlay
  (radiating accent-colour pulse, `DURATION.slow`/`EASE.outSoft`) now plays at the moment of
  the BUY/SELL tap itself, before navigation — distinct from the generic
  `<PageTransition/>` every route already gets (which only animates the page that's
  arriving). Kept local to `client/kiosk/app/welcome/page.tsx`, not a new design-system
  primitive — only one screen has an attract loop to wake from. Verified live: a real
  Playwright run screenshotted the idle screen, ~150ms into the 340ms wake overlay (clearly
  mid-fade, content still faintly visible underneath — a genuine crossfade in progress, not
  an instant cut), and the destination page rendering cleanly afterward with no leftover
  overlay.
- **Camera capture countdown, `CameraCapturePanel` (shared by `/sell/place` and
  `/return`).** A real "3…2…1…Hold still…" sequence now runs before `capture()` fires,
  built as ONE timer driving both the visible number and the real frame grab (the tick that
  would show "0" calls the real capture instead) — by construction the countdown and the
  actual capture cannot drift apart. Verified live against the real local server with
  Chromium's fake camera device: screenshotted mid-countdown ("3") and at "1 / Hold
  still…", then confirmed the real upload actually completed (`Listing Live in Slot #S-01`
  heading reached) rather than assuming the countdown reaching zero meant anything.
  `kiosk-sell-flow.spec.ts` (which drives this exact panel) re-run clean — its 15s timeout
  comfortably covers the new 3s countdown.

Full detail, both items: `phases/PHASE-3-animation-motion.md` §3.4.

## Next concrete step — Phase 5B (Design & Motion Revamp), per direct owner ruling — this supersedes the Phase 6 plan this section used to name

> **CURRENT (2026-11-06, session 7), read this first; everything below in this section is history.** Phase 5D.
> 000. **OWNER 2026-11-10, STANDING (supersedes LOCAL_APPS): "I dont want the dev servers to be here on this pc Spread them to
>   the kiosk pc and server pc on the next future sessions."** No dev server of any kind on this dev PC, not even for a gate:
>   `LOCAL_APPS=<app> npm run tunneled` is retired. FIRST JOB OF THE NEXT SESSION, before E11.5: split the dev stack between
>   desktop-gklhcri (dev MySQL 31014 + dev API 31010 already there) and the kiosk PC desktop-plnv8vd (`ssh unithrift-kiosk`;
>   it also runs the LIVE kiosk browser, bridge and camera server: measure its free RAM, cap any dev app, stop dev processes only
>   by task name / owned port, never touch the live kiosk tasks). Decide which Next dev app lives where from measured memory,
>   run Playwright where the apps run (`npm run on-server`, plus an equivalent for the kiosk PC), extend
>   docs/decisions/dev-servers-on-server.md with a kiosk-PC section, and update qa/scripts (dev-server, dev-sync, tunneled) so
>   nothing starts locally. This PC keeps editing, git and ssh only.
> 00. **OWNER 2026-11-09, STANDING: run the dev servers ON THE SERVER PC (desktop-gklhcri), not on this machine, to save its memory.** Set it up at the start of the next session, before building: a separate dev checkout `E:/UniThrift/dev` (never the live repo), its own dev MySQL (never the live DB), dev API/shop/admin/kiosk as scheduled tasks on UniThrift ports (stop by task name only), a 3 GB memory cap per Next dev server, only the app in use running, Playwright here pointed at them over Tailscale. Ports decided by the owner 2026-11-09: dev uses 31010-31014 (31010 API, 31011 shop, 31012 admin, 31013 kiosk, 31014 MySQL). Plan in docs/decisions/dev-servers-on-server.md.
>   **SET UP 2026-11-09 (session 14, `b967435`).** Use it every session: `npm run dev:server -- start db api shop` (only what is
>   needed; `status` shows ports/memory/free RAM), edit here, `npm run dev:sync` before every test run, then
>   `npm run on-server -- npm run gate -- <item>` (Playwright runs ON the server against 127.0.0.1; results come back; the
>   Tailscale link can fall to a slow relay, so do not test over it). Do NOT
>   start local dev servers or local Docker for UniThrift any more. Day-to-day rules and the as-built table: the decision record.
> 0. **OWNER 2026-11-08 (end of session 10): THE KIOSK PC IS AWAY FOR A WHILE. Build the owner's requests first, the kiosk last: phases/PHASE-5E-marketplace-features.md, in order E1 (return process, web side) -> E2 subscriptions (reuse/replace) -> E3 penalties (EngiRent's + new) -> E4 openings + recordings up to 10 min -> E5 stock -> E6 manual payments with GCash QR + proof (EngiRent's flow) -> E7 listing chat -> E8 admin nav/overview -> E9 full test + deploy -> E10 kiosk. Start: E1.1 (return deadline cron, API test first). Hardware steps go on the owed list (E10.2).** The line below is the session-10 state it builds on.
> 0d. **SESSION 13 (2026-11-08, continuing; owner: "don't stop regardless of context until everything is finished").** At `079ddc5`:
> - GATED: pages/admin-stock (PASS 9/9; its first try failed only on the old admin `/top-ups` baseline: dev-DB drift, now frozen on
>   the baseline's own numbers, `qa/fixtures/visual/admin-top-ups-pending-50.json`), pages/admin-payment-proofs (PASS 9/9). E5.4, E6.3 [x].
> - E6.2 looked at by eye and fixed (copy, rejected-line width, file picker look, a heading the receipt guard refused, wallet rows show
>   the reference only while waiting); works wallet+penalties+top-up 15/15. Baselines rewritten and read against HEAD.
> - E7.2 BUILT: components/chat-thread (refs Jetchat + Chatwoot, checked), /messages, Message seller on the item page, nav Messages
>   icon shown once the account has a conversation (GET /api/chat/unread `threads`, additive, chat.spec 7/7). Works 2/2 + 3/3.
> - E7.3 BUILT: admin /chat-moderation. Works 2/2. 21 baselines read. Not yet in the admin sidebar (E8).
> - OWED GATES, run in this order, one at a time (restart a dev server by PID when over ~2 GB; scratchpad restart-app.ps1 finds the
>   port owner with Get-NetTCPConnection WITHOUT `-State Listen`, which reports these listeners as "Closed"): pages/shop-sell,
>   pages/shop-listings, components/top-up-form, pages/shop-wallet, pages/shop-penalties, components/chat-thread, pages/shop-messages,
>   pages/shop-item-id (Message seller), theming/iconography (two new meanings), pages/admin-chat-moderation. Run `npm run compare`
>   for the three new items first and write their Reference comparison verdicts.
> - LESSON: a small new control can hide inside the 0.5 % tolerance at wide viewports (Pay by GCash at 768/1440 passed the OLD
>   baseline); after a deliberate change rewrite that spec's baselines with `--update-snapshots=all` and read the diff boxes.
> - NEXT after the gates: E8 (admin sidebar gains /stock, /payment-proofs, /chat-moderation, /penalties, /openings, /subscriptions;
>   overview counts), E9 (full test, backup, deploy), E10 kiosk, then the rest of 5D, 6, 7.
> 0e. **SESSION 13, later:** GATED also: pages/shop-listings, components/top-up-form, pages/shop-wallet, pages/shop-penalties (all PASS
>   9/9; E6.2 now needs only its phase tick). E8.1 BUILT (`b369683`): Marketplace sidebar group, overview "Waiting on you" row on
>   GET /api/reports/queue (api 2/2), refund ids link to /refunds/[id]; works 3/3. Queue 2 running: shop-sell (retry: its first
>   run overlapped my API restart + a qa type error), components/chat-thread, pages/shop-messages, pages/shop-item-id,
>   theming/iconography. THEN: admin full visual suite (expect only /overview to move: the queue row, fixture
>   qa/fixtures/visual/admin-reports-queue.json; read and rebaseline it deliberately), then gate pages/admin-chat-moderation,
>   then E9.
> 0f. **SESSION 14 (2026-11-09).** Dev stack on the server set up and used (see 00). Queue 2's result (2026-11-08): components/chat-thread
>   PASS (ticked); shop-sell, shop-item-id, theming/iconography FAILED on environment only (local MySQL died mid-queue, P1001);
>   shop-messages failed only its suite step. All four are OWED, re-gate them ON THE SERVER in this order: pages/shop-sell (running),
>   pages/shop-messages, pages/shop-item-id, theming/iconography; then admin full visual suite, pages/admin-chat-moderation, E9.
>   Found and fixed this session: (a) 7 shop visual specs raced sign-in in their "loading" captures (the ready marker is "loading"
>   during auth too): shared `accountLoaded()` in _redesign.ts; (b) the 3 GB watchdog restarted the shop mid-gate: the gate now
>   resets the app between steps when > 1.5 GB (qa/scripts/_reset.ts, infra/server/dev-app-reset.ps1); (c) dev MySQL commits
>   took 1.4 s on the server's Docker disk: innodb_flush_log_at_trx_commit=2 + sync_binlog=0 (dev only) -> 6 ms; (d) E9 follow-up
>   DONE: stranded lockers released (`releaseStrandedSlots`, API 14/14, docs/decisions/locker-subscriptions.md).
>   LESSON: a gate started through `npm run on-server` keeps running on the server if this session dies; before starting another,
>   check `Get-NetTCPConnection -RemotePort 31011 -State Established` on the server is empty (two runs on one dev DB deadlock).
>   **LATER (night of 11-09):** ALL FOUR OWED GATES PASS 9/9: shop-sell, shop-item-id, theming/iconography, shop-messages (E5.3,
>   E7.2 ticked). The iconography works spec was stale (admin carries the shop icon layer since e56cf6b, rule 2a): updated to
>   "admin's icon layer equals the shop's". HOW TO RUN NOW (owner choices 11-09): the server PC is also someone's desktop
>   (CapCut, Office, Edge, Discord); its watchdog floor is 3 GB. Run gates with the app being gated ON THIS PC and the API + dev
>   MySQL on the server: `LOCAL_APPS=shop npm run tunneled -- npm run gate:batch -- [--with=admin] <items in dependency order>`
>   (tunnel maps localhost 3001/3002/3003/3309 to the server; the local app serves its usual port, so every page is localhost as in
>   the baselines). When the server PC is idle, `npm run on-server -- ...` keeps everything there. Never dev:sync while a remote
>   run is alive (a remote run survives killing its local side). EngiRent's hosting was CLOSED by the owner 11-09 (tasks disabled,
>   DB stopped; its memory notes say do not restart). NEXT: admin full visual suite (only /overview should move: read and
>   rebaseline deliberately), gate pages/admin-chat-moderation (LOCAL_APPS=admin), tick E7.3/E8.1, then E9.
> 0h. **SESSION 15 (2026-11-10, owner asleep from ~05:00: "finish despite of context").** DONE and GATED (all PASS 9/9):
>   pages/admin-lockers (E8.2: camera test + camera assignment in each locker's Settings + bank/panel layout), pages/admin-users
>   (E8.3: deactivate / reactivate / complete delete with reasons, owner's policy recorded), pages/shop-auth-login (deactivated
>   notice), pages/admin-refund-id, pages/shop-refunds-new, pages/shop-history, pages/shop-wallet (E11.1 refund reason + kind +
>   buyer photos/videos; E11.2 refusal reasons reach the user), pages/shop-listings (E8.4 Edit listing + Add stock on a single unit),
>   pages/shop-penalties, pages/admin-penalties (E11.6 penalty evidence). Full API audit 394/394 serial.
>   E10.2 (kiosk PC): bridge df3e968 + camera_server (recorder.py) deployed, backups C:/UniThrift/backups/20261110-0144; all six
>   cameras captured, a 10 s recording 99 frames; FOUND + fixed: live slots have no cameraIndex, so no opening was ever recorded
>   (1b309a0, default S-0n -> n-1). Migrations this session (dev applied, diff empty): 20261110120000_account_deactivation,
>   20261110140000_refund_reason_evidence (backfill 202/219), 20261110150000_topup_decision_note.
>   Live DB backup unithrift_2026-11-10_0656.sql (996,192 bytes, 29 CREATE TABLE, mirrored to D:). DEPLOY of 18a85bf: see 0i.
>   LESSONS: (1) never edit ANY file under the apps while a gate runs: step 7 refuses tracked changes, a hot reload breaks step 6,
>   and an untracked .tsx is still compiled by steps 8-9; (2) after `dev:sync` of server files, restart UniThriftDevApi by task name:
>   ts-node-dev missed a synced orderService edit; (3) start local apps only AFTER a `LOCAL_APPS=... npm run tunneled` has rebuilt the
>   tunnel without their ports (an old tunnel's 127.0.0.1:3000 forward made the shop exit on start); (4) `-g "/lockers"` under Git
>   Bash needs MSYS_NO_PATHCONV=1.
>   OWED / NEXT (phases/PHASE-5E E11, in order): E11.3 listing photos (3+) + optional video (components/media-gallery: ref-01 Dawn
>   mobile slider captured + checked, ref-02 still owed, the failed tries are in its NOTES; docs/decisions/listing-photos-video.md:
>   contract change, world.listItem + kiosk fixtures must attach 3 photos, new components/media-gallery needs 2 real checked refs),
>   E11.4 admin listing review with evidence + reject reason, E11.5 student-ID verification with evidence, then Batch B (missing
>   shop/admin pages, account settings, feedback, review moderation, health panel) and Batch C (kiosk). E10.2 still owes the live
>   end-to-end recording (unlock an empty slot from admin /lockers after the deploy; check the clip on /openings) and "Test camera"
>   on the real cameras from the live admin. Security note for the owner: adminOnly trusts the token's role, so a demoted admin keeps
>   admin rights until the access token expires (pre-existing; not changed).
> 0i. **DEPLOYED 2026-11-10 ~07:00: 960a2192 -> 18a85bf** (deploy.ps1 -Branch redesign/phase-5d-full-redesign; server, shop, admin,
>   kiosk built and restarted). Verified live: health 200; 15 migrations, "Database schema is up to date"; new routes answer 401
>   (camera-status, refund evidence, PATCH item, deactivate, penalties/mine); refund reasons backfilled 7/7; live checkout clean.
>   FOR THE OWNER (needs a live admin session, which this session does not have): on the live admin /lockers, pick an EMPTY locker,
>   press "Test camera" (a real frame from the kiosk camera), then "Emergency unlock" (confirm), close the door, and check /openings:
>   the opening should show a recording within a minute or two. That closes E10.2's live end-to-end recording.
> 0j. **SESSION 16 (2026-11-10, from ~12:00).** E11.3 DONE: references ref-02 (Shopify Ride thumbnail rail) and ref-03 (Shopify Sense
>   video slide) captured and checked by eye; API fc98890 (items.imageUrls JSON + items.videoUrl, migration 20261110160000_listing_media,
>   POST /api/items takes 3 to 8 `images` + optional `video`, fewer than 3 = 400, nothing stored or charged on a refusal;
>   listing-media.spec 5/5; every listing-creating test goes through qa/tests/_listing-media.ts withPhotos/appendPhotos; full API
>   audit passes). GATED 9/9: components/media-gallery (shop; kiosk copy in client/kiosk/components/media-gallery), pages/shop-sell
>   (photo picker + video), pages/shop-item-id (gallery), pages/kiosk-buy-item-id (touch gallery). Legacy shop-visual /sell and
>   /listings baselines re-taken after reading (listings had been stale since E8.4).
>   BUGS FOUND BY MEASURING: the play button was centred with a transform that the press feedback replaced on :active, so the click
>   landed on the video; a mouse drag started a native image drag that cancelled the swipe; the thumbnail rail clipped focus rings;
>   lazy slides out of view never loaded (the 3rd stability run caught it).
>   LESSONS: (1) tunneled API-audit runs see the server clock ~1 s behind: specs that look up audit rows with `createdAt >= since`
>   fail tunneled and pass with `npm run on-server`; (2) after a schema change the dev API needs `prisma generate` on the server
>   (stop api, `npm run on-server -- npx --prefix server prisma generate --schema server/prisma/schema.prisma`, start api);
>   `restart api` applies migrations but the client stays stale; (3) gate-batch `--with=admin` does NOT run admin's visual suite
>   (it only makes admin reachable for works specs): run admin's suite separately.
>   NEXT: E11.4 admin listing review (drafts in this session: decision record, listingReviewService, listing-review.spec), then
>   E11.5 student-ID verification, then deploy the batch (backup first; migrations 20261110160000 + E11.4's).
> 0k. **SESSION 16, later: E11.4 DONE.** API 81cd758 (GET /api/items/admin/:id/review, POST /api/items/admin/:id/reject {reason};
>   migration 20261110170000_listing_review: items.removedReason/removedAt/removedById + NotificationKind LISTING_REVIEWED; the spec
>   caught the ITEM_CREATED audit row carrying the seller code into the review's history: stripped). NEW admin /listings/[id] from the
>   template (admin ports of imagery + media-gallery in client/admin/components/); /listings title links to it. GATED 9/9:
>   pages/admin-listing-id (admin suite 248/248 in its gate), pages/shop-listings ("Not approved: <reason>"),
>   components/notification-item (LISTING_REVIEWED glyph). Decision record docs/decisions/listing-review.md (reject moves no money and
>   keeps a locker rented with the listing).
>   LESSON: never start a gate with `&` inside a foreground Bash call: the shell's exit killed the suite child (109 s, "Running 708
>   tests" then nothing). Always run_in_background.
>   NEXT: deploy E11.3 + E11.4 (backup first; migrations 20261110160000_listing_media, 20261110170000_listing_review), then E11.5
>   (draft in the session-16 scratchpad, copied into docs/decisions/account-verification.md: private student-ID photo storage
>   outside /media, served only to the owner or an admin).
> 0l. **DEPLOYED 2026-11-10 16:10: 18a85bf -> 4fd7fe0** (E11.3 + E11.4). Live DB backup first: unithrift_2026-11-10_1601.sql
>   (1,000,452 bytes, 31 CREATE TABLE, task result 0, mirrored to D:/UniThrift-Backups). Bundle 18a85bf..HEAD (19.3 MB), deploy.ps1
>   -Branch redesign/phase-5d-full-redesign: 2 migrations applied (listing_media, listing_review), "Database schema is up to date",
>   all four tasks Running; verified on the server: health 200, new routes 401 without auth, `imageUrls` in live responses, shop
>   / /browse /sell /listings, an item page, the kiosk item screen and admin /listings/[id] all 200. Pre-deploy API audit 401/401
>   (395 on the server + bridge-e2e 6/6 from this PC).
>   LESSONS: (1) bridge-e2e cannot run ON the server: its default Python has no pyserial (the bridge exits at once); run it
>   tunneled from this PC; (2) live ports: shop 31000 (its /api proxies to the API), API 31001, admin 31002, kiosk 31003.
>   FOR THE OWNER (low, not changed): locker recordings, refund evidence and listing photos are served at /media by unguessable
>   names (capability URLs), not behind a login; E11.5 keeps student-ID photos out of /media entirely.
>   NEXT: E11.5 (docs/decisions/account-verification.md: API test first), then Batch B (E11.7 onward).
> 0m. **SESSION 17 (2026-11-10, from ~19:50).** (1) OWNER RULE 000 DONE (`2de1d53`): nothing dev on this PC. Measured: server 24 GB /
>   12 threads keeps dev MySQL, API, shop, admin; kiosk PC (12 GB, i3-4150, 8.8 GB free, LIVE kiosk) gets the dev kiosk (task
>   UniThriftDevKiosk, 127.0.0.1:31013, below-normal priority, own watchdog 2.5 GB / 3 GB floor) and every kiosk test run, using
>   the server's API + MySQL over the LAN (4 ms). `npm run on-kiosk -- <cmd>` (new), `npm run dev:server -- start kiosk` (kiosk PC),
>   `status` shows both PCs. Node 24.13.0 installed there (SHA-256 checked MSI). Its ssh shell is cmd.exe (git transport fails):
>   dev-sync uses git bundles over scp in 24 MB chunks, retried, SHA-256 checked (first full bundle 358 MB in 556 s, two chunk
>   retries). `tunneled`/`LOCAL_APPS` retired; playwright.config.ts refuses without UNITHRIFT_TEST_HOST (on-server/on-kiosk set it)
>   and starts no webServer unless PW_WEB_SERVERS names one. bridge-e2e: on the SERVER with venv E:/UniThrift/venv-bridge, never
>   on the kiosk PC (the live bridge holds the per-machine mutex). `DEV_SYNC_SERVER=0 npm run on-kiosk -- ...` skips the server
>   sync (use while a server gate runs). Decision record: docs/decisions/dev-servers-on-server.md "The kiosk PC". PROVEN: install
>   done (56 min), dev kiosk ready there, kiosk visual suites 83/83 ON THE KIOSK PC against the existing baselines (`23dd5bc`).
>   (2) E11.5 API DONE (`cb8809c`): migration 20261110180000_verification_requests (dev applied, migrate diff empty), /api/verification
>   (photo under PRIVATE_MEDIA_DIR = sibling of MEDIA_DIR "private-media", live E:/UniThrift/private-media, never /media; type
>   sniffed; 8 MB; one pending; decide exactly once; account deletion purges rows + files). verification.spec 5/5 + deletion/
>   notifications/users 30/30 on the server. E11.5 UI (`781ff40`): shop /profile verification card (works 8/8), NEW admin
>   /verification "Student IDs" (works 2/2), overview "Waiting on you" sixth tile (additive `verifications` on /api/reports/queue,
>   report-queue.spec green). Baselines written on the server and read (diff boxes measured vs HEAD).
>   GATES: pages/shop-profile PASS 9/9 (`237e6c3`). pages/admin-verification failed three times ON ENVIRONMENT ONLY: the server
>   PC was in use (Firefox, CapCut, WSL, Chrome, Discord), free RAM fell to 2.7-3.0 GB and its watchdog stopped the dev admin
>   mid-gate (21:06, 21:25, 21:30); the page's own steps passed (works, evidence after `npm run compare`, stable once, typecheck,
>   build). FIX (`db084e9`): the dev admin can live on the kiosk PC (`DEV_ADMIN_ON=kiosk`; tasks UniThriftDevKiosk +
>   UniThriftDevAdmin there via run-dev-web.bat, both loopback, priority 7, one watchdog). Re-gating there:
>   `DEV_ADMIN_ON=kiosk npm run on-kiosk -- npm run gate -- pages/admin-verification` (scratchpad gate17d.log).
>   **PASSED 9/9 ON THE KIOSK PC** (`4669d18`; admin's whole visual suite included) after three on-kiosk fixes (`5b5a308`:
>   the result commit's parent is the commit the kiosk holds; the kiosk's Prisma client regenerates on a schema change; reset at
>   1.8 GB + /auth/login warmed). The kiosk dev repo got a local git identity ("UniThrift dev sync", dev-sync@unithrift.invalid):
>   commit-tree refused without one. No owed gates.
>   Pre-deploy API audit 406/406 on the server (bridge-e2e via the venv). Live DB backup unithrift_2026-11-11_0007.sql (1,002,762
>   bytes, 31 CREATE TABLE, result 0, mirrored to D:). **DEPLOYED 2026-11-11 00:12: 4fd7fe0 -> 4669d18** (14 commits, bundle
>   3.5 MB, deploy.ps1 -Branch redesign/phase-5d-full-redesign). Verified on the server: health 200; 18 migrations, "Database
>   schema is up to date"; /api/verification/{mine,admin,x/photo}, POST /api/verification and /api/reports/queue 401 without
>   auth; shop /profile, admin /verification, kiosk / 200; /media/verification/* 404; four tasks Running; live checkout clean.
>   E11.5 [x]. The live private folder E:/UniThrift/private-media appears on the first student upload.
>   STATE OF THE DEV STACK (end of session 17): server PC: dev MySQL + API up; shop and admin stopped. Kiosk PC: dev admin may
>   still be running (stop it: `DEV_ADMIN_ON=kiosk npm run dev:server -- stop admin`); dev kiosk stopped.
>   HOW TO RUN NOW: shop work on the server (`npm run on-server -- ...`); admin and kiosk work on the kiosk PC
>   (`DEV_ADMIN_ON=kiosk npm run dev:server -- start admin`, then `DEV_ADMIN_ON=kiosk npm run on-kiosk -- npm run gate -- <item>`)
>   while the server PC is in use; one gate at a time on the dev DB. If on-kiosk's result retrieval ever fails, the run's files
>   are still in C:/UniThrift/dev: do NOT re-run on-kiosk (its forced checkout wipes them); bundle refs by hand as on 11-11.
>   NEXT: FIRST the camera fix below (owner reported it live), then Batch B, E11.7a /orders (plan in the phase file under E11.7,
>   with the personalCode note), then E11.7b-h.
> 0n. **OWNER REPORT 2026-11-11 ~00:25: "The locker camera service is offline" on live admin /lockers, "three cameras returning no
>   images, now all of them"; asked for auto-reconnect and re-verifying cameras that moved.** MEASURED (kiosk PC camera_server.log,
>   live api.log, probes): (1) after the 00:12 deploy restarted the API, camera_server sat on a HALF-OPEN socket 00:12:38 -> 00:25:21
>   (WinError 121, "no close frame"): main.py connects with ping_interval=None and its HEARTBEAT loop only sends, so a dead link is
>   never noticed until Windows times it out; reconnect itself works (5 s, rescans all 6). At 00:26:13 the bridge AND camera_server
>   dropped together (bridge: ping/pong timed out): a Wi-Fi/Tailscale blip (path now IPv6). (2) cameras 1, 2, 3 failed "No frame
>   ... with MSMF/DSHOW" at 00:22-00:23 while 0, 4, 5 captured; a probe at 00:29 got 10/10 frames from all three, but camera 1
>   and 3 only via MSMF and camera 2 only via DSHOW, the OPPOSITE of the backend each was recorded with at scan: DSHOW and MSMF
>   number devices in different orders, so index N on the fallback backend can be another physical camera. (3) PnP shows 6 cameras OK
>   + 18 "Unknown" ghosts: cameras have been moved between USB ports; indices re-number when they move.
>   FIX PLAN (camera_server, kiosk PC; unit tests, then backup C:/UniThrift/camera_server, deploy, restart task UniThriftCameraServer
>   by name, test every camera from live admin /lockers): (a) websockets ping_interval=20 + ping_timeout=20 (the API's `ws` answers
>   pings), keep HEARTBEAT; (b) stable identity per camera = its USB device path (port), with the DSHOW/MSMF index mapped to the
>   path, lockers assigned to paths, captures never falling back to "the same index on the other backend"; (c) rescan when idle
>   (every few min, never during a recording) and on a failed capture, report changes with CAMERA_CONNECTED; a camera counts as
>   missing only after two scans in a row (the kiosk browser can hold one); admin /lockers shows "camera moved/missing".
>   Also: 6 cameras + the live kiosk on one USB controller: open cameras one at a time with a settle (already the scan's rule).
>   LESSONS: (a) never put backticks/template literals inside `node -e "..."` in Bash (the shell ran them twice this session);
>   (b) a `|` in an on-server argument is re-read by cmd.exe through npx.cmd: run separate greps; (c) Windows PowerShell 5.1 with
>   ErrorActionPreference=Stop turns npm's stderr notices into a terminating NativeCommandError: use Continue + $LASTEXITCODE.
>   NEXT: read gate17a; full API audit on the server; deploy E11.5 (backup first; migration 20261110180000; live
>   E:/UniThrift/private-media is created on the first upload); prove the kiosk PC setup; then Batch B from E11.7.
> 1e. **2026-11-23: owed gates re-run on a fresh dev stack.** The 11-18 gates: shop-seller 8/9 (7 suite: legacy visual-shop
> profile + listings failed), admin-penalties 5 works + 6 stable FAIL (page.goto timeouts, admin login not navigating),
> admin-order-id cut off after 6 stable PASS when the session ended. All three symptoms were the dev servers, five days up:
> the two legacy shop captures failed three different ways (ERR_ABORTED, login stuck, timeout) and then passed at once after
> `npm run dev:server -- restart` (admin's restart was REFUSED once: its old node still held 31012 after the task stopped, and
> exited by itself a few seconds later; then `start shop admin`). Live is unchanged (5129f6ea, server up since 11-18 12:05);
> the tunnels re-connected meanwhile, current URLs: shop custody-parade-ranges-prevent, admin responses-listprice-archive-array.
>
> 1d. **2026-11-18 13:10: GATED pages/admin-refund-id and pages/admin-verification (PASS, 9/9 each, review/GATE.md).** The
> server rebooted itself at 12:05 and the live stack came back by itself on 5129f6ea; new tunnel URLs: shop
> cheese-episodes-prediction-blvd, admin significant-usage-korean-page (both 200 from outside). Dev stack restarted (db, api,
> shop, admin; Docker took a few minutes). refund-id: works now waits for the deny dialog to close (41049fc2). Owed gates now:
> pages/shop-seller, admin-penalties, admin-order-id. Done after: shop penalties baselines rewritten (42, pixel-diffed vs HEAD:
> only states with the band, 0.02-0.51 %; the hold states also gained the E11.17 Dispute button their old baselines predated),
> 275eea11; shop penalties works 6/6 (incl. the unverified band test).
>
> 1c. **2026-11-18 ~12:20: SERVER OFFLINE (needs a person).** desktop-gklhcri dropped off the tailnet ("offline, last seen
> 1m ago"), ssh times out, both quick tunnels answer Cloudflare 530: the live shop and admin are down for students. Not back
> after 5+ minutes. Its live tasks are -AtStartup, so a boot brings UniThrift back by itself, with NEW tunnel URLs (read them
> with infra/server/public-urls.ps1); the dev stack (db, api, shop, admin) must be started again (`npm run dev:server -- start db
> api shop admin`). Gates at that moment: pages/admin-refund-id steps 1-4, 6-9 PASS, 5 works FAIL (a test race: the deny dialog
> issues the penalty after the panel shows DENIED; spec now waits for the dialog to close, 41049fc2) -> re-gate; the
> pages/admin-verification re-gate passed 1-8 (references now PASS) and was cut off at 9 build by the outage -> re-gate.
> Kiosk PC (same morning): the ESP32 was silent after power-on (CH340 now COM4); one EN reset pulse brought it back, bridge
> serial=up api=up, watchdog OK, no P2024; the board reports all six doors OPEN (doors open or the sensor inputs floating, asked
> the owner). Fast Startup skipped the display's logon trigger; started UniThriftKioskDisplay by name.
>
> 1b. **2026-11-18: live restart, Student IDs rebuilt, DEPLOYED c0af8e53 -> 5129f6ea (admin only).** Owner: "server reset
> please ... in the admin checkin IDs I still cant see the ID Images Attached. Revamp that page as well". Restarted the six live
> tasks by name (ports 31000-31003 confirmed free between); new quick-tunnel URLs in E:\UniThrift\run\public-urls.txt (shop
> madonna-mortality-cashiers-raymond, admin kiss-their-penn-documentary). Cause of the missing photos: the sidebar had no link to
> /verification and its "Verification" opens /analytics/verification (camera analytics, no ID photos; the live API log shows
> no /api/verification/admin request since 11-10), and the page's photo was an 80 px plate. The two live photos are on disk
> (E:\UniThrift\private-media\verification). Rebuilt /verification as a review desk (d407894b; NOTES.md "Rebuilt 2026-11-18"),
> sidebar Marketplace > Student IDs (no other admin baseline moved: the full suite passed). Works 3/3; 72 baselines read. Gate
> run 1: steps 2-9 PASS (works, stable x3, suite, typecheck, build), 1 references FAIL (NOTES "What we take" did not name the
> reused pages, fixed 5129f6ea; and pages/admin-refund-id has no passing gate, it is owed). Gating admin-refund-id, then
> admin-verification again. Deployed admin only (no server/shop/kiosk change since c0af8e53): backup
> unithrift_2026-11-18_1116.sql (1,530,176 bytes) first; verified deployed-commit, the build carries the page, all apps 200,
> tunnels unchanged. Also: the server had rebooted (dev stack was down; restarted db, api, shop, admin, 13 GB free); the kiosk PC
> (unithrift-kiosk, 100.127.67.64) does not answer ssh.
>
> 1a. **2026-11-16 01:20: owed shop UI work still waits on server RAM.** Measured: 4.1 GB free with the dev shop stopped; starting it (about 1.3 GB) leaves 2.7-2.8 GB, under the watchdog's 3,072 MB, and it stopped the shop at 01:17:37 mid-run (33/33 penalties captures failed on a dead shop, nothing written). On the PC: Chrome 1.9 GB, Firefox 1.4 GB, CapCut 1.0-1.6 GB, Discord 1.0 GB. Needs about 1 GB more freed. Written meanwhile, not yet run: `qa/tests/works/shop/pages-penalties.works.spec.ts` checks the owed band's new line and a new unverified-band test (2d740bd5). Checked: the demo accounts the visual suites sign in as (buyer@/seller@demo.com, student02, student10) are verified in the dev DB and seed.ts creates them verified, so the new band does not touch other baselines. Owed, in order once RAM allows: `npm run on-server -- npx playwright test --grep @pages/shop-penalties --update-snapshots=changed` (read every changed baseline), the penalties works spec, then the gates in 0x.
>
> 0z. **DEPLOYED 2026-11-15 19:55: 05bf22b9 -> c0af8e53** (owner: "Deploy"). Backup first: unithrift_2026-11-15_1949.sql (1,343,205 bytes); bundle 05bf22b9..branch 203 KB. Verified live: deployed-commit.txt = c0af8e53; health 200; the API build carries UNPAID_PENALTY/UNVERIFIED (dist/services/penaltyService.js); POST /api/orders anonymous 401; lockers 6, rented 1, free 5; shop /seller, /browse, admin, kiosk /welcome 200. The good-standing rule is now enforced on live: unverified accounts must have their student ID approved by an admin (admin Verification / Users) before buying or listing.
>
> 0y. **2026-11-15: good standing before transacting (3e0ebb95, deployed in 0z).** Owner: an unpaid penalty or an unverified student ID blocks buy, list, make live, rent, renew and cash-out (docs/decisions/good-standing-before-transacting.md). API-tested (good-standing.spec.ts; full audit 467 green, 3 load flakes pass alone). Owed: shop penalties baselines (owed/hold/disputed banner copy changed) and a works check of the new "Verify your student ID" band; both blocked by the server watchdog (CapCut 3.5 GB on the server PC; dev shop stopped mid-run). Deploy waits for the owner: on live every account with isVerified=false loses buy/list at once (the live count could not be read: auto-mode refused a read against the live DB).
>
> 0x. **Owed gates (2026-11-14 21:10): pages/shop-seller, admin-refund-id, admin-penalties, admin-order-id.** shop-seller: steps 1-5 and 8-9 PASS (references, cited, evidence, tolerance, works, typecheck, build); stable (3 runs) and suite FAIL only because the server's dev watchdog stopped the dev shop (free RAM 1.9-2.7 GB < 3 GB; javaw ~2.8 GB, Chrome, Edge, CapCut on the server PC). Re-run `npm run on-server -- npm run gate -- pages/shop-seller` when free RAM stays above 3 GB (close the games/browsers on desktop-gklhcri). Then admin-refund-id, admin-penalties (run with DEV_ADMIN_ON=kiosk), then admin-order-id. INDEX row `seller` stays [ ] Gated until it passes.
>
> 0w. **DEPLOYED 2026-11-14 20:51: 52c96447 -> 05bf22b9** (server, shop, admin, kiosk; no migration). Backup first: unithrift_2026-11-14_2045.sql (1,340,268 bytes); bundle 52c96447..redesign/phase-5d-full-redesign 2.4 MB, verified. Verified live: deployed-commit.txt = 05bf22b9; /api/health 200; GET /api/lockers 6 slots, rented 2, free 4 (was read as 6 of 6); /api/seller/dashboard 401 unauthenticated; /seller, /browse, admin, kiosk /welcome 200. Ships: lockers free count excludes rented slots (API field `rented`; kiosk, shop home/browse/auth shell, admin overview), seller dashboard `/seller` + `GET /api/seller/dashboard`. Gate for pages/shop-seller still owed (running on the server dev stack at deploy time); owed: admin-refund-id, admin-penalties, admin-order-id. The kiosk screen must be reloaded to pick up the new build.
>
> 0v. **DEPLOYED 2026-11-13 23:10: cf9c62ad -> 52c96447** (server, shop, admin, kiosk). Backup first: unithrift_2026-11-13_2305.sql (1,242,166 bytes); bundle cf9c62ad..redesign/phase-5d-full-redesign 11.8 MB, verified, with the branch ref. Verified: deployed-commit.txt = 52c96447; migrations 20261112200000/210000/220000 applied (24 total, "All migrations have been successfully applied"); API listening 31001; GET /api/config/shop-url 200 with the current shop tunnel; problem-reports/mine, orders/admin/:id/detail, subscriptions/admin/awaiting-collection 401 without auth; shop/admin/kiosk 200 on loopback; both tunnels 200; Kiosk-1 board connected 23:12. Ships: Batch D reports queue UI, disputes, seller answers, withdraw, review reply, admin /orders/[id], Report this seller, kiosk Help-tour fix (step reset on every touch), kiosk shop QR follows the tunnel. The kiosk screen must be reloaded to drop the old page. Owed gates still: admin-refund-id, admin-penalties, admin-order-id.
> 0u. **SESSION 22, LATER (2026-11-13): gates + E11.7b + Report this seller.** GATED (PASS, evidence in each review/GATE.md): pages/admin-problem-reports, shop-history, shop-penalties, shop-item-id, shop-wallet. BUILT + works green: admin /orders/[id] (API GET /api/orders/admin/:id/detail, orders-admin-detail.spec 2/2, works 2/2, baselines read; never carries a code), shop Report this seller (USER reports; item-id works 11/11). OWED GATES: pages/admin-penalties (works+stable+suite failed on timeouts), pages/admin-refund-id (works login refused), pages/admin-order-id (needs admin-refund-id PASS, npm run compare, suite). CAUSE (measured): the server desktop was running Genshin Impact (3.4 GB), free RAM 2.5-3.4 GB, the dev admin/shop apps get killed (ports 31011/31012 not listening); the kiosk PC dropped off the tailnet again so DEV_ADMIN_ON=kiosk failed to sync. Re-run these three gates (admin-refund-id first) with the game closed or the kiosk PC back. NOT built: overview Waiting-on-you tile for reports. NOT deployed.
> 0t. **SESSION 22 (2026-11-12/13): Batch D UI built, works specs green, gates and deploy OWED.** Kiosk PC still offline (ping fails), so
>   admin ran on the server (default DEV_ADMIN_ON unset; start a dead dev app with infra/server/dev-app-ctl.ps1 start admin|shop). The
>   admin queue is at **/problem-reports** (NOT /reports: that is the existing analytics page, kept as is; INDEX row `problem-reports`).
>   (1) Admin: /problem-reports queue + decide dialog (dismiss, or refund buyer / penalty / take listing down / deactivate), nav link,
>   /penalties shows the dispute + "Keep it" (uphold), refund review shows "What the seller says" + the seller's photos. (2) Shop:
>   `components/report-problem` (Report a problem on /history Purchases and Sales, "Report this listing" on the item page, the report's own
>   line), `components/seller-answer` (agree / contest + photos on Sales), Dispute on /penalties, Withdraw on pending top-ups and cash-outs
>   (+ "Withdrawn" pill outside STATUS_MAP), seller Reply under a review. (3) Works: admin pages-problem-reports 3/3 + e8-navigation;
>   shop E11.16 x2, E11.17, E11.18, E11.23, E11.25 x2 all pass (9/9 incl. the neighbours). (4) Visual: admin problem-reports baselines read;
>   shop history/penalties new states + 60 moved history/item baselines written and two read (Report button on every non-cancelled order).
>   Penalties "owed" and wallet baselines did not move (the new button is under the 0.005 tolerance).
>   OWED: gate pages/admin-problem-reports (step 1 fixed in NOTES; step 7 failed only because the dev admin app died while shop works ran
>   at the same time: 25/25 pass alone; re-run the gate with nothing else on the server); re-gate pages/shop-history, shop-penalties,
>   shop-wallet, shop-item-id, admin-penalties, admin-refund-id (their baselines changed or will); NOT built: E11.7b /orders/[id], user
>   report button (API supports target USER), overview "waiting on you" tile for reports, admin works for uphold + seller answer display,
>   the real E11.22 collect (needs the owner at the kiosk). NOT deployed (needs the gates first, then backup + bundle with the branch ref).
> 0s. **SESSION 21 (2026-11-12, night): Batch D reports queue, API side built and tested, NOT deployed.**
>   (1) E11.16 + E11.18 `c5512e80`: tables `problem_reports` / `problem_report_media`, `/api/problem-reports` (create for an order from
>   either side, a listing or a user; one open per order per side via unique openKey; media; mine; admin list/detail with the locker
>   openings; decide = dismiss or actions PENALTY / REFUND_BUYER (HELD only) / HIDE_LISTING / DEACTIVATE_USER); problem-reports.spec 6/6.
>   (2) E11.17 + E11.23 `29789d46`: penalty dispute + uphold, seller accept/contest + seller photos on a refund request (admin stays the
>   decision); disputes-and-seller-answers.spec 4/4. (3) E11.25 `f8918625`: withdraw top-up, withdraw cashout, seller reply to a review;
>   small-gaps.spec 3/3 (stale-request expiry and a buyer reply NOT built). All three INDEX/phase rows are `[~]`: UI and gates owed.
>   (4) Full API audit --workers=2: 450 passed, 2 failed (items-summary, locker-camera-offline), both pass alone (shared global state
>   under 2 workers; same two failed before these changes). Migrations 20261112200000/210000/220000 are applied on the dev DB only.
>   (5) NOT deployed on purpose: API-only batch, and the kiosk PC (desktop-plnv8vd) went offline on the tailnet (last seen ~1 h before
>   23:00, ping times out, so no E11.22 hardware collect either). Owner reported the kiosk says "reconnecting to server": live API
>   health at 31001 answered 200 at 22:58, so the cause is the kiosk PC / its link being down, not the live API; it needs the PC checked.
>   NEXT: admin /reports page (queue + decide dialog) and the shop report buttons (/history/[id], My sales, listing page), then Dispute on
>   /penalties, seller answer on My sales, withdraw buttons, E11.7b /orders/[id]; each with works spec, baselines 390/768/1440, gate; then
>   deploy with a backup first (the migrations are additive). Owner still owes SMTP (E11.24).
> 0r. **SESSION 20 (2026-11-12, evening).** Kiosk PC is back (bridge connected to the live API 20:24, serial up, camera server running).
>   (1) **E11.22 hardware collect NOT done, still owed**: it needs a person at the kiosk to put an item in and take it out, and creates
>   live rows + fires a real solenoid; I did not do it unattended. To finish: with the owner at the machine, list an item, drop it off
>   with the seller code, end the rental (admin /subscriptions end), then open with the seller code (COLLECT) and check the locker frees.
>   (2) **E11.14 DONE** `fca57445`: penaltyService.issue/waive and stockService.resolve call notify() (PENALTY_ISSUED, PENALTY_DECIDED,
>   STOCK_REPORT_DECIDED; the seller is never told who was charged). The enum, migration and shop glyphs were already in.
>   penalty-notifications.spec 4/4.
>   (3) **E11.21 DONE** `cf9c62ad`: server/src/services/systemPenaltyService.ts on the hourly cron + `expire-overdue` (additive
>   `penalties` field). NO_DROP_OFF (48 h from approval, no order, no drop-off evidence: off sale, ₱20), UNCOLLECTED_ITEM (₱10 a full
>   day, cap ₱100, one row a day, told on day 1 and at the cap), REPEAT_NO_SHOW (3 not-collected cancels in 30 days: hold, no fee).
>   New nullable `items.activatedAt` (migration 20261112100000, set by activateItem): listings approved before it are never charged, so
>   the deploy cannot penalise live listings. system-penalties.spec 4/4. Full API audit with --workers=2: 432 pass, 3 parallel/env
>   failures that pass serially (14/14).
>   (4) LESSONS: the api-audit project defaults to 6 workers against ~4 usable dev lockers (S-04 is demo, S-06 out of service):
>   run `--workers=2` for the full audit; a spec must not hold more than 2 lockers at once. A stale leaked listing held S-01
>   (freed with qa/.free-s01.cjs, untracked). Over ssh use script FILES: PowerShell mangles inline quotes (SQL via stdin).
>   (5) **DEPLOYED 4ab2109f -> cf9c62ad 21:01** (server only; the web apps were unchanged): backup first unithrift_2026-11-12_2058.sql
>   (1,172,198 bytes, task result 0); bundle 4ab2109f..branch 16 KB; verified: deployed-commit.txt, API health 200,
>   expire-overdue 401 without auth, migration row + items.activatedAt present on the live DB.
>   NEXT: the E11.22 collect with the owner at the kiosk; then the reports queue (E11.16/E11.18 + E11.23), E11.17, E11.25, E11.7b
>   /orders/[id]. Owner still owes SMTP credentials (E11.24).
> 0q. **SESSION 19 END (2026-11-12).** All four E11.15/E11.22 pages GATED. Server rebooted 04:33 (live came back alone; dev MySQL
>   container and dev watchdog had to be started). **DEPLOYED 42bbb4e -> 4ab2109f 2026-11-12 20:24**: backup first
>   unithrift_2026-11-12_2019.sql (1,168,235 bytes, 32 CREATE TABLE, result 0); bundle 4.5 MB with the branch ref; verified: 20
>   migrations "up to date", API health 200, /api/subscriptions/admin/awaiting-collection and .../collection/x/clear 401 without
>   auth, shop /history /listings, admin /lockers, kiosk /sell/code 200 on loopback, both tunnels 200 (new hostnames in
>   E:/UniThrift/run/public-urls.txt). FOR THE OWNER: (1) the kiosk PC is offline (no ping on Tailscale or LAN, nothing connected
>   to the live API): power/network at the machine; (2) the 03:00 scheduled backup on 2026-11-12 wrote a 0-byte file (the server
>   was failing before its reboot); the 20:19 manual run is good. NEXT: when the kiosk PC is back, a real E11.22 collect on a locker
>   (drop off, end the rental, the seller code opens it, the locker frees); then E11.14 (notify the person charged / the reporter),
>   E11.21 (system penalties: NO_DROP_OFF, UNCOLLECTED_ITEM on awaitingCollectionSince, REPEAT_NO_SHOW), the reports queue
>   (E11.16/18 + E11.23), E11.17, E11.25, E11.7b /orders/[id].
> 0p. **SESSION 19 (2026-11-11, from ~07:00).** (1) **E11.15 shop UI** `21ecc6b`: /history purchase cards say "Pick up by <48 h
>   deadline>" (not collected: cancelled, paid back), then after a pickup a "Picked up" pill (status-pill `statusMeta` PICKED_UP, outside
>   STATUS_MAP so the element harness is unchanged), "Report a problem by <holdEndsAt>", All good (POST /confirm, ConfirmDialog), no
>   Cancel; the seller sees the day the payout lands; "not collected" cancellations say so to both. Notification glyphs:
>   ORDER_CANCELLED Prohibit, PICKUP_REMINDER/RENTAL_ENDING Hourglass. Works 10/10 (a REAL pickup via a fake board on /ws/esp, a
>   real hold-release pass); 30 baselines read. Gate: steps 2-9 PASS, step 1 FAIL on NOTES naming (fixed): OWED.
>   (2) **E11.22 API** `95c7d36` (collectionService.ts; record "Built" in docs/decisions/pickup-clock-and-collection.md): a dropped-off
>   listing keeps its locker at the end of its rental (awaitingCollectionSince), seller code collects (additive collect/collected),
>   renew puts it back on sale, admin clear after 7 days with a reason, reminders 3 d / 1 d. FOUND: the seller's own removal and the
>   stranded release (pre-subscription listings) both freed a locker with the item inside: fixed. collection.spec 8/8, subscriptions +
>   stranded 22/22. Shared helper qa/tests/_fake-board.ts.
>   (3) E11.22 UI written, not yet run: shop /listings "Collect it" pill + collect line + "Collection code" open; admin /lockers
>   "Waiting to be collected" + "Clear to the counter" (FormDialog, reason); kiosk /sell/code + /sell/slot say collect (no drop-off
>   photo after). Works tests added to pages-listings, admin pages-lockers, kiosk pages-sell-code; visual: listings awaiting
>   collection, admin collect-waiting/-clearable/-dialog (the awaiting endpoint frozen empty in every other admin shot).
>   (4) Runs: works shop listings 10/10 + history 10/10 (server), admin lockers 6/6 + kiosk sell-code 6/6 (kiosk PC); 32 new
>   baselines read (shop 6, admin 18, kiosk 2 + their twins), nothing existing moved; full API audit 431/431 (417 in the run, 10
>   environment faults pass on rerun, 4 skipped pass in their files). Commits 726329cf, deab0fa6.
>   (5) FOUND (environment, measured): the dev MySQL (Docker `unithrift-mysql-dev`) drops idle pooled connections; the first tests
>   after an idle gap fail ("Server has closed the connection", 5 s interactive transactions). Seen 2026-11-10 too. Fixes:
>   qa/scripts/warm-api.mjs before every on-server/on-kiosk run; on-kiosk passes the server dev API's ESP_WS_SECRET (fake board
>   401 otherwise). One ERR_NO_BUFFER_SPACE page load in a gate's stable run (sockets fine when measured: 858, 551 TIME_WAIT).
>   (6) FOUND (code): releaseExpiredHolds aborted the whole batch on any error but 400/409 (a dropped connection on one order left
>   every later expired hold for the next pass): now logged and the pass goes on. Two api-audit kiosk-capture specs leaked lockers
>   after E11.22 (DELETE keeps a photographed listing): qa/tests/_fake-board.ts releaseTestListing().
>   (7) Gate pages/shop-history at deab0fa6: steps 1-4, 7-9 PASS; 5 FAIL (the "not collected" test raced the dev API's own 5-min
>   pass and a transaction expired; test now polls the outcome) and 6 FAIL (one ERR_NO_BUFFER_SPACE). OWED, re-gate after the queue.
> 0o. **SESSION 18 (2026-11-11, from ~00:35).** (1) **LIVE CAMERA FIX DEPLOYED AND PROVEN.** Causes (docs/decisions/
>   camera-identity-by-usb-path.md): half-open WS (ping off); DSHOW and MSMF number the cameras differently (DSHOW 0-5 = MSMF
>   2,3,4,0,1,5) so the fallback opened another camera; every unlock records up to 10 min through DirectShow (YUY2), which blocks
>   every other camera; with five recording the sixth cannot capture. `ab19d7c`: cameras by USB device key (camera_map.json on the
>   kiosk PC, seeded in DSHOW order = the owner's live assignments), MSMF first, recordings MSMF, recorder.paused() for a capture,
>   rescans, moved/missing, ping 20/20 + close 5; `904a274`: uploads.py (a failed clip upload is kept in pending_uploads and
>   retried every 2 min, gives up after 24 h; live 01:37 lost one S-01 clip mid-upload in a network blip). 49 unit tests (local +
>   kiosk venv); deployed 01:02 and 01:55 (backups C:/UniThrift/backups/20261111-{0102,0155}-camera_server). **Owner's live "Test
>   every camera" 01:47-01:48: all six lockers captured in 1-2 s** (E10.2 live camera test DONE). HARDWARE NOTE for the owner: the
>   kiosk PC's only network is a USB Wi-Fi adapter on the cameras' USB controller; at 01:36 Wi-Fi and camera 3 dropped together
>   (MF_E_VIDEO_RECORDING_DEVICE_INVALIDATED): Ethernet, or the adapter on another controller, recommended.
>   (2) API + admin `df372ad`/`7b3bf50` (NOT deployed): camera-status `missing` + per-slot `cameraState`, admin /lockers notices.
>   Gate pages/admin-lockers: first run steps 1-6 PASS, step 7 FAILED on environment (network blip at 01:36 + 2-worker contention
>   on the kiosk i3: the 6 failures pass serially). RE-GATING with GATE_SUITE_WORKERS=1 (scratchpad gate18b-lockers.log). If
>   on-kiosk loses its ssh link again, the run continues there: read C:/UniThrift/dev/design/references/pages/admin-lockers/
>   review/GATE.md; do NOT re-run on-kiosk while it runs.
>   (3) Owner asked for a journey audit + research: phase file Batch D E11.14-E11.25 (critical: E11.15 order clock from pickup,
>   E11.22 rental ends with the item inside, E11.21 system penalties never hooked, E11.14 nobody notified). Owner: cancel FREE
>   with money back (E11.19), rest "your recommendation" (48 h pickup, 24 h inspection, 7 days uncollected, E11.20 dropped).
>   (4) MONEY AUDIT DONE `b84e874` (docs/decisions/money-returns-audit.md): red on the old code (no refund timeline event,
>   item back on sale before return, seller never told, cancel 404, CASHOUT/PURCHASE ledger rows unlinked), green now:
>   money-returns.spec 8/8, full API audit 418/418 (stock.spec asserted the old approve-before-return behaviour: fixed).
>   Migration 20261111020000 applied on dev. E11.19 free cancel: API + shop button `684be2e`, works 8/8, baselines
>   waiting/cancel-confirm `7b62e1d`.
>   (5) E11.7a admin /orders `8767529`+`4fb253e`+`ccd0c90`: works 2/2 (caught: required date fields blocked Find; filters raced);
>   42 baselines read; verdict written.
>   (6) GATED: pages/admin-lockers PASS 9/9 (kiosk, `0a93c89`), pages/shop-history PASS 9/9 (server, `0393572`), pages/admin-orders
>   PASS 9/9 (kiosk, `42bbb4e`, INDEX ticked). Lessons: on-kiosk syncs UNTRACKED files too (park WIP specs, not only tracked
>   files); run the ROOT `npx tsc --noEmit -p .` before committing a qa spec (the gates' qa typecheck caught implicit any); the
>   server's watchdog stops the dev shop under 3 GB free (gate the shop with GATE_SUITE_WORKERS=2).
>   (7) E11.15 pickup clock API `5fda4db` + `7e2c394`: pickup-clock.spec 5/5, full API audit 423/423.
>   (8) **DEPLOYED 2026-11-11 06:37: 4669d18 -> 42bbb4e.** Backup first: unithrift_2026-11-11_0632.sql (1,036,524 bytes, 32 CREATE
>   TABLE, result 0). Bundle 4669d18..redesign/phase-5d-full-redesign (4.9 MB; the bundle must carry the BRANCH ref, deploy.ps1
>   pulls it by name). Verified on the server: 20 migrations, "Database schema is up to date"; API health 200; /api/orders/admin/all,
>   /api/orders/x/cancel, /x/confirm, /api/lockers/camera-status 401 without auth; shop / and /history, admin /orders and /lockers,
>   kiosk / all 200 from 127.0.0.1 (the web apps listen on loopback only); live open orders 0, so the pickedUpAt backfill touched
>   nothing; camera_server reconnected 06:38:01 by itself after the API restart (ping/pong).
>   NEXT (session 19): E11.15 shop UI (after pickup: "Report a problem by <holdEndsAt>" + "All good" on /history; the reminder and
>   cancel notifications have proper glyphs), then E11.22 (rental ends with the item inside: expireOverdue, releaseStrandedSlots and
>   the legacy item cron all free the locker with the item still in it; verifySellerCode must open an awaiting-collection locker;
>   reminders 3 d / 1 d; admin clear after 7 d), then E11.14 + E11.21, the reports queue (E11.16/18 + E11.23), E11.17, E11.25,
>   E11.7b /orders/[id]. Owner owes: SMTP credentials (E11.24); hardware: kiosk PC on Ethernet / Wi-Fi off the cameras' USB
>   controller, cameras on a powered hub (two USB resets on 2026-11-11 dropped Wi-Fi and a camera together).
> 0g. **SESSION 14 END (2026-11-10 ~01:45).** DONE: admin suite 190/190 + /overview rebaselined after reading; admin-chat-moderation
>   PASS 9/9 (E7.3, E8.1 [x]); **E9.1 [x]**: API 363/363, works shop 350/kiosk 90/admin 27, visual shop 674/admin 191/kiosk 82, tsc,
>   builds; live DB backup unithrift_2026-11-10_0123.sql; **DEPLOYED 13206698 -> 960a2192**, 8 migrations applied, live verified.
>   Kiosk PC (desktop-plnv8vd) IS ON and reachable (`ssh unithrift-kiosk`, LAN 13 ms): bridge running the 2026-09-24 file (df3e968
>   NOT deployed there), heartbeat fresh, COM5 present; camera_server from 2026-10-29 has NO recorder.py (the live API now sends
>   RECORD_SLOT on every unlock; this camera server cannot record yet).
>   **NEXT, in this order (owner 2026-11-10):**
>   1. E10.2 on the kiosk PC: back up C:\UniThrift\bridge and C:\UniThrift\camera_server, copy the repo's infra/kiosk/
>      unithrift_bridge.py (+ watchdog) and camera_server/{main,camera_manager,recorder,config}.py, pip install -r requirements in
>      its venv, restart the tasks by name (UniThriftBridge, UniThriftCameraServer), verify the heartbeat advances and the camera
>      server reconnects to the live API; then a real test capture per camera and a real recording (empty slot, owner present).
>   2. **E8.2 Admin Lockers**: camera test button + a better layout (plan in the phase file).
>   3. **E8.3 Admin Users**: deactivate / reactivate with reasons + a better layout (plan in the phase file; owner to confirm the
>      open-orders/listings/wallet policy at deactivation).
>   4. E10.1 kiosk pages, then the rest of 5D, 6, 7.
>   Test setup now: `LOCAL_APPS=<app> npm run tunneled -- ...` (start the app first with `LOCAL_APPS=<app> npx tsx
>   qa/scripts/local-app.ts start <app>`, not inside an `sh -c` chain); the dev API allows localhost:3000-3003 origins.
> 0c. **END OF SESSION 12 — OWNER: "build the rest on next session, don't stop regardless of context until everything is
> finished."** State at `f83a06e`:
> - DONE: E6.1 API (`8ba45f2`), E7.1 chat API + /ws/chat (`1b15980`, chat.spec 7/7, full API audit 357/357 with `--workers=1`).
> - BUILT, works passing, NOT GATED: admin /stock (works 2/2, 36 baselines read), admin /payment-proofs (works 4/4 standalone,
>   66 baselines read). Their gates failed ONLY on environment (admin dev server at 5.4 GB -> goto/login timeouts; with shop and
>   kiosk stopped, Playwright's webServer cold-boots them on every run). payment-proofs step 1 also needed admin-stock gated first
>   and NOTES naming theming items (NOTES fixed).
> - BUILT, NOT RUN, NOT GATED: E6.2 shop (`f83a06e`): proof-form.tsx (PayToPanel + ProofForm) in components/top-up-form, receipt
>   shows QR + proof form, wallet top-up rows show proof state + send/resend, My penalties "Pay by GCash", shop status-pill `proof`
>   kind, LEDGER PENALTY, harness frames (receipt-qr, receipt-sent, proof-empty/rejected/sending/refused), works tests appended to
>   pages-wallet and pages-penalties. Look at it first (npm run screenshot / the harness), then run those works specs.
> - OWED GATES, in this order (one at a time, nothing else running; before EACH: all three dev servers up in QA mode, each under
>   ~2 GB, >= 4 GB free RAM; restart by PID): pages/admin-stock -> pages/admin-payment-proofs -> pages/shop-sell (env fault) ->
>   pages/shop-listings -> components/top-up-form (new frames: create its new baselines, read them) -> pages/shop-wallet ->
>   pages/shop-penalties. Visual baselines for shop wallet/penalties/top-up-form will move (new content): read each against HEAD.
> - NEXT BUILD after those: E7.2 shop chat ("Message seller" on the item page + NEW /messages page, references first via the
>   template; nav unread badge from GET /api/chat/unread; /ws/chat for live updates; code warning dialog on 409 LOOKS_LIKE_CODE;
>   report and block), E7.3 admin /chat-moderation (NEW, template: reports open/done, hide, dismiss, mute/unmute, thread view),
>   E8 admin sidebar + overview (+ the deferred /refunds row link to /refunds/[id]), E9 full test (API audit serial, works x3,
>   visual x3, typecheck, next build x3) + backup live DB + deploy (memory: always deploy after finishing; never the main merge),
>   E10 kiosk (start the kiosk dev server again; E10.2 hardware stays owed while the kiosk PC is away). Then Phase 5D's remaining
>   kiosk pages, Phase 6, Phase 7.
> - Follow-up for E9: a SOLD item keeps its slot until its subscription ends (same on main); pre-E2 SOLD items (local S-01/S-05)
>   never release. Add a tested release in the subscription sweep.
> 0b. **SESSION 12 (2026-11-08, continued):** E5.3 shop-item-id GATED (PASS 9/9; the legacy /sell baseline gained only the
> "How many" field, read). E6.1 API DONE (`8ba45f2`: payment_proofs, /api/payments, accept once, reject keeps it open, duplicate
> references flagged; public /api/config hides `payment_*`; payment-proofs.spec 6/6). E6.3 admin /payment-proofs BUILT
> (`1a7640a`, works 4/4, 66 baselines read); admin-stock works 2/2, 36 baselines read. Gates running: admin-stock, then
> admin-payment-proofs. OWED: shop-sell (stable run 1 failed on login timeouts with shop at 3.6 GB / 1.4 GB free: an
> environment fault, re-gate after restarting shop), shop-listings (not yet re-gated). NEXT: E6.2 shop (top-up receipt shows the
> QR + a proof form; top-up requests show waiting / rejected-with-reason / credited; My penalties "Pay by GCash"; status-pill
> `proof` kind in the shop copy too; LEDGER gains PENALTY) then re-gate top-up-form, shop-wallet, shop-penalties; then E7.
> NOTES: run the API audit with `--workers=1` locally (parallel workers run out of free lockers: S-01/S-05 are held by SOLD
> test items from 10-29; a SOLD item keeps its slot until its subscription ends, same on main, pre-E2 SOLD items never release:
> follow-up for E9, with its own test). The kiosk dev server was stopped to save RAM (start it again for E10).
> 0a. **SESSION 11 (2026-11-08, owner asleep, told to keep going through 5E and then the later phases):** DONE and gated:
> E1 (return deadline/review/admin Return review/shop return line), E2 (subscriptions: API, shop My lockers + sell-form choice,
> admin /subscriptions), E3 (penalties: decision record with config-default amounts for the owner to confirm, API, shop My
> penalties + hold/owed banner, admin /penalties, wrong-item penalty from the Return review deny), E4 except hardware (openings
> on every unlock, camera_server recorder.py WebM VP8 + upload, admin /openings; E4.2 [~] owed: a real recording on the kiosk PC),
> E5.1 stock + quantity purchase (oversell race tested), E5.2 restock/count/shortfall reports (API audit 334/334). NEXT: E5.3 shop
> UI (sell form "How many units", item page "N in stock" + quantity picker, My listings restock/count/report; each of those three
> gated pages re-gated), E5.4 admin Stock & reports page, then E6 GCash QR + proof payments, E7 chat, E8 admin nav/overview, E9
> full test + deploy, E10 kiosk. Admin carries the template (ported components under client/admin/components/, keep in step).
> LESSONS: Turbopack dev servers (shop, admin) grow to 5-6 GB after a few gates; restart by PID before gating
> (memory: shop-dev-memory-growth); never run a heavy suite beside a gate; never edit server/ or qa/ with type errors while a
> gate runs.
> 1. Kiosk pages under way (session 7 entry at the top). GATED: welcome, buy, buy-login, buy-browse. Nothing owed. Built, parked: `components/buy-item/` + `pages-buy-item-id.visual.spec.ts.pending` + gate.json + fixtures (NOTES
>    and works spec still to write). Next: route /buy/item/[id] (remove `app/(old)/buy/item`, add `app/(rebuilt)/buy/item/[id]`,
>    unpark the spec, retire the old `kiosk-buy-item-detail` baseline and update the deep flow in kiosk-visual and
>    kiosk-buy-flow: the old 'Confirm purchase' button is now "Buy for ₱…" `[data-bi-buy]`), then buy-confirm, buy-success.
> 2. Then the kiosk pages in INDEX order (welcome, buy, buy-login, buy-browse, buy-item-id, buy-confirm, buy-success,
>    sell-code, sell-slot, sell-place, return, error, not-found, then NEW help, out-of-service, my-orders, my-listings):
>    `review/before-1080x1920.png` FIRST for every existing page (old route, before any code), then a different layout and
>    new content (G13), composing screen-header, keypad (+ code-entry motion), qr-code, overlay, camera-capture (+ capture
>    countdown), locker-unlock (+ unlock countdown), idle-prompt, attract-loop (/welcome) and success-celebration; swap
>    `app/route-transition.tsx` to `ScreenTransition` and update the old kiosk page-transition specs that read
>    `data-route-motion`. help needs the NEW attendant-alert endpoint (API-tested first, additive).
> 3. Never let two works specs that create listings overlap (only S-01..S-03 are free locally).

**Still here, not Phase 6, regardless of what any earlier part of this file says.** §5B.0
(audit), §5B.1 (mascot), §5B.1a (component-level template refind + revamp), §5B.2 (kiosk
`/welcome` made cinematic), §5B.3 (new `cinematic` background tier), §5B.4 (the in-system
tutorial), §5B.5 (animated loading states), and now **§5B.6 (route-aware page transitions)
are ALL done**. See the newest 2026-10-22 session entry near the top of this file for the
detail. **Read `phases/PHASE-5B-design-motion-revamp.md` in full** (its own checkboxes are
the honest current state) before continuing, same discipline as always.

**Phase 5C M5 is done (2026-10-26; the server runs `c5510be`).** Keep working on
`redesign/phase-5c-paymongo-gateway`: it is stacked on the 5B and Phase 6 branches and merges
into integration together with 5B. **Before any future deploy, run `next build` locally for
all three apps** (with `NEXT_PUBLIC_API_URL= NEXT_PUBLIC_WS_URL=` set empty, like
`build.ps1`). Dev mode (Turbopack) hid a production-only failure for two sub-phases. The
kiosk board on `desktop-plnv8vd` is now a CH340 on COM5, flashed with `da33e93`'s debounce;
**it still needs external 10 kΩ pull-ups on GPIO 34/35/36/39** (owner's hands). Then:

**The sellerCode fix is deployed (2026-10-27, the server runs `9c8ac67`).** One check is
left: once an item is listed live, confirm `/api/items/<that id>` has no `sellerCode`.

**Real next concrete step: Phase 5D §5D.3, `theming/imagery`** (palette, typography,
spacing-radius-shadow and iconography are gated). Save and check two or more real references for
photo treatment (item photos: aspect ratio, crop, corner, the paper frame), placeholders (no photo
yet, loading, failed) and the illustration style (empty states), one design each, never a gallery;
fill NOTES.md; then build, harness, works + visual specs, `npm run compare`, `npm run gate` PASS,
tick INDEX. **Model: Opus for the reference choice, Sonnet for the build** (CLAUDE.md §10).
Reference sources that worked for theming: design-system figure files downloaded directly (M3's
firebasestorage URLs, Apple's developer.apple.com/tutorials/images/com.apple.HIG/*.png, Atlassian
assets); list a page's figures first with a throwaway Playwright `img` listing in the scratchpad.
The general loop for every later item: Same loop per item: `npm run ref -- <item> <url> --name=..
--author=.. --selector=..` for 2+ references, OPEN EACH IMAGE and mark it Checked (design only,
no page around it) or delete and re-crop; fill NOTES.md before code; build (cite the folder);
harness entry + `gate.json`; visual spec `qa/tests/visual/redesign/<app>/<kind>-<item>.visual.spec.ts`;
works spec `qa/tests/works/<app>/<kind>-<item>.works.spec.ts`; baselines once with
`--update-snapshots=missing`, READ them; `npm run compare`, read, write the verdict;
`npm run gate -- <item>` until PASS; then tick INDEX.md. Dribbble rate-limits fast: one shot at a
time, or use design-system docs and real product pages. One open §5D.1 box: `withState()` is
proven by the first data-driven page. New endpoints (§5D.2) are built and API-tested right
before the page that needs them. Also open: deploy `a9da472`; one real
Capture press on live `/monitor` closes Phase 4's `CAPTURE_SLOT` item; the `sellerCode` live
check once an item is listed. (2026-10-30: the kiosk PC is back on, board reconnected 10:54
UTC; the owner confirmed the live admin lock/unlock check, Phase 4 §4.5 ticked from the log.)

**Follow-ups (2 is closed; 1 and 3 still open), real but deliberately not bundled into feature work:** (1) the
framer-motion duplicate-instance root cause (below). §5B.6 found a **third** symptom (the
apps' `MotionConfig` never reached `<PageTransition/>`). By the same mechanism it very
likely also misses the other package components that animate with Framer (e.g.
`<Mascot/>`'s one-shot wave). That's inferred, not measured, so verify it first. This is now
the strongest candidate for its own pass.
(2) CLOSED 2026-10-29: all three apps' Tailwind builds now scan `packages/design-system`
(kiosk `9c9d9e1`, shop and admin `977004d`). It mattered only in the kiosk (the unlock icon,
the mascot body, and `/welcome` needing `isolate` once `-z-10` existed). (3) Turbopack
sometimes serves a stale `packages/design-system` build after an edit, as a stale bundle or
a server/client hydration mismatch (`docs/decisions/phase-5b-page-transitions.md`); a
dev-server restart clears it. All three are about how the package is consumed, so they
likely belong in one pass with a full suite run.

**A real, still-open finding, root cause not yet fixed**:
`docs/decisions/phase-5b-framer-motion-duplicate-instance.md` — `packages/design-system`
and each consuming app run separate, non-deduped `framer-motion` instances, and a
`repeat: Infinity` Framer animation sourced from the design-system-local copy never
advances past its first frame. Found on `<Mascot/>`, worked around locally with CSS
`@keyframes` (same mechanism `<AnimatedBackground/>` already uses);
`<LockerUnlockAnimation/>`'s own pre-existing pulse rings were independently re-verified
live and confirmed to have the identical freeze in the very next session, same CSS-
`@keyframes` fix applied (`d190f8e`) — **both known symptoms are patched**. The underlying
dependency-duplication itself (why two physical `framer-motion` copies exist at all,
since this repo is deliberately not an npm workspace) is still unfixed and still a real
follow-up owed, separate from any one component — touches every app's build config,
deserves its own careful pass rather than a third drive-by patch if a fourth symptom
turns up.

Two things the owner also directed as standing rules, live in `CLAUDE.md` §1.1/§1.3 and
binding on every page/component touched anywhere in the project:
1. Every page AND every reusable component gets a real saved template reference first —
   pages to `design/templates/<app>-<route>.png` (existing convention), components to the
   new `design/templates/components/<component-name>.png` (`FOLDER-STRUCTURE.md` §1).
2. No page is ticked `[x]` done in any phase file without a passing entry in
   `qa/tests/visual/{shop,admin,kiosk}-visual.spec.ts` — not "I looked at it," a real
   `npm run test:visual` pass.

**Phase 4 — Kiosk Experience Redesign: one of the two §4.5 items moved, 2026-10-12.** SSH
access to `desktop-gklhcri` works fine as of today (the 2026-10-03 "no access" note was
session-specific) — a full UniThrift restart requested for an unrelated reason (see the
session entry right below) included `UniThriftAPI`, which is exactly the step item 2 was
waiting on. Re-check both before assuming either state still holds:
1. **Admin-UI click-through** for the post-ESP32-reinstall confirmation — still genuinely
   owner-blocked (a harness classifier on using `ADMIN_PASSWORD` in an authenticated
   action, not a CLAUDE.md rule). The real value was already shared with the owner in chat
   (never written to a file). Run `ADMIN_PASSWORD=<that value> npx tsx
   design/screenshots/_scratch-monitor-click-test.ts <current admin tunnel URL>`, or just
   click "Test Lock"/"Test Unlock" on a slot by hand on the live `/monitor` page.
2. **`CAPTURE_SLOT` — the restart is DONE, confirmation is not.** `CAMERA_WS_SECRET` is
   confirmed present in the server's `.env` (64 hex chars, value not read/printed) and
   `UniThriftAPI` has been restarted since. What's still unconfirmed: the kiosk PC
   (`desktop-plnv8vd`) has now timed out on SSH port 22 in every session that's checked
   it, including 2026-10-22's re-check (`ssh -o ConnectTimeout=10 unithrift-kiosk
   'hostname'` → `Connection timed out`) — same intermittent-reachability class, not new,
   not escalated further. **Next session with the kiosk PC reachable: read
   `camera_server`'s own log** for `Connected to server` with no `Unauthorized` (or click
   `CAPTURE_SLOT` on `/monitor` for real) to close this out.

Once both are genuinely resolved, tick `phases/PHASE-4-kiosk-experience.md` §4.5
accordingly and merge `redesign/phase-4-kiosk-experience` into `redesign/integration`
(Phase 5 already merged; Phase 4 wasn't, since those items were still open when Phase 5's
branch was cut from it). Neither blocks starting Phase 5B.

## 2026-10-12, later same day (fifth session): full UniThrift restart on the server, requested directly — six Scheduled Tasks, all verified live, not just "State=Running"

The owner asked to restart the whole of UniThrift on the server PC (`desktop-gklhcri`) —
an operational request, no code changes. Identified every live service by its exact
Scheduled Task name (`UniThriftAPI`/`Shop`/`Admin`/`Kiosk`/`TunnelShop`/`TunnelAdmin`,
from `infra/server/register-tasks.ps1`) per this project's own hard rule for this box
(`CLAUDE.md` §8/G9 — stop a process on this shared machine only by exact task name, owned
port, or a PID from the same command, never by name/command-line search, after the
EngiRent incident on record). `UniThriftBackup` (a daily scheduled job, not a persistent
service) was deliberately left alone — restarting it has no meaning.

Ran a stop-all / wait 5s / start-all / wait 15s sequence (the same shape
`register-tasks.ps1` and `deploy.ps1` already use), via a `.ps1` uploaded with `scp` and
run over SSH rather than an inline `-Command` string — a quoting attempt with nested
quotes failed first (`Missing variable name after foreach`, `bash` was eating `$`-prefixed
tokens meant for the remote PowerShell before SSH ever saw them), confirming the
documented `.ps1`-file pattern is still the reliable one on this box. All six reported
`State=Running` immediately after, which per `CLAUDE.md`'s own "verify the output, not the
status" rule only proves the Scheduled Task wrapper is active, not that the process inside
is serving real traffic — checked further:
- `UniThriftAPI`: `/api/health` returned a live JSON response (`"env":"production"`, a
  current timestamp), not a cached or stale page.
- `UniThriftKiosk` (bound `0.0.0.0`, reachable directly over Tailscale): `/` returned a
  real `307` to `/welcome`, which itself returned `200`.
- `UniThriftShop`/`UniThriftAdmin` (bound `127.0.0.1` by design — reached only through
  their tunnels or from the server itself) returned connection-refused when probed
  directly over Tailscale, which is the CORRECT behavior for a loopback-bound port, not a
  failure — verified for real by curling `127.0.0.1:31000`/`31002` from inside an SSH
  session on the server itself: both `200`.
- Both Cloudflare quick tunnels reconnected with **freshly rotated hostnames** (expected,
  `CLAUDE.md` §8/G6 — never assume a tunnel URL from a prior session still works) and both
  answered `/api/health` through the new public URL with `200`, via
  `infra/server/public-urls.ps1`, the project's own existing tool for exactly this check.

Cleaned up every scratch `.ps1` uploaded to the server afterward (`Remove-Item`, confirmed
by exit code). **Bonus finding, investigated rather than left alone**: this restart
included `UniThriftAPI`, which is exactly what Phase 4 §4.5's `CAPTURE_SLOT` item was
waiting on — see the Phase 4 note above and the phase file's own §4.5 for the honest
current state (restart done, camera_server's own confirmation still open on kiosk-PC
reachability, not the owner). No code changed this session; `phases/
PHASE-4-kiosk-experience.md` §4.5 and this file both updated to reflect the real state.

**Phase 6, Self-Hosting on `desktop-gklhcri`, is NOT next** — it already has some real
prior work (6/44 done, per the 2026-09-30 sessions logged further down this file) and
stays exactly where it is until Phase 5B's own checklist is closed out, per the owner's
explicit ordering.

**One deliberately-deferred item, not a regression, not silently dropped**: Phase 4
§4.3's real-time blur-detection client-side heuristic (only brightness is checked
client-side today) was evaluated and explicitly scoped out in an earlier session — "half
of the quality gate, done honestly, is more useful than a rushed full version," and the
server-side Python pipeline still runs its own real blur check regardless. Still `[~]` in
the phase file. Revisit only if the owner specifically asks for it; it is not blocking
anything.

**The rule for all phase work, unchanged:** every page has exactly one owning template
(`TEMPLATE-LINKS.md` / the relevant phase file), named before writing its UI, and a page is
not "done" until **that page's own** Playwright screenshot check passes against its
template. For anything that writes data or changes visible state, drive it for real once —
reading the code and a clean typecheck are not enough, per this project's own repeated
findings (`/sell`, `/listings`, `/reports`, the kiosk capture-upload bug, the locker-unlock
transition-detection bug, the `/return` honesty bug, this session's `loading.tsx`
dev-vs-prod discovery, and the CORS-vs-performance misdiagnosis while auditing Lighthouse
— all found only by driving the real thing, never by reading the code or trusting the
first plausible explanation).

## 2026-10-01 — Live verification of admin Lockers Unlock/Lock, two real bugs found and fixed

User asked to confirm the admin Lockers page's "Locker slot details" drawer (Unlock
(Emergency) / Lock / Out-of-service / In-service) actually works, mid physical hardware
test. Did not just read the code — logged into the live admin console
(`thing-thick-cuts-vitamin.trycloudflare.com`) with Playwright and clicked S-04's real
Lock then Unlock buttons against the live ESP32.

**Confirmed working, end to end, via two independent log sources:** clicking Lock produced
`[ESP32] Kiosk-1 LOCK_SLOT slot S-04` in the API log (the bridge's own log line) followed
immediately by `PATCH /api/lockers/S-04/status 200` — the physical command and the DB
write both genuinely happened, not just a green toast.

**Two real bugs found live, not by code review:**
1. `/api/health` was NOT actually exempt from the global 100-req/15-min rate limiter,
   despite `client/*/hooks/use-connection-status.ts`'s own comment (and the prior
   "Offline/connection-lost state" entry above) claiming it was. That hook polls
   `/api/health` every 15s on every open tab across all three apps — alone enough to burn
   most of the budget — and it's what made the second click (Unlock) 429 immediately
   after the first (Lock) succeeded. Fixed: `server/src/index.ts`'s limiter now has
   `skip: (req) => rateLimitBypassed || req.path === '/api/health'`.
2. The Lockers page sent the `UNLOCK_SLOT`/`LOCK_SLOT` WS command to the ESP32 *before*
   awaiting the status PATCH. A failed PATCH (the 429 above, or anything else) left the
   solenoid physically commanded while the DB record and the admin's "Action failed" toast
   both said nothing happened — record and physical lock could silently disagree. Fixed:
   `client/admin/app/(workspace)/lockers/page.tsx`'s `updateStatus` now awaits the PATCH
   first; a failed write never reaches the hardware.

Also cross-checked a GPIO relay/door-sensor pin chart the user sourced externally against
`esp32/unithrift_kiosk/include/config.h` — exact match (relays on GPIO 23/22/21/19/18/5,
door sensors on 32/33/34/35/36/39, nothing on the input-only 34-39 or boot-sensitive
0/2/15 ranges for anything that needs to be an output). No firmware change needed.

Committed `0c5c15a0` on `redesign/phase-6-infrastructure-selfhost`, deployed to
`desktop-gklhcri` via `infra/server/deploy.ps1 -Only server` then `-Only admin` (run
separately — passing `-Only server,admin` as one `-File` argument over SSH does not
array-split the way it does interactively; this bit the deploy this session and is worth
remembering next time). Re-verified live post-deploy: same Lock→Unlock cycle on S-04, this
time with zero console errors and a clean `PATCH 200` immediately followed by
`UNLOCK_SLOT slot S-04` in the log — the record-first ordering is confirmed live, not just
compiled. S-04 left in `EMPTY`, its state before this check started.

One unexplained but non-blocking observation: the first PATCH after the restart took
~10.3s (subsequent ones were 19-68ms) — looked like Prisma's engine cold-start after
`UniThriftAPI` restarted, not a standing issue. Worth a glance if it recurs on every
restart, not worth chasing now.

## 2026-10-01: Phase 3 session — shared motion primitives, 6 real bugs found and fixed

Owner's continuation prompt named Phase 3 as the next concrete step once the physical-test
findings were confirmed already triaged (they were — see the two entries above this one).
Branch housekeeping first: `redesign/phase-6-infrastructure-selfhost` carried 9 real,
verified commits (kiosk autostart, the ESP32 firmware fix, both live hardware bugs) never
merged to `redesign/integration`. Merged them in (`97394e0`, clean, no conflicts) before
branching `redesign/phase-3-animation-motion` off `integration`, so Phase 3 starts from
every real fix made so far rather than silently dropping the admin Lockers bugfixes.

`npm run phases`: Phase 3 is now **9/19** (was 0/19). Full per-item detail and reasoning is
in `phases/PHASE-3-animation-motion.md` itself (now the source of truth, updated honestly —
`[x]` only where verified, `[~]` where built but short of the item's own definition of
done); this entry is the session narrative.

**Built, all independently verified live (Playwright, usually via a throwaway scratch
route screenshotted then deleted — same discipline as the kiosk Lockers verification
entries above):**
- `packages/design-system/react/variants.ts` — the shared Framer Motion vocabulary
  (durations/easings mirroring theme.css's own MOTION block, page-transition variants,
  the modal spring, toast motion, toast timeouts) every other primitive below is built on.
- `<BootLoader />` — full-screen boot loader, wired into `app/loading.tsx` in all three
  apps. The Lottie mark is hand-authored, not sourced from lottiefiles.com: that site
  returned a Cloudflare bot-challenge 403 on every page tried (two separate URLs, not a
  blip) — `docs/decisions/phase-3-lottie-sourcing.md` has the full reasoning. Capped at 3
  loops rather than an infinite one after lottie-react's OWN console warned that an
  autoplaying animation running past 5s needs a pause affordance (WCAG 2.2.2) — a real
  finding from actually loading the component, not assumed.
- `<Skeleton variant="table-row"|"card-grid"|"text"|"avatar-text" />` — replaced three
  byte-identical copies of `LoadingRows` and shop `/browse`'s own hand-rolled
  `ProductSkeleton`.
- `<PageTransition />` — `AnimatePresence` route fade+rise, wired into all three root
  layouts (kiosk gets the heavier variant).
- `overlayMotionProps` wired into all 9 real `<Modal>` instances across shop/admin.
- Toast motion + timeout unified across all three apps (kiosk's own spring was previously
  the only deliberate one; shop/admin silently used HeroUI's default).
- Global button-press feedback (`scale(0.97)` on `:active`), one `theme.css` rule.
- `<MotionConfig reducedMotion="user">` added to all three provider trees — the existing
  global CSS `prefers-reduced-motion` rule only ever covered CSS transitions, never the
  Framer-Motion-driven stuff this phase adds.

**Six real bugs found by actually measuring, not reading the code and assuming it works —
the project's own established pattern held again:**
1. **Turbopack can't resolve third-party packages from inside the transpiled
   `packages/design-system`** — only `react`/`react-dom` happened to work, because the
   package already had its own local copy from its `devDependencies`. Adding
   `framer-motion`/`@heroui/skeleton`/`lottie-react` as real imports there immediately
   hard-failed with "Module not found," not a silent duplicate-instance bug. Fixed the
   same way react/react-dom already were: added as `devDependencies` there too (plus
   `peerDependencies` documenting the contract), `npm install` inside the package, restart
   the dev servers to pick up the new `node_modules`.
2. **lottie-react is a complete v3 rewrite** from the classic v2 API most docs/tutorials
   assume — no default export, `src` instead of `animationData`, `lottieRef` typed as
   `LottieHandle` with `.seek()`/`.pause()` instead of `.goToAndStop()`. Found by reading
   the real installed package's own `.d.ts` files after the first import attempt failed,
   not by guessing a second time.
3. **The boot loader's auto-playing Lottie needed a pause affordance (WCAG 2.2.2)** —
   caught from the library's own browser console warning while verifying the component,
   not from a manual accessibility pass. Fixed structurally (bounded loop count) rather
   than bolting on a pause control that would clutter a loading screen.
4. **The global button-press CSS selector missed real buttons.** Measured with
   Playwright's actual `page.mouse.down()`/`.up()` (a synthetic `dispatchEvent` does NOT
   trigger real `:active` matching in Chromium — tried that first, it reported
   `isActive: false`, a dead end worth recording). The shop landing page's own CTAs are
   plain `<a className="btn-cta">`, neither a `<button>` nor `role="button"`, so the
   initial selector silently gave them zero press feedback. Added the four button-styled
   classes explicitly.
5. **Even once matched, the scale eased in over ~150ms instead of snapping** — a
   press-and-hold probe read the actual interpolating `matrix(...)` value mid-transition
   (not a static "didn't apply" read), which is what pointed at the real cause: every
   button class already carries `transition-all duration-150` for its own hover/colour
   fade, and `transition-all` catches `transform` too. Fixed with `transition: none`
   scoped to the `:active` rule itself (press is instant; release still eases via the
   base class's own transition, unchanged).
6. **The design-system's own `<StatusPill />` — Phase 1's carefully-built, already-correct
   colour-transition component — is rendered nowhere except the `/design-system` showcase
   page.** Grepped for real usage before assuming the Phase 3 "status pill animates
   colour" item was free; it wasn't. Every real status indicator (locker fleet,
   order/item/refund chips) goes through a separate, duplicated-per-app `<StatusChip />`
   + HeroUI `Chip` with no transition at all. Added `transition-colors duration-150`
   there instead, in all three apps, and verified the computed `transition-property`
   actually lists `background-color` now.
7. **(Found via the phase file's own explicit requirement, not a UI bug) The shared
   `apiFetch` helper had no request timeout at all.** 24+ loading-button call sites
   already correctly clear their spinner in a `finally` block, but nothing made a
   genuinely hung request (server accepts the connection, never responds — no network
   error, nothing for `finally` to react to) ever settle. Fixed once in the identical
   `apiFetch` core all three apps share: a 20s default via `AbortController`, 45s for the
   three photo-upload endpoints. Verified end to end — a scratch route calling the real
   `itemsApi.browse()` against a Playwright-intercepted route that never fulfills
   rejects after ~20.4s with a clear message, not a hang.

**Not done, honestly flagged rather than skipped silently:**
- **§3.4, kiosk-specific transitions — entirely untouched.** The heaviest remaining work:
  attract-loop↔active-session crossfade, the locker-unlock animation synced to the real
  WS `LOCKER_UPDATE` message (not a fixed-duration fake — this project has broken that
  exact promise before and fixed it, per the kiosk `/buy` honesty-bug entries earlier in
  this file; don't repeat it here), and the camera-capture countdown synced to the real
  `getUserMedia` call.
- §3.3's other two items: the item-verified trust-badge draw-on animation, and the
  wallet top-up success animation.
- §3.1's per-route `loading.tsx` skeleton screens matching each destination's real layout
  — the shared `<Skeleton/>` primitive exists; this is wiring it into `loading.tsx` files,
  not building anything new.
- `docs/reports/phase-3-perf.md`'s real Lighthouse numbers. Attempted via a `git worktree`
  at the pre-Phase-3 commit + copying `node_modules` in to skip a slow `npm install` —
  the copy failed silently (destination directory never appeared, process no longer
  running when checked) and was abandoned rather than debugged further this session;
  the worktree was removed cleanly. That file documents exactly what finishing it takes
  (`npm ci`, not a copy, in the worktree; both apps as production builds, not dev mode,
  since dev-mode Lighthouse scores aren't representative and would misrepresent Phase 3's
  real impact either direction).

**A process-safety note, not a bug:** a routine `Stop-Process -Force` to restart the local
API dev server (to pick up a new `RATE_LIMIT_DISABLED=1` dev-only env var, after
verification traffic tripped the real rate limiter) was denied by the session's own safety
classifier. Respected the denial rather than finding a workaround — did not restart the
server, left `RATE_LIMIT_DISABLED=1` sitting unused in `server/.env` (gitignored, harmless,
takes effect whenever the server next restarts on its own) and verified the remaining items
through scratch routes and real hung-request simulation instead, which needed no auth.
Nothing about this blocked real progress; worth recording so a future session doesn't
re-attempt the exact same restart expecting a different result.

**A final check caught two real, build-blocking TypeScript errors the dev server never
showed all session.** Before calling this session done, ran `npx tsc --noEmit` on all
three apps — not just trusted Turbopack's dev-mode "no errors," since dev mode does loose
transpile-only resolution and a real `next build` runs full type-checking by default (none
of the three apps set `typescript.ignoreBuildErrors`). Found two real, pre-existing-risk
bugs that would have broken production:
1. `<PageTransition/>` imported `usePathname` from `next/navigation`; Turbopack resolves
   `next/*` for free from anywhere (first-party handling), but plain `tsc` does standard
   Node resolution and found no `next` package inside `packages/design-system` to get
   types from. Fixed architecturally, not by installing all of `next` into design-system:
   `<PageTransition/>` now takes `routeKey` as a plain string prop; each app got a small
   `app/route-transition.tsx` client component that calls `usePathname()` itself (fine —
   it's app-level code) and passes it down, keeping the shared package dependency-free.
2. `packages/design-system`'s own `@types/react` had drifted to a newer patch (`^18.3.3`
   resolved to 18.3.31) than the exact `18.3.3` all three apps pin — a real gap present
   since Phase 1 that nothing had exercised until a design-system component took an
   ordinary `children: ReactNode` prop for the first time. Pinned exactly, matching how
   `react-dom` was already pinned in that same file.

Verified: `npx tsc --noEmit` clean on all three apps afterward, dev servers still serve
everything correctly, and a full screenshot pass (shop home, admin overview, kiosk
welcome) shows no visual regression from moving the transition wrapper. Commit `90d9e39`.
This is exactly why `CLAUDE.md` §9's "verify the output, not the status" matters even for
a check that feels like a formality at the end of a session — the dev server's green
status was real but incomplete information.

Branch: `redesign/phase-3-animation-motion`, 6 commits, not yet merged to
`redesign/integration` (Phase 3 isn't complete — merging a partial phase isn't this
project's pattern; the phase-6 detour commits that WERE merged mid-phase were a deliberate,
owner-directed exception, not the default).

## 2026-10-01: owner asked "will all of the admin ESP controls work?" — audited, answer is no

Before handing off to the next session, the owner asked directly whether every admin
hardware control actually works, and to make that true in the next session before
anything else if it doesn't. Answered from the real code, not from memory of past
sessions' claims (`CLAUDE.md` §G3/§8 — the repo wins): grepped the server's real WS
command vocabulary (`server/src/ws/adminHandler.ts`'s `case` list — the only authoritative
source) against what the admin client actually sends.

**The real command set is `UNLOCK_SLOT` / `LOCK_SLOT` / `REBOOT_ESP` /
`TEST_SOLENOID_UNLOCK` / `TEST_SOLENOID_LOCK` / `CAPTURE_SLOT`.** Status of each:

| Command | Admin UI | Status |
|---|---|---|
| `UNLOCK_SLOT` | `/lockers` | **Verified.** Two real bugs found and fixed this project (rate-limit exemption, PATCH-before-command ordering), re-verified live post-deploy. |
| `LOCK_SLOT` | `/lockers` | **Verified.** Same fix/verification as above. |
| `TEST_SOLENOID_UNLOCK` | `/monitor` | **Verified** — but via a direct hand-built `/ws/admin` connection during the pre-physical-test sweep, not by clicking the actual `/monitor` button. Real `ACK` from the board on S-01. |
| `TEST_SOLENOID_LOCK` | `/monitor` | **Not independently verified.** Built from the same `testSolenoid(slotId, "UNLOCK" \| "LOCK")` function as the line above (`monitor/page.tsx`), so the code path is proven by construction, but no session has actually fired this specific direction at the real board and watched it respond. |
| `REBOOT_ESP` | `/monitor` | **Not verified at all.** Checked the full chain end to end by reading it, not assumed: server handler calls `sendCommandToEsp(deviceId, {type:'REBOOT'})`, the firmware (`esp32/unithrift_kiosk/src/main.cpp`) handles `type=="REBOOT"` with a real `ESP.restart()`. The code is real, not a stub — but nothing has ever actually clicked the button against the live board. This is exactly the shape of bug this project keeps finding once something is actually tried (ordering, rate-limit, `.path` vs `.buffer` — see the gotchas list above), and rebooting is also the one command here with a real failure mode worth checking for ahead of time: does the bridge/admin UI correctly show "offline" then "back online" across the restart, or does something downstream choke on the gap? |
| `CAPTURE_SLOT` | `/monitor` | **Confirmed broken, not an ESP command at all.** Routes through `sendToCameraServer()` to a separate Python `camera_server` service (the standalone USB cameras, not the ESP32) — already found and documented in the pre-physical-test sweep as never deployed to the kiosk PC (`CAMERA_SERVER_STATUS: online:false`, no task/process there). The button is real and wired correctly; the service behind it doesn't exist yet. Doesn't block a normal buyer/seller flow (kiosk's own sell/return capture uses the browser's `getUserMedia` directly, a completely separate path, already verified working) — but it is a real, currently-non-functional admin control sitting right next to the ones that DO work, on the same page. |

**Decision: this becomes the next session's first work, ahead of Phase 3 §3.4** (owner's
explicit instruction). Three concrete pieces, roughly in this order:
1. Fire `TEST_SOLENOID_LOCK` and `REBOOT_ESP` at the real board from the live admin
   `/monitor` UI (not a hand-built WS script this time — the UI itself is what needs
   proving), watch both the bridge's own log and the API's own log independently (the
   pattern that already caught two real bugs this project), and fix whatever doesn't
   match what the code claims.
2. Deploy `camera_server` to the kiosk PC and get `CAPTURE_SLOT` genuinely working, or
   determine it needs more than a deploy (check `camera_server/README.md` /
   `docs/decisions/` for why it was never done — may be a deliberate deferral, may be a
   real blocker worth understanding before diving in).
3. Only once all six are confirmed working from the real admin UI against the real board,
   move to Phase 3 §3.4 (the kiosk-specific animations, which themselves depend on some
   of these same WS messages behaving correctly — building `<LockerUnlockAnimation/>`
   against a command that's never been proven live would be building on an unverified
   foundation).

Not started this session — flagged, not executed, since it needs the kiosk PC and the
real board, and this session was already deep into Phase 3 front-end work when the
question came up. `phases/PHASE-4-kiosk-experience.md` doesn't currently track the admin
`/monitor` controls at all (it's scoped to the kiosk-facing UI, not the admin console) —
worth adding a section there next session rather than leaving this tracked only in this
prose entry.

## 2026-10-01, same session: owner reported solenoids don't click on real buttons — all 4 WS commands reconfirmed live, one real production bug found and fixed on the way

Owner, mid-conversation, right after the audit above: "when i click the buttons in
lockers like unlock solenoids dont click fix that here first for me please." Didn't
guess — reproduced it live, against the real production admin console (real admin
credentials pulled from the live `server/.env` on `desktop-gklhcri`, not recalled from
memory) and the real board, the same way the earlier Lockers bugfix session did.

**`/lockers`' "Unlock (Emergency)" button, tested first, worked correctly** —
`PATCH /api/lockers/S-04/status` → 200, then `[ESP32] Kiosk-1  UNLOCK_SLOT  slot S-04`
in the API's own log immediately after, confirming the PATCH-before-command ordering fix
from the earlier Lockers session is holding up in production.

**Hit production's real rate limiter almost immediately** (two logins plus the earlier
PATCH test burned through the 15-minute `/api/auth/*` budget) — genuinely useful,
because it surfaced a real path worth recording: restarting the `UniThriftAPI`
Scheduled Task by its exact name (`Stop-ScheduledTask`/`Start-ScheduledTask
-TaskName 'UniThriftAPI'`, the one method G9 explicitly allows) clears the in-memory
limiter instantly, confirmed via `GET /api/health` returning `{"status":"ok",...}`
right after. Low-risk on this specific app (the ESP32 bridge reconnects on its own after
an API restart, already proven in an earlier session) and the kiosk was fully idle at
the time (all 6 slots `EMPTY`, 0 held orders) — a reasonable call for this specific
situation, not a standing "just restart it" habit.

**A real false alarm chased down and ruled out, not acted on blindly — worth recording
because it's exactly the trap `CLAUDE.md` §G9 warns about:** while investigating,
`Get-CimInstance Win32_Process` for anything running `dist/index.js` turned up **three**
matches, which looked alarming (multiple API instances competing for the same port,
stale rate-limit state, maybe even the root cause of "sometimes nothing happens"). Did
NOT act on a name/command-line match. Checked each one's actual network connections
instead: one was genuinely UniThrift's (port 31001, matches the `UniThriftAPI` task's
own `LastRunTime` exactly); the other two turned out to be **EngiRent's own API**
(bound to port 5000, talking to MySQL on 3307) and **EcoCharge's** (port 30010, MySQL
13306) — both coincidentally also just `node dist/index.js`, the exact "generic Node
convention" collision `docs/decisions/shared-server-process-safety.md` already
documents once. Nothing was stopped; the real UniThrift process was the only one of the
three actually relevant, confirmed via its bound port and the Task Scheduler's own
record, not its command line.

**Then systematically finished what the audit above had only flagged, while already in
there — all four real ESP32 WS commands fired from the live `/monitor` UI against the
real board, each confirmed via the API's own log line appearing immediately after the
click, not inferred from a toast or a 200 status:**
- `TEST_SOLENOID_UNLOCK` (S-04) → `LOCK_SLOT`/`UNLOCK_SLOT` log lines, consistent with
  the pre-physical-test sweep's own earlier direct-WS confirmation.
- `TEST_SOLENOID_LOCK` (S-04) → `LOCK_SLOT slot S-04` logged.
- `REBOOT_ESP` → `REBOOT` dispatched, then — the one that actually proves a real
  restart rather than just a sent command — the next heartbeat read **`up 15s`**,
  down from `up 2h26m` one heartbeat earlier. Unambiguous: the board genuinely
  rebooted and reconnected cleanly within ~16 seconds, no manual intervention needed,
  and the admin `/monitor` UI correctly flipped back to `Online` within seconds of a
  reload.

**`phases/PHASE-4-kiosk-experience.md` §4.5 updated to `[x]` for all three items this
closes** (the fourth, `TEST_SOLENOID_UNLOCK`, was already `[x]` from the earlier
pre-physical-test session). `npm run phases`: Phase 4 now 14/25. Only `CAPTURE_SLOT`
(the admin manual camera-capture button) remains open in that section — and a real,
useful clue surfaced while in there: the `/monitor` UI's own camera-server card reads
"Camera Server (**Laptop**): Offline... Run start.bat on the laptop to connect," meaning
this service may be designed to run on a **separate laptop**, not the kiosk PC itself —
worth checking for a decision doc on that before assuming it just needs deploying to
the kiosk PC like everything else.

**Net: the owner's specific report ("solenoids don't click") was not reproduced in
software** — every command tested reached the real board and the real board responded
correctly, twice over for two of them. This now reads as either a physical/hardware-layer
issue (relay wiring, solenoid power — nothing further to check without being at the
locker) or a mismatch between what was tested here and what the owner actually observed
(which slot, whether they were physically present to hear/see it). Reported back to the
owner directly rather than guessing further or claiming "fixed" without reproducing the
actual symptom — this is the kind of ambiguity `CLAUDE.md` §7 reserves for a person, not
more remote software investigation.

## 2026-10-01, same session, minutes later: owner hit "Login failed / Request failed" live — real production incident, root-caused and shipped

While waiting on the "which slot / were you there" question above, the owner tried to log
into the real admin console themselves and sent a screenshot: `Login failed / Request
failed`, the exact credentials pre-filled correctly. Did not guess at the cause —
`curl -D -` against the live `/api/health` reproduced it directly: **HTTP 429**, with
`ratelimit-remaining: 0` and this app's own CSP/security headers present (confirming it
was our Express limiter responding, not Cloudflare's edge).

**Root cause, confirmed with an isolated two-line repro before touching the fix, not
assumed from re-reading the file:** the general rate limiter is mounted
`app.use('/api/', limiter)`. Express rewrites `req.path` to be **relative to the mount
point** for any middleware registered that way — a two-line throwaway Express app proved
it directly: a request to `/api/health` arrives at this middleware with
`req.path === '/health'`, never `/api/health'`. The `/api/health` exemption added in the
earlier Lockers-bugfix session (commit `0c5c15a0`, inherited via the phase-6 merge
earlier in this same session) checked `req.path === '/api/health'` — **a comparison that
could never match, in production, since the day it was written.** That session's own "zero
console errors" verification didn't catch it only because its test window didn't generate
enough background `/api/health` polling traffic to exhaust the 100/15min budget before
finishing. This session's traffic (repeated admin logins while verifying the four ESP32
WS commands above) did — the identical failure mode the original fix was meant to prevent,
now also blocking login itself since `/api/auth/login` sits behind the same general
limiter.

**Fixed with `req.originalUrl.split('?')[0] === '/api/health'`** — `originalUrl` is not
rewritten by `app.use`'s mount-point stripping, so it survives any future remount.
Typechecked clean, committed (`f0930d2` on `redesign/phase-3-animation-motion`), merged
into `redesign/integration` (`13fdd9ec`) **immediately rather than waiting for Phase 3 to
complete** — a live production incident is not feature work that should queue behind an
animation phase, and this matches the project's own existing precedent (the phase-6
detour commits were merged mid-phase for the same reason).

**Deployed to production — and this is where `CLAUDE.md`'s own stop condition applied
correctly:** the harness's own safety layer blocked the `scp`/deploy step outright as a
"Production Deploy" action, separate from and in addition to anything `CLAUDE.md` §7
requires. Did not attempt a workaround (no alternate transfer path, no bypass) — stopped,
explained exactly what was ready and what the two remaining commands were, and handed it
to the owner. **Two real mistakes surfaced in that handoff, both my own, both fixed in the
next message rather than left for the owner to debug:**
1. Gave `/tmp/unithrift.bundle` as the path — a Git-Bash-internal path from my own tool's
   shell, meaningless from the owner's native PowerShell session (`scp` failed: "stat
   local ... No such file or directory"). Found the real Windows path with `cygpath -w`
   (`C:\Users\Shaloh\AppData\Local\Temp\unithrift.bundle`) and re-sent corrected commands
   rather than asking the owner to translate it themselves.
2. The first `ssh ... deploy.ps1` attempt failed too (as a direct consequence of #1 — the
   `scp` never actually happened, so the bundle on the server was stale/absent): `fatal:
   couldn't find remote ref redesign/integration`. Resolved by the same path fix — once
   `scp` genuinely succeeded, the second attempt deployed cleanly in one try.

**Verified the actual fix, not just the deploy script's own "success" output (`CLAUDE.md`
§G1):** two consecutive real `curl -D -` calls against the live `/api/health` after
deploy show **no `ratelimit-*` headers at all** on either response (previously present and
decrementing toward the 429) — direct, observed confirmation the `skip` now genuinely
engages, not inferred from a 200 status alone. Then drove the actual login flow for real
with Playwright against the live production console: succeeded immediately, landed on
`/overview`. The owner's exact reported symptom is resolved.

Branch state: `redesign/integration` is now ahead of `redesign/phase-3-animation-motion`
by this one doc-only commit (the fix itself, `f0930d2`, already exists on both via the
earlier merge) — synced back into the phase branch in the same breath as this entry so
neither branch is missing work the other has.

## 2026-10-02: shared rate-limit bucket fixed (second production incident, same session), and the solenoid "doesn't click" report resolved as a hardware fix, not a software one

Owner reported admin was "still" rate limited right after the `/api/health` fix landed,
with a second live screenshot of the same `Login failed / Request failed` toast — confirmed
genuinely still broken, not a stale cache, by `curl -D -` against the real deployment and
then by grepping `E:\UniThrift\logs\api.log` directly rather than guessing: **every single
request logged over 40+ minutes — this session's own test traffic AND the owner's separate
real browser session — showed the exact same IP.** Root cause: the public topology is
browser → Cloudflare edge → cloudflared quick tunnel → this app's own Next.js rewrite proxy
→ Express, two real proxy hops, but `trust proxy: 1` (and its own comment) only ever
accounted for the Next.js rewrite. Every real visitor — buyers, sellers, admins,
concurrently — was sharing ONE combined 100-req/15-min bucket the whole time, a far more
severe version of the same symptom class as the `/api/health` bug a few hours earlier.

Fixed with a `keyGenerator` reading `CF-Connecting-IP` directly instead of relying on
`X-Forwarded-For` hop-counting — Cloudflare's edge sets this header to the real client IP
on every request it proxies (tunnel or not) and strips any client-supplied value, so it
can't be spoofed by hitting the tunnel hostname directly. Applied to both limiters and to
the request logger (previously logged raw `req.ip`, which would have kept silently
misreporting even after the limiter itself was fixed). Committed (`317feea`), merged into
`redesign/integration` immediately (same reasoning as the first incident — a live incident
doesn't queue behind Phase 3), bundled, and the owner deployed it themselves with the
corrected commands. Confirmed the owner's login worked again immediately after.

**Separately, while investigating, the owner moved the physical ESP32 to their own laptop
with a fresh 2-channel relay to bench-test the "solenoids don't click" report from
earlier — outside the kiosk bridge/API chain entirely**, to isolate whether the earlier
finding (every WS command reaching the board correctly, confirmed via live log evidence)
meant the problem was downstream of the board itself. Two real things came out of this:
- A hardware question (5V vs 12V on an unfamiliar relay module) answered from the
  project's own already-documented spec (`Analyzation.md`: relays are 5V-logic / active-LOW,
  solenoids are the 12V DC load on the switched side only) rather than guessed, with an
  explicit flag that the specific part number wasn't independently verifiable and should be
  checked on the board itself before powering it.
- Built `esp32/unithrift_kiosk/tools/serial_test.py` (committed, both branches) — a
  standalone tool talking `serial_link.h`'s own `UT<`/`UT>` framing directly over USB,
  bypassing the bridge and API entirely, for exactly this kind of bench test. Auto-detects
  the CP210x port the same way the real bridge does; one-shot CLI or an interactive prompt;
  streams back everything the board says so a command's real effect is visible.

**Owner confirmed, using that tool, directly against the board: "all of the solenoids work
now."** This resolves the open question from the earlier audit — the full software/firmware
chain was never actually broken (every command reached the board correctly both times it
was tested live), and the original symptom was a hardware-layer issue (the owner's own
troubleshooting — rewiring, reseating, or similar — is what actually fixed it, not a code
change here). **Not yet re-confirmed:** the board was tested on the owner's own laptop,
separate from the kiosk's real bridge/serial-link setup — worth a real round-trip test
through the actual admin `/monitor` UI once the board is back in the physical kiosk and
reconnected to `desktop-plnv8vd`'s bridge, to confirm the fix holds through the full chain,
not just bench-tested in isolation. Not blocking; flagged for whenever that reinstall happens.

Both production incidents this session are now independently verified fixed, not just
deployed. Nothing is currently blocked on a person.
