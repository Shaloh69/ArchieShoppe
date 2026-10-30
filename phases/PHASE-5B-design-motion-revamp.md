# PHASE 5B — Design & Motion Revamp (owner-directed, 2026-10-12)

**Not part of the original 8-phase plan — inserted between Phase 5 and Phase 6 because the
owner directed it take priority.** Full owner words, for the record: *"Designs are all not
up to the level i am seeking its too bland. I want animated background an animated mascot,
proper Animation an Idle Page/Promotional/What is this? Page for the kiosk, a Tutorial on
how to use the system. But keeping the Color Schemes. Animated Loading screens and
beautiful transitions from page to page and a full revamp for everything."* Then, same
session, scope explicitly widened past pages: *"Scratch the existing ones I want a refind
of templates not just the page but for the Modals, The Nav bar, Side bars and every
component too."*

**This phase covers TWO template tiers, not one — don't conflate them:**
1. **Page-level** (already this project's existing convention, `design/templates/<app>-
   <route>.png`) — one route, one page.
2. **Component-level** (new, 2026-10-12, `design/templates/components/<component-name>.png`
   — see `FOLDER-STRUCTURE.md` §1) — modals, the nav bar, sidebars, and every other
   component reused across many pages (buttons, cards, toasts, form fields, the kiosk
   keypad). One template PER COMPONENT, found and saved once, not re-derived per page it
   happens to appear on. §5B.1a below is where this tier gets its own checklist.

**Goal:** this project's existing motion is real but deliberately restrained —
`<AnimatedBackground/>` tops out at 10% opacity even in its most intense "attract" variant,
`<PageTransition/>` is a 140ms fade+slight-rise, Lottie is installed in every app
(`lottie-react`, per `CLAUDE.md` §2) but used in exactly one place (`<BootLoader/>`). That
restraint was a deliberate Phase 1/3 choice, not a bug — but the owner has now reviewed the
live result and wants it pushed meaningfully further: more visual richness and character,
without touching the `--color-*` token values themselves. This phase is that push.

**Hold fixed, do not touch:** `packages/design-system/theme.css`'s `--color-*` token
*values* (§3 of `CLAUDE.md`). This is a motion/richness pass layered on the existing
palette, not a re-palette. If a genuinely new semantic token is needed (e.g. a mascot
accent color), propose it as an ADDITION in `docs/decisions/`, don't silently repaint
anything already locked.

**The two rules this whole phase runs under, now non-negotiable (`CLAUDE.md` §1.1/§1.3,
reaffirmed and widened by the owner 2026-10-12):**
1. Every page AND every reusable component touched in this phase gets a real saved
   template reference first — pages to `design/templates/<app>-<route>.png`, components
   to `design/templates/components/<component-name>.png` — before either is rebuilt.
   Applies to pages/components already marked done in Phases 1-4 too, if revisited here.
2. No page gets ticked `[x]` in this file without a passing entry in
   `qa/tests/visual/{shop,admin,kiosk}-visual.spec.ts` (`npm run test:visual`). Add/update
   the route's test as part of doing the work, not after. (Components don't get their own
   Playwright project — a component's correctness is already covered by every page-level
   test that renders it; its template reference is what keeps its own redesign honest.)

## 5B.0 — Audit first (same discipline every phase here starts with)

- [x] **Re-read the four motion primitive files — summary above still matches the real
      code, nothing drifted.** `animated-background.tsx`: "Locker Grid Drift," 18
      authored (not random) cells in three parallax layers, `transform`/`opacity` only,
      capped at `--ab-max-opacity` = 0.06 (`ambient`) / 0.1 (`attract`), one shared
      freeze mechanism (`prefers-reduced-motion` and `html[data-qa-mode="1"]` both pause +
      `animation-delay: -2s`). `page-transition.tsx`: `AnimatePresence mode="wait"`,
      keyed on a `routeKey` string prop (not `usePathname()` itself — kept Next-free per
      its own comment on why `tsc` needed that). `variants.ts`: web transition is
      180ms-in/140ms-out fade+rise (`EASE.outSoft`), kiosk is 420ms-in/220ms-out
      fade+scale — the phase file's "140ms fade+slight-rise" summary was the exit leg
      only; enter is 180ms. `boot-loader.tsx`: the one live Lottie use, hand-authored
      120-frame Bodymovin JSON (no third-party asset), capped at 3 loops for WCAG 2.2.2,
      seeks to frame 65 under reduced-motion rather than freezing on the invisible frame 0.
- [x] **Inventoried `loading.tsx` and `<PageTransition/>` wiring, from the real file tree,
      not memory.** 23 `loading.tsx` files exist (not "~21" — 3 app-root + 14 admin
      `(workspace)/*` + 6 shop `(main)/*`), all skeleton-only via `<Skeleton/>`, zero
      kiosk ones (correct — no kiosk route is list/grid-shaped, per Phase 3's own
      reasoning). `<PageTransition/>` is wired at exactly one point per app, each through
      a small app-level wrapper that supplies `routeKey` via `usePathname()`:
      `client/{shop,admin,kiosk}/app/route-transition.tsx` (root layout, `variant="kiosk"`
      only in kiosk's) plus a second, narrower one inside admin's own workspace shell,
      `client/admin/app/(workspace)/page-transition.tsx` (wraps just the
      `(workspace)/*` subtree inside the sidebar chrome, so the sidebar itself doesn't
      re-animate on every nav). `client/web/app/admin/page-transition.tsx` is a dead
      scaffold duplicate inside the already-dead `client/web` tree
      (`docs/decisions/client-app-topology.md`) — not a real second instance, not touched.
- [x] **Inventoried every shared/reused component across `client/{shop,admin,kiosk}` —
      real usage counted via grep against each app's own `app/` tree, not assumed from
      a directory listing.** Full list and per-component revamp disposition now lives in
      `docs/decisions/phase-5b-component-inventory.md` (too long to duplicate here);
      headline findings:
  - **Nav/sidebar is three genuinely different shapes, confirming the phase file's own
    caution against one generic treatment.** Admin's is a real, heavily-reused component
    (`components/unithrift/shell-nav.tsx`, the collapsible `OPERATIONS`/`ANALYTICS`/
    `GOVERNANCE` sidebar, driven by `config/navigation.ts`, wired into
    `(workspace)/layout.tsx` — every one of admin's 12+ pages renders it). Shop has
    **no nav component at all** — its top header nav and mobile bottom tab bar are both
    inlined directly inside `app/(main)/layout.tsx` (~260 lines, icon SVGs included), and
    `shop/components/navbar.tsx` is a dead unused file, same scaffold-leftover pattern as
    below. Kiosk has no persistent nav chrome at all (by design — full-screen flow
    screens), and its own `components/unithrift/shell-nav.tsx` copy is dead.
  - **Three dead scaffold components confirmed, not touched**: `{shop,kiosk}/components/
    navbar.tsx`/`shell-nav.tsx`, every app's `theme-switch.tsx` and `counter.tsx`, and
    kiosk's own `state-block.tsx`/`status-chip.tsx`/`responsive-table.tsx` copies — zero
    real imports anywhere in that app's `app/` tree for any of them (confirmed by grep,
    the same check that already caught kiosk's dead `shell-nav.tsx`/`theme-switch.tsx` in
    the 2026-10-04 session). `icons.tsx` stays alive only transitively, through admin's
    real `shell-nav.tsx`.
  - **Modals are not a custom component — every instance is HeroUI's own `<Modal>` +
    the shared `overlayMotionProps` from `variants.ts`**, already wired into all 9 real
    instances across shop/admin per Phase 3's close-out (confirm dialogs, seller-upgrade,
    refund/cashout approval, edit-profile, admin's lock/unlock and reject-refund). §5B.1a's
    "one base modal treatment" question is live: there's no wrapper to point a template at
    today, only the HeroUI primitive + the motion props — a real base `<ConfirmModal/>`
    likely needs to be built here, not just re-skinned.
  - **Real, reused, alive components**: admin's `chart-kit.tsx` (Recharts wrapper, 3
    analytics pages), `state-block.tsx`/`status-chip.tsx`/`responsive-table.tsx` (10 admin
    pages), shop's own copies of the same three (3 pages: wallet/sell/listings),
    `become-seller-banner.tsx`, `manual-top-up.tsx`, `topup-success-burst.tsx`; kiosk's
    `alpha-keypad.tsx`, `camera-capture-panel.tsx`, `kiosk-connection-guard.tsx`,
    `kiosk-idle-guard.tsx`, `qr-code.tsx` (all genuinely wired across welcome/buy/sell/
    return); `connection-status-banner.tsx` (duplicated per-app in shop+admin, same
    component logic copy-pasted rather than shared — worth collapsing into
    `packages/design-system` while it's being revamped anyway, not just re-skinned twice).
  - **Design-system package primitives** (`packages/design-system/react/`):
    `<StatusPill/>`, `<Skeleton/>`, `<LockerUnlockAnimation/>` — all real, all already
    inventoried above via `index.ts`'s own export list.
  - **No kiosk template exists at all yet** — `design/templates/` holds 16 admin-* and 9
    shop-* PNGs, zero kiosk-*. A real, standing gap from Phases 2/4 (not this phase's
    fault — those phases met their own definition of done without one), but it means
    every kiosk page/component this phase touches starts from zero template coverage,
    not a stale one.
- [x] **Pulled 3 real reference examples, saved to `design/templates/` per the reaffirmed
      rule** (captured live via Playwright, not hotlinked): `mascot-ref-b2b-directory.png`
      (stfo.io's mascot directory — Duo, Freddie, Tux, Freddy — the "mascot as the
      recognizable face of the product, appearing at specific moments" pattern this phase
      wants, not a logo); `mascot-ref-animal-brand-examples.png` (GraphicMama's "30
      Brilliant Animal Brand Mascot Examples" — warm/soft-shape style cues); `mascot-ref-
      delivery-illustration.png` (Dribbble "delivery mascot illustration" search — the
      closest real match to this product's own object-tied-character direction: a
      parcel/box character, a courier animal with a delivery van, warm flat-illustration
      palettes). Reasoning for the mascot concept itself is in §5B.1 below.

## 5B.1 — Animated mascot

- [x] **Design concept decided**: a canvas tote bag character with a face, two handles
      that double as "arms," and a small hanging price-tag charm — folding in two of the
      three suggested motifs (tote + price tag) and deliberately NOT the locker motif
      (already used three times elsewhere: `<AnimatedBackground/>`, `<BootLoader/>`,
      `<LockerUnlockAnimation/>`). Full reasoning: `docs/decisions/phase-5b-mascot-
      concept.md`. 3 real reference images pulled and saved to `design/templates/`
      (`mascot-ref-b2b-directory.png`, `mascot-ref-animal-brand-examples.png`,
      `mascot-ref-delivery-illustration.png`) plus a component-level template at
      `design/templates/components/mascot.png`, per the reaffirmed template rule.
- [x] **Built as SVG + Framer Motion**, `packages/design-system/react/mascot.tsx`,
      exported from the package's `index.ts`. One real, significant bug found and fixed
      building it, not just assumed working from a clean render — full detail:
      `docs/decisions/phase-5b-framer-motion-duplicate-instance.md`. Short version:
      `packages/design-system` and each consuming app install `framer-motion`
      independently (this repo is deliberately not an npm workspace), the two copies are
      not deduped, and a `repeat: Infinity` Framer keyframe animation sourced from the
      design-system-local copy silently never advances past its first frame — found by
      sampling `getComputedStyle(...).transform` across real frames, not by trusting a
      screenshot. Continuous idle motion (bounce, the price-tag's pendulum sway, the eye
      blink) is CSS `@keyframes` instead — the same proven mechanism
      `<AnimatedBackground/>` already uses, freeze rule copied verbatim (`prefers-reduced-
      motion` + `data-qa-mode` both pause it, identically). The one-shot "wave" and
      "celebrate" gestures ARE Framer — finite keyframe sequences, the class of animation
      proven to work through the duplicate instance. **This same bug almost certainly
      affects `<LockerUnlockAnimation/>`'s own pre-existing `repeat: Infinity` pulse
      rings — not independently re-verified on that component this session, flagged in
      the decision doc for a real follow-up rather than silently re-discovered later.**
- [x] **Used somewhere real**: kiosk `/welcome` (the idle/promo screen, §5B.2's own
      territory) — a one-shot greeting wave on mount (finite, ~750ms, reverts to idle via
      the PAGE's own timeout, not a timer the component owns itself — same architecture
      `<LockerUnlockAnimation/>` already established), then continuous idle bounce/blink/
      sway while waiting. Verified live end to end: idle motion genuinely progresses
      across real sampled frames (not just a passing screenshot), freezes identically
      under `prefers-reduced-motion` and under the real `NEXT_PUBLIC_QA_MODE=1` boot the
      visual suite uses, and `qa/tests/visual/kiosk-visual.spec.ts`'s existing
      `/welcome` baseline still passes (`npx playwright test --project=visual-kiosk
      --grep welcome` → 1 passed) — confirmed by also directly screenshotting the exact
      qa-mode-booted page to see the mascot is genuinely present, not just coincidentally
      under the diff-ratio tolerance. Empty states / success-moment placements
      (`/browse` no results, wallet top-up, etc.) and the tutorial (5B.4) are real,
      separate, NOT-yet-built extensions — not scattered in reflexively, per this
      checklist item's own instruction.
- [x] **Respects `prefers-reduced-motion`**: idle motion pauses (verified: identical
      computed transform across a 1.5s sample window under emulated reduced motion), not
      sped up — same CSS mechanism as every other continuous animation in this project.

## 5B.1a — Component-level template refind + revamp (owner-widened scope, 2026-10-12)

**This is its own real body of work, not a footnote to the page-level revamp.** Every item
below gets the same rigor as a page: find a real reference, save it to
`design/templates/components/<component-name>.png`, then rebuild/elevate the component
against it. Work from §5B.0's real component inventory, not this starter list — it's a
floor, not the ceiling:

- [x] **Nav bar(s)** — shop's top nav + bottom tab bar extracted out of inlined layout
      markup into `client/shop/components/unithrift/shop-nav.tsx` and genuinely elevated
      (working sliding pill/tab indicators, scroll-aware header shadow, tap/hover
      micro-interactions, wallet-balance pulse); admin's workspace nav (`shell-nav.tsx`)
      kept its existing shape but had a REAL bug fixed first (see below) that made its own
      active-indicator spring finally work for the first time. Kiosk confirmed to have no
      persistent nav chrome by design (full-screen flow screens) — no template needed.
      Real reference templates: `design/templates/components/navbar-ref-{21st-animated-
      sidebar,mockplus-tab-bar-roundup}.png`. Found and fixed a real, significant bug along
      the way, not just a style pass: both apps' ROOT `app/layout.tsx` wrapped the entire
      route tree in a pathname-keyed `<RouteTransition>`, which unmounted and remounted
      shop's header/bottom-nav AND admin's sidebar on every single navigation (confirmed
      live with a mount-time id probe) — meaning the `layoutId`-based active-tab/sidebar
      indicators could never actually slide, only teleport, since Phase 3. Fixed by scoping
      each page-transition to just its own route content, chrome rendered as a persistent
      sibling outside it. Full writeup + live verification (indicator genuinely interpolates
      across 13 sampled intermediate frames now): `docs/decisions/phase-5b-page-transition-
      remount.md`.
- [x] **Sidebar(s)** — admin's collapsible workspace sidebar IS `shell-nav.tsx`'s
      `AdminWorkspace`, the same component as the nav bar above — one template, one fix,
      not two. Shop/kiosk confirmed to have nothing sidebar-shaped (component inventory).
- [x] **Modals** — built a real base `<ConfirmModal/>` (no wrapper existed before, per the
      component inventory), against a saved reference
      (`design/templates/components/modal-ref-superdesign-confirm-dialogs.png`); migrated
      the 6 real confirm-style instances (admin top-ups/cashouts/transactions/monitor, shop
      item-confirm-purchase/profile-become-a-seller), left the 3 genuinely different-shaped
      ones alone on purpose (two star-rating review forms, profile's edit-form, admin's
      order-detail `<Drawer>`) — full reasoning and live verification:
      `docs/decisions/phase-5b-confirm-modal.md`.
- [x] **One more real, confirmed bug found and fixed while working through this list**:
      `<LockerUnlockAnimation/>`'s "opening"-state pulse rings, predicted frozen by the
      Mascot duplicate-framer-motion-instance finding (§5B.1), independently re-verified
      live and confirmed frozen, then fixed with the same CSS-`@keyframes` mechanism —
      `docs/decisions/phase-5b-framer-motion-duplicate-instance.md`.
- [x] **Everything else §5B.0's inventory surfaces** — buttons, cards, toasts, form
      fields, status chips, `state-block.tsx`/`status-chip.tsx`/`responsive-table.tsx`/
      `connection-status-banner.tsx` (duplicated per-app, each given its own deliberate
      collapse-or-leave call, not a blanket answer), `chart-kit.tsx`, `become-seller-
      banner.tsx`, `manual-top-up.tsx`/`topup-success-burst.tsx`, kiosk's `kiosk-
      connection-guard.tsx`/`kiosk-idle-guard.tsx`/`qr-code.tsx` — every one done, each
      with a saved template and a documented decision (elevated, or confirmed already
      at-bar and left alone):
  - `<ResponsiveTable/>` and `<ConnectionStatusBanner/>` collapsed into `packages/
    design-system` (no HeroUI provider-context risk, verified via source); a real bug
    fixed along the way (shop's `<ResponsiveTable/>` never got admin's own overflow fix).
    `<StatusChip/>`'s render shell collapsed, the per-app status-colour mapping stays
    local. `state-block.tsx` stays duplicated (the one real `<Button/>`/`<Card/>`
    provider-context risk, same class as `<ConfirmModal/>`) — both copies got a
    `<Mascot/>` empty-state cameo and a proper error icon instead. Full reasoning:
    `docs/decisions/phase-5b-shared-component-duplication.md`.
  - `chart-kit.tsx`: fixed a real bug found against the dataviz skill's own interaction
    guidance — `/analytics/orders` and `/analytics/verification` wiped the whole page to
    skeletons on every day-range refetch, not just first load. Verified by measurement
    (intercepted the API route, sampled real computed opacity across frames).
  - `become-seller-banner.tsx`: replaced a raw emoji + ad-hoc button styling with
    `<Mascot/>` and the real `.btn-cta` convention.
  - `manual-top-up.tsx`: was fully static; added `AnimatePresence` state transitions and
    a stepped entrance, verified by sampling real frame opacities.
    `topup-success-burst.tsx` reviewed and confirmed already at-bar (real Phase 3 care,
    left untouched).
  - Kiosk: `<KioskConnectionGuard/>` emoji swapped for a proper SVG icon; `<QrCode/>`
    elevated with a ticket-style corner-bracket frame, moved out of its one call site and
    into the component itself; `<KioskIdleGuard/>` has no visual surface of its own,
    confirmed its forced navigation already gets the standard `<PageTransition/>`
    treatment. Full reasoning: `docs/decisions/phase-5b-kiosk-guards-qr.md`.
  - Buttons/cards/toasts confirmed already at-bar (real, documented Phase 3 investment
    each) and left untouched; `.focus-ring` (used everywhere, including every form
    field) was the one real gap — had no transition at all — given one. Full reasoning:
    `docs/decisions/phase-5b-generic-primitives.md`.
  - Verified: `tsc --noEmit` clean on all three apps throughout; full `npm run
    test:visual` (34 tests, all three projects) re-run after the broadest change
    (`.focus-ring`) — 28 passed, 5 failed, every one the already-documented pre-existing
    real-data-drift class (confirmed fresh for the one new case, kiosk `buy/browse`,
    rather than assumed); one genuine test-data cleanup done (a pending top-up this
    session's own verification work had left behind, rejected via the real admin API).
- [x] Once a shared component's design changes, re-verify it didn't break any PAGE that
      renders it — done for every component above: `npm run test:visual`'s `visual-shop`/
      `visual-admin`/`visual-kiosk` projects re-run clean after each change (only
      pre-existing, already-documented, unrelated data-drift failures remain — `/reports`,
      `/users`, `shop-item-detail`).

## 5B.2 — Kiosk idle / promotional "what is this?" screen (elevate the existing attract loop)

- [x] **Not a new screen, elevated in place.** `/welcome`'s existing attract loop (Phase 4
      §4.2: admin-configurable slides, real recently-listed items, a QR code) kept its
      exact structure; the presentation around it got the cinematic push. Done together
      with §5B.3 below — one reference template, one decision doc, since the phase file's
      own reasoning already ties them together ("the richer background should be most
      visible" here). Full detail: `docs/decisions/phase-5b-cinematic-background-welcome.md`.
- [x] **Re-templated**: `design/templates/kiosk-welcome.png` — a real Dribbble "kiosk
      interface" search results capture, pulled live (not hotlinked). The MCP Playwright
      browser tool was hung this session (confirmed: even a plain `example.com` navigation
      timed out, same failure class a prior §5B.1a session already hit) — worked around the
      same documented way, a short-lived scratch script driving `chromium.launch()`
      directly. First kiosk-tier page template this project has ever had (the §5B.0 audit's
      own "zero kiosk-* templates" gap, closed for the one kiosk page this session touched).
- [x] **Content pipeline untouched** — `kioskAdSlidesApi.active()`, `renderSlide()`'s
      switch, `FALLBACK_SLIDES`, and all four slide components (`HowItWorksSlide`/
      `RecentItemsSlide`/`SafetySlide`/`QrSlide`) are byte-identical to before. Only the
      wrapper changed: `<AnimatedBackground intensity="cinematic"/>` (§5B.3), a richer
      per-slide crossfade (opacity+scale+y, 0.6s→0.8s), a bigger mascot (`h-16`→`h-24`)
      with a new CSS-only glow halo behind it, a one-shot first-mount "arrival" reveal
      (scale 0.94→1, `DURATION.slow`/`EASE.outSoft` — the same pairing kiosk's own
      page-transition variant already uses), and a staggered BUY/SELL entrance reusing
      shop's existing `.sale-shimmer` gradient-sweep technique (copied value-for-value into
      kiosk's own `globals.css`, same per-app CSS duplication convention already
      established for other cross-app treatments this phase).

## 5B.3 — Animated background, genuinely elevated

- [x] **New `intensity="cinematic"` tier added** (`packages/design-system/react/
      animated-background.tsx`) rather than raising `attract`'s own ceiling — keeps
      `ambient`(6%)/`attract`(10%)'s existing contracts frozen for every other caller
      (confirmed by grep: shop's landing + `/design-system` reference page are the only
      other callers, both on the untouched `ambient` default). `cinematic` raises the
      ceiling to **24%** opacity, shortens the pulse cycle 14s→8s so several grid cells read
      as live at once instead of the other tiers' deliberate one-at-a-time restraint, and
      adds two large soft radial-gradient "stage lighting" blobs on independent slow drift
      periods (140s/190s) + a shared 11s opacity breathe — reusing the exact same
      `--color-terracotta-600`/`--color-amber-600` tokens `.ab-cell-fill` already read, no
      new token added (`CLAUDE.md` §3 untouched). Still transform/opacity only, no
      `filter: blur()`, no canvas/WebGL/rAF — same hard performance contract as the rest of
      this component, both new layers gated entirely behind `intensity === 'cinematic'` so
      `ambient`/`attract` render the identical DOM they always have.
- [x] **Considered a third tier, built one** — reserved for `/welcome` specifically per the
      checklist's own suggestion, not stretched onto `attract`'s existing contract.
- [x] **QA-mode/reduced-motion freeze re-verified, not assumed** — the shared freeze rule
      (`prefers-reduced-motion` + `html[data-qa-mode="1"]`, both pausing +
      `animation-delay: -2s`) extended to cover the new `.ab-glow` layer and kiosk's own new
      `.mascot-halo`/`.sale-shimmer` button treatment. Measured live with the same method
      Phase 5 established (sample `getComputedStyle` twice, 2s apart, confirm identical):
      all four new animated properties (glow transform/opacity, halo transform, shimmer
      `background-position`) were byte-identical across 3 samples under both reduced-motion
      and real `data-qa-mode="1"` boots, and genuinely progressed every sample under normal
      conditions. Full numbers: `docs/decisions/phase-5b-cinematic-background-welcome.md`.

## 5B.4 — In-system tutorial ("how to use UniThrift")

- [x] **Placement decided via real investigation** (grepped both apps first — zero
      `onboard`/`tutorial`/`walkthrough` hits anywhere before this work; register()
      redirects straight to login with no welcome step; `/welcome`'s own 3-step explainer
      is a passive attract-loop slide, invisible the instant BUY/SELL is tapped). Real gap
      found: neither app ever explains the web<->kiosk handoff. Built BOTH halves, not
      one — shop's `<TutorialModal/>` (personal device, `localStorage`-persisted,
      auto-opens once) and kiosk's `<HowItWorksOverlay/>` (shared public device, purely
      opt-in, never auto-opens). Full reasoning: `docs/decisions/phase-5b-tutorial.md`.
- [x] **Content is the real flow, not invented**: Buy (browse → pay from wallet → 6-char
      pickup code → unlock at a kiosk) and Sell (list → rent a slot → 6-char seller code
      → drop off at a kiosk, photographed on drop-off → paid when it sells), phrased from
      "on your phone" (shop) vs. "standing at the kiosk" (kiosk) — copy grounded in the
      actual pages (`app/buy/confirm`, `app/sell/code`), not a generic tour.
- [x] **Skippable/dismissible, never blocks a returning user**: shop's Skip (or finishing
      the last step) persists a `localStorage` flag so it never auto-opens again on that
      browser, with a permanent manual "?" reopen in `<ShopNav/>`; kiosk's version is
      purely opt-in (a "How it works"/"What's this?" affordance on `/welcome`, `/buy/
      login`, `/sell/code`) since a shared device can't safely persist "seen it" per
      visitor — trivially satisfies "don't block a returning user" by never auto-showing
      at all. Two real bugs found and fixed building this (a `layoutId` nested inside a
      HeroUI `<Modal>` permanently blocked its own exit animation; `<Mascot/>`'s `Mouth`
      threw a transient `d="undefined"` console error on every mount) — both in
      `docs/decisions/phase-5b-tutorial.md`, along with why the shop auto-open needed a
      `QA_MODE` gate to avoid popping up over every existing visual-suite baseline.
      Verified: `tsc --noEmit` clean (shop, kiosk); full `npm run test:visual` (36 tests)
      — 31 passed, 5 failed, every failure confirmed (by reading the actual diff, not
      assumed) to be the same already-documented pre-existing data-drift class from
      prior sessions (`shop item-detail`, admin `/users`/`/reports`/`/analytics/orders`,
      kiosk `buy/browse`) — zero baseline updates needed for this work.

## 5B.5 — Animated loading screens (replace skeleton-only with real motion)

- [x] **One real Lottie, used consistently, with a deliberate replace-vs-augment call per
      surface.** `packages/design-system/react/loading-mark.tsx`: a hand-authored tote
      drop (three palette-token items fall into a terracotta canvas tote, which squashes on
      each landing): `<LoadingMark/>` + `<LoadingStage/>`. Templates first:
      `design/templates/components/loading-ref-dribbble-{skeleton-loading,loading-
      animation}.png`. **Replaced**: `<BootLoader/>`'s locker pulse (root boundary, can't
      know a shape), kiosk's 3 stock `<Spinner size="lg"/>`s + 2 bare-text Suspense
      fallbacks (new `<KioskLoading/>`, arm's-length scale), shop `/wallet`'s ledger
      spinner (it already swapped shape against its own `loading.tsx`). **Augmented**:
      all 21 nested `loading.tsx` AND each page's matching in-component fetch state keep
      their skeleton, with a zero-layout-space `<LoadingStage/>` chip using the same
      label on both halves, so the hand-over never pops. **Left bare, on purpose**:
      one-line inline placeholders, which a chip would only clutter. Every HeroUI skeleton's
      shimmer restyled globally in `theme.css` (warm, rest beat, staggered wave). Two real
      bugs found by measuring: shared sub-objects silently broke `lottie-web` (empty
      SVG, error swallowed), and Tailwind never scans `packages/design-system` (the chip
      rendered below the skeleton). Full reasoning, every measurement, and the open
      `@source` follow-up: `docs/decisions/phase-5b-animated-loading.md`.
- [x] **Content-shape matching kept.** Skeletons were not replaced by a generic loader.
      `/overview` keeps KPI tiles, tables keep rows, `/browse` keeps product cards, with
      the chip floating over each. Verified with three new visual baselines on three
      different shapes (`shop-browse-loading`, `admin-overview-loading`,
      `kiosk-buy-browse-loading`), each passing on independent re-runs. `<BootLoader/>`
      was seen live through the real root boundary on a kiosk **production** build
      (animating, frozen under reduced motion). Final full suite at `--workers=4`: 34
      passed, 4 failed (the documented drift set, each read by eye), 1 did not run.

## 5B.6 — Page-to-page transitions, genuinely elevated

- [x] **Richer, and the non-blocking guarantee re-verified as committed tests, not assumed.**
      Template first: `design/templates/components/page-transition-ref-m3-{transition-
      patterns,forward-backward,lateral,top-level}.png` + `page-transition-ref-dribbble-page-
      transition.png`. The enter leg got the richness (180ms → 320ms web, Material's emphasized
      decelerate/accelerate pair added to `theme.css`'s MOTION block, direction-aware slides,
      a light spring on kiosk steps). The **exit stayed 140ms web / 220ms kiosk exactly**:
      `mode="wait"` holds the next page for the exit and nothing else, so that is the only
      number bearing on Phase 3 §3.5, and it did not move. Rapid tap is now pinned by
      `qa/tests/{,admin-,kiosk-}page-transition.spec.ts` (second click wins, exactly one fully
      settled wrapper on the new route, the landed page answers the next click; kiosk also
      covers a double tap and browser-back inside the 220ms exit): 10/10, then 20/20 at
      `--repeat-each=2`. **Three real pre-existing bugs found and fixed:** (1) every exit since
      Phase 3 faded out the *destination* page, because Next's router context re-rendered the
      leaving element as the new route; fixed with a per-app `<FrozenRoute/>` frame, and the
      test was shown to fail without it. (2) Page transitions never honored
      `prefers-reduced-motion` (measured: 8px of motion under emulation), because the apps'
      `MotionConfig` lives in a different framer-motion copy; fixed inside `<PageTransition/>`.
      (3) The rapid-tap check had only ever been a scratch script. Full suite at
      `--workers=4`: 34 passed, 4 failed (the documented drift set, each re-read by eye),
      1 did not run, zero baseline updates. Full detail: `docs/decisions/phase-5b-page-
      transitions.md`.
- [x] **Decided: keep the web/kiosk split for magnitude, and add route kinds for shape.**
      Kinds: `top` (fade-through between top-level destinations: shop tabs, admin sidebar),
      `forward`/`back` (horizontal slides through a hierarchy: shop `/browse`→`/item/[id]`,
      `/history`→`/refunds/new`, every kiosk wizard step), `reset` (kiosk flow → `/welcome`,
      a crossfade because `/welcome` plays its own arrival). Resolved per navigation by
      `packages/design-system/react/route-motion.ts` from a small per-app route map. The M3
      reference changed the first plan: lateral slides between tabs were dropped, since M3
      reserves lateral for peer content inside one library, and this system's tabs and
      sidebar items are all top-level destinations. Reasoning:
      `docs/decisions/phase-5b-page-transitions.md`.

## 5B.7 — Full revamp pass across every existing page AND component

> **Superseded 2026-10-30 by `phases/PHASE-5D-full-redesign.md`** (owner: the current design
> is scrapped altogether). The work below restyled the current design and stays as history;
> its open items are not continued here.

- [~] Once 5B.1-5B.6's primitives (and 5B.1a's revamped shared components) exist,
      systematically revisit every route in Phase 2's checklist (all three apps) and
      apply the elevated motion language where it's actually warranted — this does NOT
      mean every page needs a mascot cameo or a background animation; most shop/admin
      pages should stay closer to their current restrained treatment (a dashboard full of
      bouncing characters would undermine "trustworthy," per `CLAUDE.md` §0's own brief)
      — use judgment on where richness serves the page vs. where it would just be noise.
      **In progress (2026-10-27), kiosk first:** `/buy`, `/sell/code` (+ `/sell`), `/return`'s
      code stage and `/buy/login` are revamped, each with a saved template and a passing,
      deliberately updated baseline (`04209e3`, `51416f4`). Shared pieces:
      `KioskScreenHeader`, `KioskSteps`, `CodeEntryScreen` in
      `client/kiosk/components/unithrift/`. Found on the way: no border-color utility had ever
      applied in the kiosk (an unlayered `*` rule), fixed in `b0edcc7`.
      **2026-10-29: the whole kiosk flow is done**: `/buy/browse`, `/buy/item/[id]`,
      `/buy/confirm`, `/buy/success`, `/sell/slot`, `/sell/place` and `/return`'s unlock,
      capture and done stages (`6b9547e`), each with a template saved first and a passing,
      deliberately updated baseline; shared pieces in `kiosk-task-screens.tsx`. Also shop
      `/auth/register`, `/refunds/new` (`2e9b8ff`) and admin `/kiosk-ads` (`51416db`), with
      templates. Found and fixed on the way: the kiosk's Tailwind never scanned
      `packages/design-system` (`9c9d9e1`), shop and admin had the same unlayered
      border-color rule as the kiosk (`37cc84d`), and the shop auth cards had been 235px
      wide since §5B.6 (`37cc84d`). Shop `/auth/login` followed (`364ab8d`). Remaining: the other templated shop/admin
      pages, with restraint, and the change-radius check below.
- [~] Every page touched here re-runs both new hard rules: a saved template reference and
      a passing `npm run test:visual` entry — update `design/baselines/` deliberately
      (`--update-snapshots`, reviewed by eye, per Phase 5 §5.4) once the new look is
      correct, never to paper over a layout bug.
      **Holding so far (2026-10-29):** all 15 routes revamped in §5B.7 so far (11 kiosk, 3 shop, 1 admin) have a saved template
      and a passing entry; every changed baseline was compared with `HEAD` by changed pixels
      and read side by side. Open until §5B.7's remaining pages are done.
- [ ] Confirm every component §5B.1a touched has been checked against every page that
      renders it, not just the one page it was templated/designed against — a shared
      component's change radius is every one of its call sites.

## Definition of done

- [ ] `docs/PROGRESS.md` updated: this phase marked complete, next phase named
- [x] Mascot exists, is used somewhere real (not just a design file), respects
      reduced-motion (§5B.1)
- [x] `/welcome` (kiosk idle/promo screen) visibly elevated, admin-configurable content
      pipeline unchanged (§5B.2)
- [x] Animated background has visibly more presence than the pre-revamp 6%/10% ceiling,
      QA-mode freeze re-verified (§5B.3 — `cinematic` tier, 24%)
- [x] A real, skippable in-system tutorial exists and covers both buy and sell flows
      (§5B.4 — shop `<TutorialModal/>` + kiosk `<HowItWorksOverlay/>`)
- [x] Loading states use real animation (Lottie or equivalent), not skeleton-only, where
      it was deliberately chosen to replace or augment the skeleton (§5B.5 —
      `<LoadingMark/>`/`<LoadingStage/>`/`<KioskLoading/>`, `<BootLoader/>` re-animated)
- [x] Page transitions are visibly richer, the rapid-tap-through non-blocking guarantee
      re-verified (§5B.6 — route-aware kinds, committed rapid-tap specs, three pre-existing
      bugs fixed)
- [x] Every shared component from §5B.0's real inventory (nav bar(s), sidebar(s), every
      modal, and the rest) has a saved template in `design/templates/components/` AND a
      deliberate revamp decision (elevated, or confirmed already at-bar and left alone)
      — not silently skipped (§5B.1a; the §5B.5 loaders added under the same rule)
- [ ] Every page touched has a saved template reference AND a passing visual-suite entry
      — no exceptions, per the two reaffirmed `CLAUDE.md` rules
- [~] `npm run test:visual` passes clean across the whole suite, not just the newly
      touched routes (a revamp that breaks an untouched page's baseline is not done)
      **2026-10-29:** 41/41 with each app's project run at `--workers=4` in turn. The single
      combined run at `--workers=4` failed twice on this machine (0.5-1.9 GB RAM free:
      `Test timeout ... while setting up "page"`, logins that never navigated, boot-loader
      captures), not on any pixel diff. Re-run combined on a machine with headroom.
