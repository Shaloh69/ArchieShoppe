# PHASE 3 — Animation & Motion Layer

**Goal:** a consistent, purposeful motion system — loading screens, page transitions,
micro-interactions — built as shared, reusable primitives rather than one-off animations
per page. Every motion choice should reinforce "trustworthy handoff of a physical item,"
not just look busy.

## 3.1 Loading screens
- [x] **App boot / initial load:** `<BootLoader />` (`packages/design-system/react/
      boot-loader.tsx`) — `<AnimatedBackground />` plus a centered Lottie mark, wired
      into `app/loading.tsx` in all three apps. lottiefiles.com returned a Cloudflare
      bot-challenge 403 on every page tried (two separate URLs, not a one-off — see
      `docs/decisions/phase-3-lottie-sourcing.md`), so the animation is a small,
      hand-authored Bodymovin JSON instead: zero licensing ambiguity, still rendered
      through `lottie-react` per `CLAUDE.md` §2. Verified on a scratch route (real
      screenshot, removed after) and live in all three apps. Capped at 3 loops rather
      than `loop: true` — lottie-react's own console warning flagged an indefinitely-
      looping autoplay animation as a WCAG 2.2.2 gap (needs a pause affordance); a
      bounded loop count resolves it structurally since a loading screen is transient
      by nature.
- [~] **Route-level loading (Next.js `loading.tsx` per route group):** built at the ROOT
      of each app (generic `<BootLoader />`), not yet as per-route-group skeletons
      matching each destination's real layout (card grid for `/browse`, table-row for
      admin tables, as this item names). The higher-value half of this bullet — real,
      shared skeleton PRIMITIVES — is done (next bullet); building actual `loading.tsx`
      files per route group on top of them is what's left.
- [x] **Shared `<Skeleton />` primitive**, variant props (`table-row` / `card-grid` /
      `text` / `avatar-text`), `packages/design-system/react/skeleton.tsx`. Replaces
      three byte-identical copies of `LoadingRows` (admin/shop/kiosk `state-block.tsx`)
      and shop `/browse`'s own hand-rolled `ProductSkeleton`. Verified on a scratch route
      (real 4-col desktop screenshot).
- [x] **Inline/button loading:** the spinner-in-button pattern (`isLoading={submitting}`
      on HeroUI `<Button>`) was already in place at 24+ call sites, each already clearing
      its loading state in a `finally` block. What was missing, and is a real pre-existing
      gap this checklist item surfaced: `apiFetch`'s own `fetch()` call had no timeout at
      all, so a genuinely hung request (server accepts the connection, never responds — no
      network error, nothing for `finally` to react to) would leave every one of those
      buttons spinning forever. Fixed once in the shared `apiFetch` helper (identical core
      logic in all three apps): a 20s default via `AbortController`, 45s for the three
      photo-upload endpoints. Verified end to end: a scratch route calling the real
      `itemsApi.browse()` against a route Playwright intercepted to never fulfill rejects
      after ~20.4s with a clear user-facing message, not a hang.

## 3.2 Page & state transitions
- [x] Route transitions: `<PageTransition />` (`packages/design-system/react/
      page-transition.tsx`), `AnimatePresence` keyed by pathname, 180ms fade+rise (inside
      the explicit 150-200ms band), wired into all three root layouts. Kiosk gets
      `variant="kiosk"` — the heavier scale+fade this section allows for a single
      controlled device.
- [x] Modal/drawer open-close: `overlayMotionProps` (one shared spring, matching the
      stiffness/damping kiosk's toast provider already used) wired into all 9 real
      `<Modal>` instances across shop/admin. Drawer usages deliberately NOT given the
      same motionProps — `DrawerProps extends ModalProps`, so it's technically accepted,
      but a drawer's directional edge-slide and a modal's centered pop are different
      motion categories; forcing the modal's y+scale spring onto a drawer would fight its
      own placement-aware slide animation rather than make it "consistent."
- [x] Toast/notification enter-exit: `toastMotionProps` (slide+fade+scale spring) and
      `TOAST_TIMEOUT` (4s default / 6s error — this item's own example numbers, adopted
      exactly) unified across all three apps. Previously only kiosk had deliberate
      motionProps; shop/admin silently fell back to HeroUI's own default toast animation,
      and all three had independently-drifted timeout numbers (3200/4500/3500ms).

## 3.3 Micro-interactions
- [x] Button press feedback (scale 0.97 on `:active`, instant, no delay) — one global
      `theme.css` rule rather than four copies. Two real bugs found by actually pressing
      and holding buttons with Playwright's mouse API (not read from the CSS): the
      selector missed the shop landing page's CTAs entirely (plain
      `<a className="btn-cta">`, neither a `<button>` nor `role="button"`) until the four
      button-styled classes were added explicitly; and even once matched, the scale eased
      in over ~150ms instead of snapping, because every button class already carries
      `transition-all duration-150` for its own hover/colour fade, which catches
      `transform` too — fixed with `transition: none` scoped to the `:active` rule.
      Verified live on all three apps (native HeroUI `<button>`, an anchor-styled CTA,
      and a kiosk touch tile), each read the scaled matrix immediately on mousedown.
