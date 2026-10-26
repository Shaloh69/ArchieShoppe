# Phase 5B §5B.6: page transitions, route-aware and fixed

**Date:** 2026-10-22. **Status:** built, verified, pinned by tests.

## Decision

The old split was one variant per surface: `web` (a fade+rise) and `kiosk` (a fade+scale),
and every navigation on a surface looked the same. **It is now two axes, not one:**

| | `web` (shop, admin) | `kiosk` |
|---|---|---|
| **`top`**: between top-level destinations | fade-through: out 140ms, in 320ms from `scale .985, y 6` | fade-through: out 220ms, in from `scale .97` |
| **`forward`**: one level deeper | slide in from `x 24`, old page leaves to `x -16` | slide in from `x 72` with a light spring, old page leaves to `x -40` |
| **`back`**: return to where you drilled in from | mirror of `forward` | mirror of `forward` |
| **`reset`**: kiosk flow → `/welcome` | (not used) | crossfade only; `/welcome` plays its own arrival |

- The **surface** (web vs kiosk) sets the magnitude. A phone on student mobile data needs
  small, quick moves. A 1080px portrait panel read from arm's length needs bigger, slower
  ones. That part of Phase 3 §3.4's reasoning still holds, so the split stays.
- The **route kind** sets the shape. It is resolved per navigation by
  `packages/design-system/react/route-motion.ts` from a small per-app route map, and
  passed to both the entering and the leaving page through AnimatePresence `custom`.

### Why these kinds, and why not lateral slides between tabs

Reference: Material 3's transition patterns, captured live to
`design/templates/components/page-transition-ref-m3-{transition-patterns,forward-backward,lateral,top-level}.png`
(plus `page-transition-ref-dribbble-page-transition.png`).

My first plan was a lateral slide between shop's tabs and admin's sidebar items, following
the direction the nav indicator moves. The reference argued against it. M3 uses **top level**
(a fade-through) for navigation bar, rail and drawer destinations, *"since the content of top
level destinations isn't necessarily related"*. **Lateral** is for peer content inside one
library (tabs within a page). This system has no routed peer tabs: shop's six tabs and
admin's sixteen sidebar items are all top-level destinations. So they fade through, and the
sliding indicator in the chrome is what carries the sense of direction.

**Forward/backward** is where a horizontal slide is right: moving between levels of a
hierarchy. That covers shop `/browse` → `/item/[id]` and `/history` → `/refunds/new`, and
**every kiosk step**. The kiosk's buy and sell flows are linear wizards, so each step's level
is its position in the flow, not its URL depth (`/buy/item/[id]` → `/buy/confirm` is one step
forward despite being one segment shallower).

`back` needs care. Climbing a level only counts as `back` when it returns to the page you
came from: the entry's declared `parent`, or a browser popstate. Jumping from an item detail
straight to the Wallet tab is a top-level move and fades through. Admin has no route map at
all: every admin route is a sidebar destination, and order detail is a `<Drawer>`, not a route.

### Richness without blocking input

Phase 3 §3.5's rule is that no animation blocks input. `mode="wait"` holds the next page
for the leaving page's exit and nothing else, so **only the exit duration bears on that
rule, and it did not move**: 140ms web, 220ms kiosk, exactly as before. All the added
richness is in the enter leg (180ms → 320ms web), which never blocks: the new page is
interactive the moment it mounts. The easing is Material's emphasized pair, added to
`theme.css`'s MOTION block as `--ease-enter-emphasized` / `--ease-exit-emphasized` (motion
tokens, not colour; `CLAUDE.md` §3 untouched). A screen arrives fast and settles long; it
leaves by gathering speed.

## Three real bugs found while doing this, all pre-existing

