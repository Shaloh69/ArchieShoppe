# PHASE 5 — Playwright "Implementation vs. Template" Visual QA Pipeline

**Goal:** Playwright itself has been installed and in constant informal use since Phase 0
(§0.0) — every phase should already have been screenshotting its own work as it went, per
`CLAUDE.md` §1.2. This phase is about turning that ad-hoc habit into a formal, automated,
repeatable regression suite with a clear pass/fail signal, not about introducing the tool
for the first time.

## 5.1 Confirm the Phase 0 setup is still correct, then extend it
- [ ] Confirm `@playwright/test` is still installed and `playwright.config.ts` still boots
      cleanly (`npx playwright test tests/smoke.spec.ts`) — if anything drifted since
      Phase 0, fix it before building the real suite on top of it
- [ ] Confirm `NEXT_PUBLIC_QA_MODE=1` env handling actually freezes `<AnimatedBackground />`
      and any other continuously-animating component to a deterministic frame (Phase 1
      §1.4 specs this, Phase 0 §0.0 stubbed the env var — this is where it needs to
      actually work, not just exist)
- [ ] Confirm the `desktop-1440` and `kiosk` viewport projects from Phase 0 §0.0 now use
      the real kiosk screen resolution (Phase 0 placeholder gets replaced with the actual
      confirmed value from the hardware audit, not left as a guess)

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
- [ ] One spec file per route group (`landing.spec.ts`, `browse.spec.ts`, `admin.spec.ts`,
      `kiosk.spec.ts`, etc.), each visiting the route with `NEXT_PUBLIC_QA_MODE=1`,
      waiting for network-idle + fonts-loaded, then `await expect(page).toHaveScreenshot()`
- [ ] Mock or seed deterministic data for any route that renders live DB content (a
      fixed seed dataset for QA runs — don't diff against real fluctuating admin metrics,
      that guarantees false failures)
- [ ] Set sane `maxDiffPixelRatio` (start at 0.02, tighten once the suite is stable) —
      zero-tolerance pixel-perfect diffing is brittle and will produce noise from font
      antialiasing/subpixel rendering differences between runs
- [ ] Kiosk routes: additionally test the idle-timeout reset (4.1) and the unlock-sequence
      animation sync (3.4) as **functional** Playwright tests, not just screenshots —
      motion correctness needs behavioral assertions (did the UI actually wait for the
      real WebSocket message?), not just a static image

## 5.4 Wire it into the workflow
- [ ] `npm run test:visual` runs the full suite locally
- [ ] `npm run test:visual:update` regenerates baselines deliberately (never silently —
      require a human to review the diff before accepting a new baseline; this is the
      main defense against motion/design drift creeping in unnoticed)
- [ ] Add a lightweight report: after a run, generate `design/qa-report/index.html`
      (Playwright's own HTML reporter is sufficient) showing side-by-side actual vs.
      expected for any failures, so a human can eyeball the diff fast
- [ ] Document in `CLAUDE.md`-adjacent workflow notes: **Claude Code should run
      `npm run test:visual` after finishing any page-level change** and treat a failing
      diff as unfinished work, not something to explain away

## Definition of done
- [ ] `docs/PROGRESS.md` updated: this phase marked complete, next phase named as the
      next concrete step (per `CLAUDE.md` §6) — do this before moving on or clearing context
- [ ] Full visual regression suite exists covering every route from Phase 2's checklist
- [ ] Suite passes clean against the Phase 2 baselines
- [ ] QA-mode animation freeze verified working (no flaky diffs from the animated
      background)
- [ ] `design/qa-report/` generation documented and working
