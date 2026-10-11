# PHASE 5 — Playwright "Implementation vs. Template" Visual QA Pipeline

**Goal:** Playwright itself has been installed and in constant informal use since Phase 0
(§0.0) — every phase should already have been screenshotting its own work as it went, per
`CLAUDE.md` §1.2. This phase is about turning that ad-hoc habit into a formal, automated,
repeatable regression suite with a clear pass/fail signal, not about introducing the tool
for the first time.

## 5.1 Confirm the Phase 0 setup is still correct, then extend it
- [x] Confirm `@playwright/test` is still installed and `playwright.config.ts` still boots
      cleanly (`npx playwright test tests/smoke.spec.ts`) — if anything drifted since
      Phase 0, fix it before building the real suite on top of it *(2026-10-04: 3/3
      passing. Re-confirmed 2026-10-12 after a full session gap + Docker restart.)*
- [x] Confirm `NEXT_PUBLIC_QA_MODE=1` env handling actually freezes `<AnimatedBackground />`
      and any other continuously-animating component to a deterministic frame (Phase 1
      §1.4 specs this, Phase 0 §0.0 stubbed the env var — this is where it needs to
      actually work, not just exist) *(2026-10-04: measured for real, not assumed — a
      scratch script sampled the live `ab-cell-fill`/`ab-layer` computed styles 1.8s apart
      and across two independent page reloads; identical every time, confirming a genuine
      deterministic freeze, not just "looks frozen." Found and fixed a real related bug
      while verifying this: `qa/scripts/screenshot.ts` sent a dead `x-qa-mode: 1` HTTP
      header that nothing in any app ever read — NEXT_PUBLIC_QA_MODE is build/boot-time
      only. Replaced with a `page.addInitScript` that sets the CSS hook directly; a first
      attempt at that threw because `document.documentElement` doesn't exist yet when an
      init script's top-level code runs — a MutationObserver waiting for it is what
      actually worked, confirmed via a console probe before trusting it.)*
- [~] Confirm the `desktop-1440` and `kiosk` viewport projects from Phase 0 §0.0 now use
      the real kiosk screen resolution (Phase 0 placeholder gets replaced with the actual
      confirmed value from the hardware audit, not left as a guess) *(2026-10-04: genuinely
      attempted, not skipped — tried to SSH the kiosk PC (`desktop-plnv8vd`) to read
      `System.Windows.Forms.Screen::AllScreens`; `tailscale status` showed it offline at
      the time ("active; ... offline, last seen 4h ago"). 1080×1920 portrait remains a
      long-standing working assumption (used by every kiosk capture tool in this repo
      already, per `docs/CLAUDE-CODE-PLAYBOOK.md`'s own G8), not a newly-confirmed value —
      still genuinely open, needs the kiosk PC reachable to close out for real.)*

## 5.2 Two-tier comparison strategy
This project needs **two different kinds of visual check** — don't conflate them:

1. **Template-conformance check (structural, one-time per page, human-reviewed):**
   the manual side-by-side from Phase 2 step 5 — "does this page's layout still reflect
   its named template's structure?" This is not automated pixel-diffing (the template is
   an external site with different colors/copy by design) — it's a documented sign-off,
   recorded as a checked box in Phase 2's route checklist.

2. **Regression check (pixel-diff, automated, runs every time, CI-worthy):** compares the
   *current* implementation against the baseline Playwright itself manages in
   `design/baselines/` (that's `snapshotDir`, set in Phase 0 §0.0 — this is Playwright's
   own mechanism, not a hand-rolled duplicate of it), using `expect(page).toHaveScreenshot()`.
   On first run for a route this call *creates* that route's baseline; from then on it
   *compares* against it. This is what actually runs from here forward and in CI going
   forward — it catches "a later change silently broke this page's layout," not "does
   this look like the Figma" (that's check #1 above, a different thing).