1. **Every exit since Phase 3 faded out the wrong page.** Tagging each wrapper's identity per
   painted frame showed the leaving wrapper already holding the *destination's* content
   ("History", or `/history`'s "Loading your orders…") for its whole exit. A layout's
   `children` render whatever route Next's `LayoutRouterContext` currently points at, so the
   element AnimatePresence keeps for the exit re-rendered as the new route. The visible
   result: click, the content snaps to the new page, fades out, then fades in again. Fix:
   each app's `app/frozen-route.tsx` holds that context still while its page is not
   `present`, passed as `<PageTransition frame={FrozenRoute}/>`. A present page keeps
   following live context, so search-param changes and `router.refresh()` still reach it.
   - Presence is read inside the design-system (`PresenceFrame`), not in the app.
     `useIsPresent()` only sees the AnimatePresence of its own framer-motion copy, and the
     apps' copy is not the package's (the duplicate-instance issue already on record).
     Called from the app, it would always answer "present".
   - Uses a Next internal module (`next/dist/shared/lib/app-router-context.shared-runtime`,
     Next 15.5.24); the context has no public export. A Next upgrade could break it, which
     is why it is pinned by a test that fails without it (verified: removing the frame made
     the test fail with "Loading your orders…" where "Find a Deal" belonged).
2. **Page transitions never honored `prefers-reduced-motion`.** Measured under emulation
   before any change: the wrapper still moved 8px on every navigation (21 frames of
   transform). Each app's `<MotionConfig reducedMotion="user">` comes from the app's
   framer-motion copy, which never reaches the design-system's motion components. Fix: a
   `MotionConfig` inside `<PageTransition/>`, from the same copy. Reduced now means
   opacity-only fades; transforms jump straight to their endpoints while the page is
   transparent, so no in-between position is ever painted.
3. **The rapid-tap guarantee was never a test.** Phase 3 checked it once with a scratch
   script. It is now three committed specs (below).

## Measurement notes worth keeping

- **Read frames after paint, not inside rAF.** A plain rAF sampler showed one-frame blips
  (the leaving page snapping back to opacity 1, the new one dropping to 0) right as each
  animation ended. Sampling after paint (rAF, then a MessageChannel task) showed a clean,
  monotonic fade. The blips were framer-motion's WAAPI hand-off being read mid-frame; they
  are never painted.
- **On the commit frame, the leaving page looks settled.** The URL changes on the same
  commit that starts the exit, but framer moves the old page one frame later. So a
  "settled" check that only counts wrappers and reads opacity passes on the *old* page. The
  wrapper now carries `data-route-key`, and the helpers require it to match the URL.
- **`reducedMotion` is not a Playwright `use` fixture.** `test.use({ reducedMotion })` is
  silently ignored (matchMedia stayed false). It goes through `contextOptions`, and the
  spec asserts the emulation is real before trusting a pass.
- **Click only after hydration.** On cold dev servers under parallel workers, a click
  before React owns the page is a full document load: no transition, mounted as `top`. The
  helpers wait for React's fiber on the wrapper, and `routeMotion()` checks a marker on
  `window` survived, so a hard reload fails loudly instead of reading as a wrong kind.
- **Turbopack sometimes misses edits in `packages/design-system`.** Kiosk once served a
  stale build after an edit; later shop and admin served a stale *server* graph against a
  fresh client one (React logged an attribute hydration mismatch, and React does not patch
  attributes). A dev-server restart fixed both. If a design-system change "doesn't apply" in
  one app, check for that warning before debugging the code. This joins the two existing
  cross-package follow-ups (framer-motion duplication, Tailwind not scanning the package).

## Verification

- `qa/tests/page-transition.spec.ts` (shop: rapid tap, the leaving page keeps its own
  content, route kinds `forward`/`back`/`top`, reduced motion paints no in-between
  transforms), `qa/tests/admin-page-transition.spec.ts` (rapid sidebar clicks, leaving
  page), `qa/tests/kiosk-page-transition.spec.ts` (double tap, browser back inside the 220ms
  exit, kinds `forward`/`back`/`reset`, a 72px slide never widens the page). Shared probes
  live in `qa/tests/_page-transition-helpers.ts`. **10/10 passing, then 20/20 at
  `--repeat-each=2`.**
- Filmstrip by eye, kiosk `/buy` → `/buy/login` at 1080x1920: the pickup-code card slides
  left and fades, "Buy Something Now" arrives from the right and settles centred.
- `tsc --noEmit` clean in shop, admin, kiosk and the package.
- Full visual suite at `--workers=4`: 34 passed, 4 failed, 1 did not run. That is the same
  set as §5B.5, each re-read by eye: shop item-detail and kiosk `/buy/browse` are inventory
  drift (a different newest item; 2 active items vs 5), admin `/reports` and
  `/analytics/orders` are the rolling chart window. Zero baseline updates.

## Noticed, not fixed here

Kiosk `/buy/login`'s "Email"/"Password" field labels are nearly invisible. That is present
in the committed baseline too, so it predates this work. It is a contrast fix for §5B.7's page
pass, not a transition change.

## Addendum, 2026-10-26: FrozenRoute is browser-only

Everything above was verified in dev (Turbopack). The first production build after it, at
the Phase 5C deploy, failed on every page using `FrozenRoute`. On the server, Next's webpack
externals make `next/dist/shared/lib/app-router-context.shared-runtime` a runtime require.
That loads a second copy of the context, built with the apps' React 18, whose Provider the
router's React 19 rejects. Server rendering never has a leaving page, so `FrozenRoute` now
passes children through there (`c5510be`); in the browser the import is the router's own
module. Verified against a production build: the shop's page-transition spec, 4/4. Rule
taken from it: run `next build` for all three apps before a deploy, not just the dev suite.
