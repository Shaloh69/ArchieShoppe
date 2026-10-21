# §5B.5 — animated loading states

## What existed, measured first

- 24 `loading.tsx` files (3 app-root `<BootLoader/>` + 21 nested skeletons: 6 shop, 15
  admin; kiosk deliberately has only its root one, per Phase 3 §3.1). Every nested one is
  shape-matched to its page.
- Phase 3 §3.1 already proved route-level `loading.tsx` almost never shows in dev (no
  prefetch) and only fires in production on specific navigations, so **the loading state
  people actually see most is each page's in-component fetch skeleton**, not
  `loading.tsx`. Doing this phase only in `loading.tsx` would have animated something the
  owner would rarely see.
- Lottie (`lottie-react` 3.1.2 → `lottie-web` 5.13) was used in exactly one place,
  `<BootLoader/>`.
- Gaps found along the way: shop `/wallet`'s ledger showed a stock HeroUI `<Spinner/>`
  in-component while its own `loading.tsx` showed table-row skeletons for the same region
  (the two states already swapped shape); kiosk had three page-level stock `<Spinner
  size="lg"/>`s (`/buy/browse`, `/buy/confirm`, `/buy/item/[id]`) and two bare-text
  Suspense fallbacks (`/buy/confirm`, `/buy/success`); and no skeleton anywhere carried a
  `role="status"` for assistive tech.

## Templates (CLAUDE.md §1.1)

Captured live via Playwright before building (MCP Playwright failed to connect this
session; same documented `chromium.launch()` workaround):
`design/templates/components/loading-ref-dribbble-skeleton-loading.png` and
`loading-ref-dribbble-loading-animation.png`. The second's "object drops in, squashes on
landing, ground shadow reacts" loaders are the direct source of the motion below.

## One animation, used everywhere

`packages/design-system/react/loading-mark.tsx`: a hand-authored Lottie, three items
(amber, sage, teal) dropping one after another into a terracotta canvas tote, which
squashes on each landing and hops once it's full; 2.5s per play. The tote is
`<Mascot/>`'s own object, so the loader reads as the same brand rather than a fourth
locker motif. Colours are the `tokens.css` values baked as RGB (Lottie can't read CSS
variables). Same sourcing reasoning as Phase 3 (`phase-3-lottie-sourcing.md`).