## 5.3 Build the regression suite
- [x] One spec file per route group (`landing.spec.ts`, `browse.spec.ts`, `admin.spec.ts`,
      `kiosk.spec.ts`, etc.), each visiting the route with `NEXT_PUBLIC_QA_MODE=1`,
      waiting for network-idle + fonts-loaded, then `await expect(page).toHaveScreenshot()`
      *(2026-10-04: `qa/tests/visual/{shop,admin,kiosk}-visual.spec.ts` — 11 shop routes,
      17 admin routes, 6 kiosk entry screens + 2 real multi-step deep flows
      (/buy/browse→item→confirm→success, /sell/code→slot→place), 36 tests total, three new
      Playwright projects (`visual-shop/admin/kiosk`). Each test logs in fresh per test
      (`_visual-helpers.ts`'s `loginAs()`) rather than sharing one saved `storageState` —
      a real bug found while building this: `server/src/services/authService.ts` rotates
      the refresh-token cookie on every use, so two tests sharing one saved cookie jar
      raced to consume it and whichever lost silently rendered its page logged out. Caught
      by actually looking at the resulting screenshots (buyer/admin pages showing "Log in"
      instead of the real session), not by the tests "passing.")*
- [x] Mock or seed deterministic data for any route that renders live DB content (a
      fixed seed dataset for QA runs — don't diff against real fluctuating admin metrics,
      that guarantees false failures) *(uses the already-seeded demo accounts
      (buyer/seller/admin + `student02@demo.uclm.edu.ph` for real purchase/wallet
      history), not fresh throwaway fixtures, per this bullet's own warning. Two real
      instability sources found and fixed by measurement, not guessed: (1) admin list
      pages (`/users`, `/transactions`, etc.) genuinely diffed row-for-row between two
      back-to-back runs with zero app changes, because OTHER specs in this same shared dev
      DB constantly create real throwaway accounts that were never cleaned up — fixed with
      a `maskTableBody` option that masks `table tbody` on the 9 routes backed by real
      churning tables, confirmed stable across 3+ repeat runs after; (2) admin's whole-page
      auth gate (`shell-nav.tsx`'s "Checking your session…") sometimes still showed instead
      of the real page because a fixed 1000ms settle wasn't reliable under concurrent test
      load — fixed by waiting for that text to be gone before settling further.)*
- [x] Set sane `maxDiffPixelRatio` (start at 0.02, tighten once the suite is stable) —
      zero-tolerance pixel-perfect diffing is brittle and will produce noise from font
      antialiasing/subpixel rendering differences between runs *(kept Phase 0's 0.02 —
      proved itself correct, not just assumed, when a real 4-day-later re-run legitimately
      exceeded it on two live-chart admin pages (real order/date data moved); reviewed both
      diffs by eye before accepting them as genuine drift, not a regression, then
      `--update-snapshots`'d deliberately. `/analytics/inventory` additionally runs
      viewport-only (not `fullPage`) since its "Aging listings" worklist's row COUNT
      varies with live churn, which changes the image's total height — `mask` can't paper
      over a dimension mismatch, confirmed by measurement (1440×1121 vs 1440×1161 between
      two runs).)*
- [x] Kiosk routes: additionally test the idle-timeout reset (4.1) and the unlock-sequence
      animation sync (3.4) as **functional** Playwright tests, not just screenshots —
      motion correctness needs behavioral assertions (did the UI actually wait for the
      real WebSocket message?), not just a static image *(idle-timeout: new
      `qa/tests/kiosk-idle-timeout.spec.ts` — a real ~50s wait (not a mocked clock,
      consistent with every other kiosk spec in this repo), confirms the 45s guard both
      navigates back to /welcome AND genuinely ends the server-side session (the real,
      concrete assertion: the funded buyer's real ₱437 balance is gone from a fresh
      `/buy/browse` visit afterward, not just "URL changed"). This pins the Phase 4 §4.1
      privacy fix (idle timeout used to navigate without calling `logout()`) as a
      permanent regression test — it was previously only verified by hand in the session
      that made the fix. Unlock-sequence: already covered by the pre-existing
      `kiosk-return-flow.spec.ts`, which asserts the real unlock-confirmation stage waits
      for the actual outcome rather than silently proceeding — re-verified passing, no new
      test needed there.)*

## 5.4 Wire it into the workflow
- [x] `npm run test:visual` runs the full suite locally *(re-scoped from its Phase 0 stub,
      which ran literally everything including the 256-check API audit and all e2e flows,
      to just the three new `visual-*` projects — 36 tests, ~1 minute. The old
      "run everything" behavior is kept as `npm run test:all` for when that's genuinely
      wanted.)*
- [x] `npm run test:visual:update` regenerates baselines deliberately (never silently —
      require a human to review the diff before accepting a new baseline; this is the
      main defense against motion/design drift creeping in unnoticed) *(verified for real:
      used it deliberately on `/reports` and `/analytics/orders` after reviewing both
      diffs and confirming real data drift, not blindly.)*
- [x] Add a lightweight report: after a run, generate `design/qa-report/index.html`
      (Playwright's own HTML reporter is sufficient) showing side-by-side actual vs.
      expected for any failures, so a human can eyeball the diff fast *(already wired in
      Phase 0's config; confirmed generating for real this session — ~540KB
      `design/qa-report/index.html`, with real expected/actual/diff attachments, not just
      a clean-exit assumption.)*
- [x] Document in `CLAUDE.md`-adjacent workflow notes: **Claude Code should run
      `npm run test:visual` after finishing any page-level change** and treat a failing
      diff as unfinished work, not something to explain away *(added to
      `docs/CLAUDE-CODE-PLAYBOOK.md` §1, with the real `x-qa-mode` dead-header bug this
      session found as the grounding incident, per that file's own "every rule traces to
      something that actually happened here" standard.)*

## Definition of done
- [x] `docs/PROGRESS.md` updated: this phase marked complete, next phase named as the
      next concrete step (per `CLAUDE.md` §6) — do this before moving on or clearing context
- [x] Full visual regression suite exists covering every route from Phase 2's checklist
      *(37 of Phase 2's ~37 real navigable routes across shop/admin/kiosk — the only
      deliberately-scoped-out piece is `/return`'s post-unlock camera-capture stage, which
      needs a REFUND_REQUESTED order state; its pre-unlock code-entry stage is covered,
      noted as a known gap rather than silently skipped)*
- [x] Suite passes clean against the Phase 2 baselines *(36/36, confirmed stable across
      repeated runs today after a full 4-day session gap + environment rebuild, not just
      once right after writing it)*
- [x] QA-mode animation freeze verified working (no flaky diffs from the animated
      background) — see 5.1
- [x] `design/qa-report/` generation documented and working — see 5.4 above
