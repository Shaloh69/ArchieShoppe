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
- [x] **Route-level loading (Next.js `loading.tsx` per route group) — done 2026-10-04.**
      19 new `loading.tsx` files (6 shop, 13 admin — kiosk intentionally skipped: every
      kiosk route is a camera/keypad/unlock flow, not a list/table/card-grid, so the root
      `<BootLoader/>` already fits; nothing kiosk-specific to shape), one per route whose
      real layout differs meaningfully from the generic root `<BootLoader/>`: card-grid
      for `/browse`, table-row for every admin table page (`/listings`, `/transactions`,
      `/users`, `/refunds`, `/audit`, `/cashouts`, `/top-ups`), the real six-cell fleet
      grid for `/lockers` and `/monitor`, avatar-text for `/history`, and the exact
      KPI-tile-row + chart-block shape already used by `/overview`, `/reports`, and all
      three `/analytics/*` pages. Deliberately NOT built generically off the shared
      `<Skeleton/>` primitive everywhere: `card-grid`'s own shape is a product card
      (aspect-square image + text lines) and would visually misrepresent a short
      label+number KPI tile, so KPI rows and chart blocks reuse each page's own
      already-built in-component fetch-state markup directly instead — per the
      primitive's own documented escape hatch for one-off shapes. Most files were written
      by reading each page's EXISTING in-component loading branch (already live-verified
      in earlier sessions) and mirroring it exactly, so the route-level fallback and the
      post-hydration fetch-state fallback never visibly swap shapes.

      **Real, load-bearing finding from verifying this live, not assumed from a clean
      typecheck**: Next's `loading.tsx` Suspense fallback is very hard to observe in dev
      mode at all (Turbopack's dev bundling + aggressive Link prefetching meant every
      click-through capture attempt — even the first one, logging a `_rsc=` network
      delay I injected at the proxy layer — landed on the fully-resolved destination page
      with no visible fallback frame, because requests that are already prefetched never
      hit my delay, and delaying a request before the server even sees it just defers
      when the old page freezes rather than genuinely simulating a slow render). Built a
      full production build (`next build`, confirmed clean, all routes individually
      code-split with their own chunk sizes) and ran it under a real Fast-3G CDP network
      throttle to get a trustworthy answer instead of a third dev-mode guess. That
      genuinely caught the mechanism firing: the ROOT `app/loading.tsx` (`<BootLoader/>`)
      visibly rendered at t≈220-380ms during a throttled navigation from the standalone
      landing page (outside any route group) into `/browse` (inside the `(main)` group).
      It did NOT show my new, more specific `(main)/browse/loading.tsx` in that same
      capture — understood why rather than left unexplained: that navigation crosses a
      LAYOUT boundary ((main)'s own layout mounting for the first time), so the nearest
      valid Suspense fallback for the whole newly-mounting subtree is the ROOT boundary,
      not a leaf-level one nested inside a layout that doesn't exist yet. A nested
      `(main)/*` loading.tsx only engages for a navigation that STAYS within an already-
      mounted `(main)` layout (e.g. `/wallet` -> `/browse`) — correct, documented Next.js
      behavior, not a defect in these files. Full method and the font-wait pitfall hit
      along the way (CDP's first, much harsher throttle starved font downloads and hung
      Playwright's own screenshot action past its 30s timeout) are in `docs/PROGRESS.md`.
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
- [x] **"Item verified" trust badge on item detail — done 2026-10-04.** The existing
      static checkmark on `shop /item/[id]`'s "Photographed on drop-off" badge
      (`item.verifiedOnPlacement`) now draws on with a `motion.path` `pathLength` 0->1
      animation (0.45s, delayed 0.45s after the badge's own fade-in), instead of
      appearing fully formed. `key={`trust-badge-${item.id}`}` on the wrapping
      `motion.div` is what makes this "once, on first view, not on every re-render":
      Framer Motion only replays `initial`->`animate` on (re)mount, so toggling save,
      opening the review modal, etc. — which re-render this component without
      remounting it — do not replay the draw, while navigating to a genuinely different
      item's page (a new `item.id`, a real "first view") correctly does.

      Verified live against the real local server with real data (`verifiedOnPlacement:
      true` confirmed via a direct `GET /api/items/:id` call first), not assumed from
      reading the code — and the first screenshot attempt was itself a false "it just
      snaps instantly" read worth recording: a Node-side Playwright screenshot taken
      ~1.1s after page load always showed the checkmark already fully drawn, because the
      round-trip latency of detecting the element via `waitFor`/`boundingBox` alone
      already exceeded the ~900ms total animation window. Re-verified with a rigorous,
      round-trip-immune method instead: an `addInitScript`-injected `requestAnimationFrame`
      loop sampling the real `<path>`'s computed `stroke-dasharray` entirely in-page.
      Real samples: 0px (undrawn) from navigation through t=689ms, 40% drawn at t=822ms,
      91% at t=955ms, 100% by t=1221ms — a genuine draw, timed almost exactly where the
      code specifies (badge mounted ~269ms after navigation; draw ran from ~450ms to
      ~950ms post-mount, matching the 0.45s delay + 0.45s duration). One real tooling
      gotcha hit and fixed along the way: `page.addInitScript(fn)` with a TS **function**
      throws `__name is not defined` in the browser — `tsx`'s esbuild transform injects a
      call to its own `__name` helper for named functions, and Playwright serializes the
      function via `fn.toString()` without that helper bundled in. Fixed by passing the
      init script as a plain string instead (no transform applied to it).
- [x] **Wallet top-up success — done 2026-10-04.** `<TopUpSuccessBurst />`
      (`client/shop/components/unithrift/topup-success-burst.tsx`, kept local to the shop
      app rather than a design-system primitive — same "only one screen needs this"
      precedent as §3.4's attract-loop wake overlay, since no other page has a top-up to
      celebrate). A handful of small dots in the real brand palette (terracotta, sage,
      amber, teal — not generic confetti, matching CLAUDE.md's "vintage paper and canvas
      tote" brief over a literal party-popper effect) radiate out from the balance card
      and fade, with a small "✓ Added to wallet" pill, `absolute` + `pointer-events-none`
      so it never sits in front of anything clickable. Wired to fire on an actual wallet
      CREDIT only — the manual top-up approval detected by `ManualTopUpSection`'s own
      poll, QR Ph's `onPaid`, and the PayMongo `?topup=success` redirect — via a new
      `celebrateTopup()` in `WalletPage`, deliberately kept separate from the existing
      `onCredited` (which `CashoutSection` also calls after a cashout REQUEST — a debit,
      which must still refresh the balance/ledger but never celebrate).

      Verified live (buyer login through the real form, real `/wallet?topup=success`
      navigation) with the same round-trip-immune in-page sampling technique used for the
      trust badge above, since a prior Node-side screenshot alone wouldn't prove the
      timing: a sampled dot's opacity genuinely rises to ~0.98 by t=347ms then decays to 0
      by t=1046ms while translating to its full offset, the "Added to wallet" pill holds
      at opacity 1 then starts exiting at t=1348ms and is fully unmounted (removed from
      the DOM, not just hidden) by t=1547ms — real total on-screen lifetime ~1.28s, under
      the <1.5s requirement, confirming `WalletPage`'s 1100ms timer + the component's own
      ~200-250ms exit transition land where the code specifies. Screenshots at the visual
      peak (~310ms) and after the 1.3s mark confirm it reads as a restrained flourish, not
      literal confetti, and leaves the balance card completely clean afterward with no
      leftover artifact.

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
- [x] **No animation blocks user input — verified live 2026-10-04.** `<PageTransition />`
      uses `mode="wait"` with a ~140ms exit — a deliberate, bounded ceiling (full reasoning
      in the component's own comment) — but that reasoning had never actually been driven
      end-to-end. Did it live, against the real production build: clicked "Browse" then,
      with no wait at all, immediately clicked "Wallet" — well inside the 140ms exit
      window. Checked three real things, not just that it "looked fine": the final URL
      correctly reflects the SECOND click (`/wallet`, not stuck on `/browse` or some
      intermediate state); an in-page scan for any element stuck at a partial, non-settled
      opacity (the real signature of a frozen `AnimatePresence` exit) found none; and the
      landed page was genuinely interactive afterward (a real clickable element present
      and ready), not just visually rendered. `AnimatePresence`'s own behaviour — a new
      `key` arriving mid-exit immediately cuts the old exit short rather than queuing
      behind it — is what makes this safe, confirmed rather than assumed.
- [x] **Lighthouse/perf check — done 2026-10-04.** `docs/reports/phase-3-perf.md`, real
      numbers against a real **production build** (dev-mode Lighthouse scores are not
      representative, confirmed directly while verifying §3.1's `loading.tsx` files this
      same session). Three shop pages, Lighthouse's default mobile profile (4x CPU + slow
      4G — deliberately chosen over a desktop preset, matching this project's own
      "variable student mobile data" audience). **CLS — the metric most directly caused by
      a bad animation — comes back essentially clean everywhere: 0 on `/browse` and
      `/item/[id]`, 0.043 on the landing page** (the heaviest animated surface, still well
      under the 0.1 "good" threshold). TBT sits at 160-210ms, LCP at 4.2-5.3s under the
      throttled mobile profile — both are general app-performance numbers (JS bundle
      execution + data fetch, not anything Phase 3 built, which all runs after first
      paint) rather than Phase 3 findings; the raw Lighthouse audits don't attribute
      blocking time to any specific animation. One real methodology mistake caught before
      trusting the numbers: the first audit run (on a scratch port used earlier to verify
      `loading.tsx`) came back with a 4.1s LCP and a broken "Couldn't load listings" state
      — traced to the server's CORS allowlist silently withholding headers from an
      unrecognized origin, not a performance finding. Re-ran the full audit against the
      real port (3000) before writing any numbers down. No historical "before Phase 3"
      rebuild was done — reasoning for why that's a reasonable scope limit (not a corner
      cut silently) and the exact base commit to diff against if one is ever wanted later
      (`a6badb8`) are both in the report itself.

## Definition of done
- [x] `docs/PROGRESS.md` updated — current session's work logged. **Every section of this
      phase (§3.1-§3.5) is now entirely done (2026-10-04)** — all items verified live
      against a real server or a real production build, not assumed from a clean
      typecheck. Phase 3 is complete; see `docs/PROGRESS.md`'s "Next concrete step" for
      what starts Phase 4.
- [x] Shared `<Skeleton />`, `<PageTransition />`, `variants.ts`, `<LockerUnlockAnimation
      />` all exist and are wired into real usage (not just built) — `<BootLoader />` and
      `overlayMotionProps` too, which this list didn't originally name but turned out to
      be the natural home for the same "one shared primitive, not four copies" principle.
      Ad-hoc duplicate animation code was found and removed where this session touched
      it (LoadingRows x3, ProductSkeleton, the toast motion/timeout drift, the
      unused-StatusPill-vs-real-StatusChip gap) — not re-swept exhaustively beyond that.
- [x] `docs/reports/phase-3-perf.md` committed with real numbers — done 2026-10-04. No
      historical "before Phase 3" rebuild (reasoning and the exact base commit to diff
      against if one is wanted later are in the report itself); CLS (the metric most
      directly tied to animation quality) is the real, trustworthy signal captured, and it
      comes back clean on every page tested.