- **`<LoadingMark size/>`**: the Lottie alone, decorative.
- **`<LoadingStage label>`**: wraps a page's shape-matched skeleton and floats a small
  chip (mark + the page's own words, e.g. "Loading refund requests…") over it,
  absolutely positioned so it takes **zero layout space**. `role="status"` +
  `aria-busy`. The chip's entrance waits 180ms, so a fast load never flashes it.
- **Freeze**: `useFrozenMotion()` holds the Lottie on a fixed still frame (54: the sage
  item mid-fall above the rim) under `prefers-reduced-motion` **and** QA mode, and
  doesn't render the Lottie until it knows, so it never autoplays one frame and then gets
  yanked to a still.
- **Bounded**: `loop={1}` (two plays, exactly 5s), under WCAG 2.2.2's 5-second threshold
  for auto-started motion. `lottie-react`'s own dev check flagged the first draft's 3
  loops, and the original `<BootLoader/>` (3 × 2s) had the same issue. After 5s the mark
  rests; the label and the skeleton sweep keep saying "still working."

## Which replaces which, and why

| Surface | Decision | Why |
|---|---|---|
| Root `app/loading.tsx` (`<BootLoader/>`, all 3 apps) | **Replace** its animation with the tote drop | It fires on any layout-crossing navigation, so it can't know a content shape; a branded hero is right. Swapping its locker pulse for the shared mark gives one motion vocabulary. |
| 21 nested `loading.tsx` **and** each page's matching in-component fetch skeleton | **Augment**: keep the skeleton, add `<LoadingStage/>` | The skeleton still does Phase 3's job (reserve the exact content shape, so no layout shift when data lands); the chip adds motion and words. Applied to **both** halves with the **same label**, so the route-level → in-component hand-over never makes the chip pop in or out. Shape-matching kept per page: a KPI-tile page keeps tiles, a table keeps rows. |
| Small inline placeholders (one stat value, a review count, `/sell`'s plan cards, `/settings`' two form fields inside already-rendered cards, `/reports`' secondary chart) | **Leave as a bare skeleton** | A chip over a one-line placeholder is noise; the page's primary region already carries one. |
| Shop `/wallet` ledger stock `<Spinner/>` | **Replace** with `LoadingRows` + label | Fixes a real pre-existing swap: its `loading.tsx` already showed rows for that region. |
| Kiosk's 3 stock spinners + 2 text fallbacks | **Replace** with `<KioskLoading/>` (mark at 128px + a `text-lg` label) | Kiosk is read at arm's length on a fixed portrait panel: skeleton detail doesn't carry there, and a spinner says nothing about the product. |
| Every HeroUI skeleton's shimmer (`theme.css`) | **Restyle globally** | A warm terracotta-tinted band with a rest beat, siblings staggered 90ms apart so a list reads as one wave. Global, not per-call-site, so route-level and in-component skeletons are identical everywhere (~40 call sites). |

## Two real bugs, found by measuring, not by reading the code

1. **Empty SVG, no error anywhere: shared object identity.** The first live check sampled
   6 chip frames and found **1 distinct**: the root `<svg>` existed, its layer group was
   empty. A bare `lottie-web` render of the same data worked, and so did a
   load → destroy → load replay. Patching `AnimationItem.prototype.checkLoaded` to
   surface swallowed exceptions found the cause: `TypeError: Cannot read properties of
   undefined (reading 'transform')` in `SVGShapeElement.searchShapes`, **on every load**.
   `lottie-web` tracks processed shape items **by object identity**
   (`searchProcessedElement`). One shared `tr` group-transform constant, reused in every
   group, made the second group look "already processed". `lottie-web` swallows this into
   a `config_error` event that `lottie-react` doesn't listen for. The bare test had passed
   only because `page.evaluate` JSON-serialises its argument, which breaks shared
   references. Fixed by making every reused piece a factory, plus a scratch walker that
   asserts the animation object has **0** sub-objects reachable twice (it found 76
   keyframe arrays shared between consecutive keyframes too; harmless, but copied anyway).
   **Rule for any future hand-authored Lottie here: no shared sub-objects.**
2. **The chip rendered below the skeleton, not over it: Tailwind never sees this
   package.** A `getComputedStyle` probe found the anchor's `top: 684px` (its static
   position) and its box-shadow `none`. No app's `globals.css` `@source`s
   `packages/design-system`, so a utility class used **only** in that package is never
   generated. `inset-x-0` and `bg-surface-bg-1/95` worked only because app code happens
   to use them too. Fixed the way `<Mascot/>`/`<AnimatedBackground/>` already work: the
   stage's own layout lives in its `STYLES` block, reading `theme.css` tokens directly.
   **Open follow-up, deliberately not bundled here**: whether to add an `@source` for
   the package to all three apps. That's the general fix, but it could suddenly activate
   dormant utility classes in every other design-system component, so it deserves its
   own pass with a full visual-suite run, same reasoning as the still-open framer-motion
   duplicate-instance follow-up.

## Verification

- `tsc --noEmit` clean: design-system, shop, admin, kiosk.
- Live scratch checks (`design/screenshots/_scratch-loading-check.ts`, request held open
  so the in-component state stays up, chip frames sampled 330ms apart): shop `/browse`,
  admin `/overview`, kiosk `/buy/browse` (portrait 1080×1920). **6/6 distinct frames**
  live with 8 `<path>`s drawn; **1/6** under emulated reduced motion, still drawn. Chip
  anchor measured at `top: 112px` inside the stage with the intended shadow.
- **`<BootLoader/>` seen through the real root boundary on a kiosk production build**,
  which was also the check that the Lottie survives a minified production bundle. It took
  four measured attempts, and each one taught the mechanism. Dev never prefetches, so a
  `loading.tsx` never shows instantly. The root boundary is keyed on the top-level
  segment, so `/buy/browse` → `/buy/item/x` (same `buy` segment) never re-suspends it.
  `router.prefetch()` defaults to a **full** prefetch, so the push resolved from cache in
  under 100ms. With no prefetch at all, Next keeps the old page up for the whole stall.
  What worked: `/welcome` → `/buy/item/[id]` after a **partial** prefetch
  (`kind: 'auto'`, what a `<Link>` viewport prefetch of a dynamic route does), with the
  RSC payload stalled 7s: boot loader attached, opacity 0.05 → 1 through kiosk's page
  transition, **6/6 distinct frames, 8 paths** live and **1/6** under reduced motion.
- Visual suite: three new baselines (`shop-browse-loading`, `admin-overview-loading`,
  `kiosk-buy-browse-loading`, via `expectLoadingStateScreenshot()` in
  `_visual-helpers.ts`), written on the first run and **passing on an independent second
  run** (and a third), so they're deterministic under QA mode. **A correction, caught at
  session end:** an earlier "QA mode confirmed in the served HTML" check grepped the page
  for `data-qa-mode="1"`, but `<Mascot/>`/`<AnimatedBackground/>` render `<style>` blocks
  whose `html[data-qa-mode="1"] …` selectors match that string on every page, QA or not.
  The reliable check reads the `<html …>` tag itself. The suite's QA mode stands on other
  evidence. The servers were launched with `NEXT_PUBLIC_QA_MODE=1`. The shop tutorial,
  which auto-opens whenever QA mode is off, never appeared over any shop baseline. And the
  JS-driven Lottie held one identical frame across three runs, which only `useFrozenMotion`
  does (Playwright's own animation disabling reaches CSS only).
- **Final full suite, `--workers=4`, warm QA-mode servers: 34 passed, 4 failed, 1 did not
  run.** The four are exactly the documented pre-existing data-drift set, each read by eye
  rather than assumed: shop item-detail; admin `/reports` (captured fully loaded with no
  chip, its 30-day window rolled to today) and `/analytics/orders`; kiosk buy flow (its
  `/buy/browse` capture is the loaded grid, with 2 active items in the dev DB vs. the
  baseline's 5). "Did not run" is the serial kiosk sell flow, skipped after that buy-flow
  failure. Zero baseline updates for existing routes.
- **Concurrency, measured, not a regression.** At the default worker count (~20),
  several admin routes timed out intermittently, with a different set each run: a 5s
  screenshot timeout, a 15s login timeout, 30s test timeouts. None was a pixel diff.
  Running `visual-admin` alone at `--workers=4` gave 16 passed and only the 2 drift
  failures. One of the runs also followed an edit to the design-system `index.ts` barrel
  that every page imports, which forced Turbopack to recompile every route under that
  load. Shop `/wallet`'s one "two consecutive stable screenshots" failure passed 4/4 in
  isolation. Worth knowing for every future session: on this machine the dev-server
  visual suite is reliable at `--workers=4` and flaky at the default.
