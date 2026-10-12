# Real bug found while doing §5B.1a nav/sidebar work: root-level `<RouteTransition>` was remounting every app's persistent chrome on every navigation

**Date:** 2026-10-12
**Status:** fixed in both `shop` and `admin`, verified live. Found while extracting shop's
inlined nav into `<ShopNav/>` — before building anything new on top of it, checked whether
the persistence a new entrance/active-indicator animation would assume actually held, per
`CLAUDE.md` §8 ("if a phase file's instructions conflict with something you discover in the
actual repo, the repo wins").

## What was assumed

The §5B.0 audit (`phases/PHASE-5B-design-motion-revamp.md`) described admin's page-transition
wiring as: *"a second, narrower one inside admin's own workspace shell,
`client/admin/app/(workspace)/page-transition.tsx` (wraps just the `(workspace)/*` subtree
inside the sidebar chrome, so the sidebar itself doesn't re-animate on every nav)."* That
description was wrong — not about where the file lives, but about what it actually achieves,
because it didn't account for the ROOT layout's own transition also being in play.

## What was actually true

Both `client/shop/app/layout.tsx` and `client/admin/app/layout.tsx` wrapped their entire
`{children}` in `<RouteTransition>` (`@unithrift/design-system/react`'s `<PageTransition
routeKey={pathname}>`, an `AnimatePresence mode="wait"` keyed by the full pathname). Since
`children` at the ROOT is the fully resolved subtree for the matched route — including
`(main)/layout.tsx`'s or `(workspace)/layout.tsx`'s own persistent chrome, not just the leaf
page — the ROOT transition's `key={routeKey}` change on every navigation forced a full
unmount+remount of **everything below it**, nav chrome included, on every single page change.

Confirmed live both ways (scratch scripts, gitignored, not committed —
`design/screenshots/_scratch-check-shop-nav-remount.ts` /
`_scratch-check-admin-sidebar-remount.ts` / `_scratch-check-indicator-slides.ts`): stamped a
random id on the header/`<aside>` at mount, clicked a real nav link, and checked whether the
id survived.

- **Shop**: header and bottom-nav both remounted (`id` gone) on a real client-side nav from
  `/browse` to `/wallet`.
- **Admin**: the sidebar (`<aside>`) ALSO remounted on a real nav from `/overview` to
  `/transactions` — despite `(workspace)/page-transition.tsx` existing specifically to avoid
  that. It couldn't, because it sat INSIDE the same root-level remounting boundary as
  `<AdminWorkspace/>` itself.

**Knock-on effect, also confirmed, not assumed**: `shell-nav.tsx`'s active-item indicator
(`motion.span layoutId="sidebar-indicator"`) and the shop bottom-nav's own
`layoutId="tab-indicator"` are shared-layout animations — they need the PREVIOUS instance to
still be in the DOM so Framer can interpolate between the old and new position.
`AnimatePresence mode="wait"` never lets the old and new keyed nodes coexist, so across a
real full remount the indicator could only ever teleport to its new position, never actually
slide — the code looked like a working spring animation and never was one, since the moment
this feature was built (Phase 3, admin; Phase 5B §5B.0, shop extraction point).

Also found, same root cause: `(workspace)/page-transition.tsx` itself was a plain,
**unkeyed** `motion.div` with `initial`/`animate` but no `AnimatePresence`/`key` at all — it
only appeared to re-animate per page because the OUTER root transition was remounting it
(and everything around it) wholesale every navigation. Fixing the root issue in isolation
would have silently killed the inner page-content fade entirely (nothing left to remount it).

## The fix

Both apps, same shape:

1. Removed `<RouteTransition>` from the ROOT `app/layout.tsx` — it no longer wraps
   `{children}` with anything pathname-keyed.
2. Each route GROUP that wants a transition now owns a correctly-scoped one, wrapping only
   its own page content, with any persistent chrome rendered as a sibling OUTSIDE it:
   - `client/shop/app/(main)/layout.tsx`: `<ShopNav/>` (new, extracted — see
     `docs/decisions/phase-5b-component-inventory.md`) sits outside; `<PageTransition
     routeKey={pathname} variant="web">{children}</PageTransition>` (the shared
     design-system component, not a local reimplementation) wraps just the page.
   - `client/admin/app/(workspace)/page-transition.tsx`: rewritten to be a thin
     `usePathname()` + the shared design-system `<PageTransition>`, properly keyed now.
     `<AdminWorkspace/>` (the sidebar) already lived outside it in
     `(workspace)/layout.tsx` — now that actually matters.
   - `client/{shop,admin}/app/auth/layout.tsx`: each gained its own `<RouteTransition>`
     (reusing the existing per-app adapter, now only used here) so the auth flow — login,
     and shop's login↔register — keeps the transition it had before. Both are standalone,
     chrome-free routes, so there's nothing for this to wrongly remount.
   - `client/shop/app/(design-system)/design-system/page.tsx`: a single, dev-only reference
     route — no sibling page to transition to/from, left without one, deliberately.

## Verified, not assumed

- Both remount probes above now show the id surviving a real nav click (persisted: `true`).
- A third scratch probe (`_scratch-check-indicator-slides.ts`) sampled the admin sidebar
  indicator's `getBoundingClientRect().top` via `requestAnimationFrame` across a real nav
  click: 13 distinct intermediate values over ~250ms (128px → 166px, spring easing) — it
  now genuinely slides, confirmed live, not just "should work now."
- `npx tsc --noEmit` clean on both `client/shop` and `client/admin`.
- Full `visual-shop` + `visual-admin` Playwright suites re-run clean: 26 passed, 2 failed —
  both pre-existing, unrelated, already-documented data-drift cases (`docs/PROGRESS.md`):
  `/reports`' 30-day rolling chart window moving with real date/order data, and
  `shop-item-detail`'s `realActiveItemId()` helper picking up whichever real item is
  currently "newest" in the shared dev DB. Reviewed both diffs by eye — admin chrome (sidebar,
  header) shows zero pixel difference in the `/reports` diff; the `item-detail` diff is
  entirely real content (different item's title/price/reviews), not a layout shift from this
  change.

## Not done / out of scope here

- The baselines affected by ordinary data drift (`/reports`, `shop-item-detail`) were not
  re-captured as part of this fix — that's a deliberate, reviewed `--update-snapshots` call
  per Phase 5 §5.4's own convention, not bundled into an unrelated architecture fix.
- `kiosk-visual.spec.ts`'s `/buy` deep-flow test had a real, separate leak (its `finally`
  cleanup only ran when an order was reached, so a failure at the `kiosk-buy-browse` step
  left the fixture's item behind permanently) — found and fixed in the same session because
  it had just broken `shop-item-detail`'s baseline by changing which item is "newest." Fixed
  in `qa/tests/visual/_kiosk-fixture.ts` (new `cleanupKioskBuyItem`) +
  `qa/tests/visual/kiosk-visual.spec.ts`. Unrelated to the remount bug itself, noted here
  only because it was found in the course of verifying this fix.