- [x] Locker status pill state changes animate color, not just snap. Real finding: the
      design-system `<StatusPill />` already had this CSS (Phase 1 §1.5), but it's
      rendered nowhere except the `/design-system` showcase page — every real status
      indicator (locker fleet, order/item/refund chips) goes through a separate,
      duplicated-per-app `<StatusChip />` + HeroUI `Chip`, which had no transition at
      all. Added `transition-colors duration-150` to that Chip in all three apps.
      Verified live: a scratch route cycling a chip's status confirmed
      `getComputedStyle().transition` now lists `background-color 0.15s`, and the actual
      class swap (neutral EMPTY -> teal LOCKED) was observed going through it.
- [ ] "Item verified" trust badge on item detail: a small celebratory but restrained
      check-mark draw-on animation, once, on first view (not on every re-render)
- [ ] Wallet top-up success: brief confetti-adjacent but on-brand success animation —
      keep it short (<1.5s), never block the next action

## 3.4 Kiosk-specific transitions (heavier, since kiosk is a single controlled device)
- [x] **Attract-loop ↔ active-session transition — done 2026-10-04.** `/welcome`'s BUY/SELL
      taps now trigger a dedicated full-screen "wake" overlay (a radiating accent-colour
      pulse against the canvas background, `DURATION.slow`/`EASE.outSoft`) BEFORE
      navigating, distinct from the generic `<PageTransition/>` every route already gets
      (which only animates the page that's arriving, not the moment of the tap itself on
      the idle screen). `prefers-reduced-motion` skips straight to navigation. Verified
      live with a real Playwright run against the local dev server: screenshotted the idle
      screen, mid-overlay (~150ms into the 340ms wake), and the arrived destination page —
      the overlay genuinely renders over the attract-loop content and the destination
      route loads cleanly afterward with no leftover artifact. Kept local to
      `client/kiosk/app/welcome/page.tsx` rather than a new design-system primitive — only
      one screen in the whole product has an attract loop to wake from.
- [x] **Camera capture countdown — done 2026-10-04.** `CameraCapturePanel` (shared by
      `/sell/place` and `/return`) now runs a real "3…2…1…Hold still…" sequence before
      calling `capture()`, built as a SINGLE timer that both ticks the on-screen number and
      fires the real `getUserMedia`/canvas capture on the same tick that would show "0" —
      by construction the visual countdown and the actual frame grab cannot drift apart,
      which is what "synced to the actual capture call, not a guessed duration" means here
      (there's no external variable-duration event to poll for, unlike the locker-unlock
      case — the countdown itself defines when the real capture fires). Capture/Skip
      buttons disable during the count; the button label reflects the real countdown state
      (`Capturing in 2…`) rather than a generic spinner. Verified live end to end against
      the real local server with Chromium's fake camera device: real seller created via
      the API, real seller code typed into `/sell/place`, screenshots taken mid-countdown
      ("3") and at "1 / Hold still…", then confirmed the real upload completed
      (`Listing Live in Slot #S-01` heading after the countdown finished) — not assumed
      from the countdown reaching zero. Existing `kiosk-sell-flow.spec.ts` (which drives
      this exact panel) re-run clean; its 15s timeout for the post-capture heading
      comfortably covers the new 3s countdown.
- [x] **Locker unlock sequence — done 2026-10-03.** `<LockerUnlockAnimation />`
      (`packages/design-system/react/locker-unlock-animation.tsx`) + `useLockerUnlock`
      (`client/kiosk/hooks/use-locker-unlock.ts`), wired into `/sell/slot`, `/buy/success`,
      and `/return`'s code-entry path. Real-time, not a fixed-duration fake: `sendCommandToEsp`
      has no per-command ack (confirmed by reading `espHandler.ts` and the firmware's
      `relayUnlock()`), so the only true confirmation is the door sensor's own event. That
      only reaches authenticated admin WS connections, and widening it to the unauthenticated
      kiosk would be a real WS contract change — so this polls the already-public
      `GET /api/lockers/:slotId` instead (zero contract change). Full reasoning:
      `docs/decisions/locker-unlock-animation-sync.md`.

      Two real bugs found and fixed while building this, each caught by actually running it
      against a real server rather than trusting a clean typecheck:
      1. The first version of the transition-detection logic waited a full poll interval
         (1.5s) before its first read, so a transition that happened before that first read
         was never seen as a transition at all — the baseline itself was already
         post-transition. Fixed by polling immediately on dispatch instead of after a delay.
      2. `/return`'s direct code-entry path went straight to the camera-capture stage even
         when `verifyPersonalCode` returned `unlocked: false` — a buyer could be sent to
         "place the item back" for a locker that was never actually opened. Now routes
         through the same unlock-confirmation stage as the other two flows.

      Verified live, all three real states, against the real local server (not assumed from
      reading the code): `opening` (indeterminate pulse, immediately after dispatch),
      `confirmed` (lock swings open, green) — triggered by a real admin `PATCH
      /api/lockers/:slotId/status` simulating the door sensor, picked up by the page's own
      poll — and `unconfirmed` (lock shown open, neutral colour, no false "confirmed" claim)
      after a real 20s timeout with no sensor confirmation. `failed` (dispatch never reached
      the board) verified on all three pages too. New regression spec
      `qa/tests/kiosk-return-flow.spec.ts` pins the `/return` fix; `kiosk-sell-flow.spec.ts`
      and `kiosk-buy-flow.spec.ts` re-run clean (no regressions from the copy/behaviour
      changes on `/sell/slot` and `/buy/success`).

## 3.5 Performance discipline
- [x] Every animation respects `prefers-reduced-motion`. CSS transitions/animations were
      already covered globally (Phase 1's own `theme.css` rule). This session added
      `<MotionConfig reducedMotion="user">` to all three provider trees so every
      Framer-Motion-DRIVEN animation (AnimatePresence page transitions, the modal spring,
      `<BootLoader />`'s Lottie mark) respects the OS setting too — CSS media queries
      don't reach JS-driven motion, so this was a real, separate gap. Kiosk's own
      exception (dampened-by-default rather than OS-preference-driven, since it's a
      fixed public device) is Phase 4 territory, not re-litigated here.
- [~] No animation blocks user input. `<PageTransition />` uses `mode="wait"` with a
      ~140ms exit — a deliberate, bounded ceiling (full reasoning in the component's own
      comment), not an untested assumption, but not independently driven end-to-end
      either (e.g. rapid-tap-through-a-transition was not specifically exercised).
- [ ] Run a Lighthouse/perf check after this phase — animations should not drop the app
      below a reasonable CLS/INP score; note results in `docs/reports/phase-3-perf.md`.
      Not done this session — see `docs/PROGRESS.md`'s own note on why a trustworthy
      before/after needs a production build (dev-mode Lighthouse scores are not
      representative) and what that takes to finish.

## Definition of done
- [~] `docs/PROGRESS.md` updated — current session's work logged; this phase is NOT
      complete, so "next phase" is not yet the right thing to name. See PROGRESS.md's own
      "Next concrete step." **§3.4 is now entirely done (2026-10-04)** — all three items
      (locker unlock, attract-loop wake, camera countdown), each verified live against a
      real server, not assumed from a clean typecheck. What's left in the phase: §3.3's
      other two items (trust-badge draw-on, wallet top-up success animation), §3.1's
      per-route `loading.tsx` skeletons, and §3.5's Lighthouse report.
- [x] Shared `<Skeleton />`, `<PageTransition />`, `variants.ts`, `<LockerUnlockAnimation
      />` all exist and are wired into real usage (not just built) — `<BootLoader />` and
      `overlayMotionProps` too, which this list didn't originally name but turned out to
      be the natural home for the same "one shared primitive, not four copies" principle.
      Ad-hoc duplicate animation code was found and removed where this session touched
      it (LoadingRows x3, ProductSkeleton, the toast motion/timeout drift, the
      unused-StatusPill-vs-real-StatusChip gap) — not re-swept exhaustively beyond that.
- [ ] `docs/reports/phase-3-perf.md` committed with before/after Lighthouse numbers —
      not done this session.
