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

- [ ] Re-read `packages/design-system/react/animated-background.tsx`,
      `page-transition.tsx`, `variants.ts`, and `boot-loader.tsx` in full before changing
      anything — confirm the summary above still matches the real code (it may have
      drifted since this file was written).
- [ ] Inventory every current `loading.tsx` (Phase 3 §3.1 built ~21 of them, skeleton-only)
      and every place `<PageTransition/>` is actually wired in, so the revamp has a real
      checklist of what to touch rather than a guess.
- [ ] Inventory every shared/reused component across all three apps — nav bar(s), sidebar(s)
      (admin's collapsible workspace sidebar is a distinct component from shop/kiosk's own
      nav), every modal (confirm dialogs, the upgrade-to-seller modal, refund/cashout
      confirmations, etc.), buttons, cards, toasts, form fields, the kiosk `<AlphaKeypad/>`
      and `<CameraCapturePanel/>` — a real list, read from the actual component
      directories (`client/*/components/`, `packages/design-system/react/`), not guessed
      from memory. This list is what §5B.1a's checklist is built from.
- [ ] Pull 2-3 real reference examples for "mascot + animated brand character" treatments
      done well in a warm/tactile palette (not a generic SaaS mascot) — save them to
      `design/templates/` per the reaffirmed rule above, same as any other template
      research in this project.

## 5B.1 — Animated mascot

- [ ] Design concept: a simple, charming character that fits "small trustworthy campus
      consignment shop" (`CLAUDE.md` §0) — not a generic blob mascot. Consider something
      literally tied to the product (a tote bag, a locker, a price tag) with a face,
      consistent with the warm terracotta/beige palette already locked.
- [ ] Build it as SVG + Framer Motion (micro-interactions: idle bounce/blink, a wave,
      a celebratory pose) or Lottie (`lottie-react`, already in every app's
      `package.json`) — whichever the concept actually needs; don't force Lottie if a
      simpler SVG+CSS/Framer approach reads better and is cheaper to maintain.
- [ ] Define where it actually appears — at minimum the kiosk idle screen (5B.2) and the
      tutorial (5B.4); consider empty states (`/browse` no results, `/listings` no items)
      and success moments (wallet top-up, order confirmed) as natural extensions, but
      don't scatter it everywhere reflexively — it should feel like a character that shows
      up at specific, earned moments, not decoration on every screen.
- [ ] Respect `prefers-reduced-motion` the same way every other animation in this project
      already does (Phase 1 §1.4) — idle motion pauses, it doesn't just play faster.

## 5B.1a — Component-level template refind + revamp (owner-widened scope, 2026-10-12)

**This is its own real body of work, not a footnote to the page-level revamp.** Every item
below gets the same rigor as a page: find a real reference, save it to
`design/templates/components/<component-name>.png`, then rebuild/elevate the component
against it. Work from §5B.0's real component inventory, not this starter list — it's a
floor, not the ceiling:

- [ ] **Nav bar(s)** — shop's top nav, admin's workspace nav, kiosk's (if any) — these are
      visually distinct components per app, each needs its own template and its own pass,
      not one generic "nav bar" treatment copy-pasted three times.
- [ ] **Sidebar(s)** — admin's collapsible workspace sidebar (`OPERATIONS`/`ANALYTICS`/
      `GOVERNANCE` groups) is the real one in this codebase; confirm whether shop/kiosk
      have anything sidebar-shaped before assuming they need this too.
- [ ] **Modals** — every confirm dialog (lock/unlock, reject refund, remove listing), the
      seller-upgrade modal, the edit-profile modal, and any other overlay-pattern UI.
      Modals share a LOT of structural DNA across this codebase (per the component
      inventory) — look for whether one well-designed base modal treatment can serve all
      of them with per-instance content, rather than redesigning each confirm dialog from
      scratch.
- [ ] **Everything else §5B.0's inventory surfaces** — buttons, cards, toasts, form
      fields, status chips, the kiosk `<AlphaKeypad/>`, `<CameraCapturePanel/>`,
      `<LockerUnlockAnimation/>` — each real, reused component gets its own template and
      its own deliberate revamp decision (elevate it, or confirm it's already at the right
      bar and leave it — not every component needs to change just because this phase
      exists).
- [ ] Once a shared component's design changes, re-verify it didn't break any PAGE that
      renders it — this is exactly what `npm run test:visual` is for; a component change
      is real work whether or not it has its own entry in the visual suite, because it
      shows up inside dozens of entries that already do.

## 5B.2 — Kiosk idle / promotional "what is this?" screen (elevate the existing attract loop)

- [ ] This is NOT a new screen — `/welcome`'s attract loop already exists (Phase 4 §4.2:
      4 admin-configurable slides, real recently-listed items, a QR code, the
      `<AnimatedBackground intensity="attract"/>`). The owner's ask is to make it
      genuinely cinematic rather than a slow content carousel — this is where the mascot
      (5B.1) most naturally lives, and where the richer animated background (5B.3) should
      be most visible, since it's the one screen designed to catch a passing glance.
- [ ] Re-template this screen specifically — find a real reference for a kiosk/retail
      attract-loop done well (motion-forward, not just a slideshow), save it.
- [ ] Keep the existing admin-configurable content pipeline (`KioskAdSlide`,
      `/api/kiosk-ad-slides`) intact — this is a presentation-layer revamp of how those
      slides render, not a rebuild of the content system itself (no contract changes,
      `CLAUDE.md` §2).

## 5B.3 — Animated background, genuinely elevated

- [ ] Current ceiling is 10% opacity (`intensity="attract"`) / 6% (`"ambient"`) — both
      read as barely-there on a real screen. Push the visual richness meaningfully further
      (more visible motion, more presence) while keeping it from competing with
      foreground content for attention — this is a real design judgment call, not a
      formula; look at the real running app at each step, not just the component in
      isolation.
- [ ] Consider a third intensity tier if `ambient`/`attract` isn't enough range (e.g. a
      genuinely bold variant for 5B.2's idle screen specifically) rather than stretching
      the existing two variants past what they were designed for.
- [ ] Still needs the Phase 5 QA-mode freeze (`data-qa-mode="1"` → deterministic frame) to
      keep working exactly as before — re-verify with the same measurement method Phase 5
      used (sample computed styles twice, confirm identical), don't just assume a bigger
      animation still freezes cleanly.

## 5B.4 — In-system tutorial ("how to use UniThrift")

- [ ] Decide placement via real investigation, not a guess: most natural fit is the kiosk
      (first-time flow guidance before BUY/SELL), but shop's own first-time user
      experience may also need one — look at what exists today (is there any onboarding
      at all right now?) before deciding scope.
- [ ] Content: the real BUY flow (browse → pay → pickup code → unlock) and real SELL flow
      (list → locker slot → drop off → seller code), in plain language — reuse the
      3-step "How UniThrift works" explainer slide already built for `/welcome` (Phase 4
      §4.2) as a starting reference, not a replacement for a fuller walkthrough.
- [ ] Should be skippable/dismissible and not block a returning user who already knows the
      system — a tutorial that can't be gotten past is a worse UX than no tutorial.

## 5B.5 — Animated loading screens (replace skeleton-only with real motion)

- [ ] Phase 3 §3.1 built ~21 route-level `loading.tsx` files, all skeleton-shape-only
      (deliberately matching each destination page's real layout, per that phase's own
      reasoning) — the owner's ask is for actual ANIMATED loading states, which Lottie was
      originally stocked for (`CLAUDE.md` §2) and is currently used in exactly one place
      (`<BootLoader/>`). Build/source a real Lottie animation (or a Framer-driven one) that
      fits the palette and use it consistently across loading states, replacing or
      augmenting the skeleton approach — don't just add a spinner on top of the skeletons,
      decide deliberately which replaces which and why.
- [ ] Keep the real content-shape-matching insight from Phase 3 §3.1 (a KPI-tile loading
      state shouldn't use a product-card skeleton) — animated doesn't mean "one generic
      spinner everywhere."

## 5B.6 — Page-to-page transitions, genuinely elevated

- [ ] Current `<PageTransition/>` is a 140ms fade+slight-rise (`variant="web"`) / a
      heavier kiosk variant (`variant="kiosk"`) — both deliberately restrained per Phase
      3's own "never block input" rule (§3.5). Elevate the visual richness (more
      expressive easing, more presence) while keeping that same non-blocking guarantee —
      re-verify the rapid-tap-through check Phase 3 already built (two real clicks in
      quick succession, confirm the second one wins and the page stays interactive) still
      holds after the transition gets richer, don't just assume it does.
- [ ] Consider whether `web` vs `kiosk` is still the right two-variant split, or whether
      different route TYPES (e.g. a modal-like drill-down vs. a top-level nav change)
      deserve their own transition language — a real design judgment call, make it and
      document the reasoning in `docs/decisions/`.

## 5B.7 — Full revamp pass across every existing page AND component

- [ ] Once 5B.1-5B.6's primitives (and 5B.1a's revamped shared components) exist,
      systematically revisit every route in Phase 2's checklist (all three apps) and
      apply the elevated motion language where it's actually warranted — this does NOT
      mean every page needs a mascot cameo or a background animation; most shop/admin
      pages should stay closer to their current restrained treatment (a dashboard full of
      bouncing characters would undermine "trustworthy," per `CLAUDE.md` §0's own brief)
      — use judgment on where richness serves the page vs. where it would just be noise.
- [ ] Every page touched here re-runs both new hard rules: a saved template reference and
      a passing `npm run test:visual` entry — update `design/baselines/` deliberately
      (`--update-snapshots`, reviewed by eye, per Phase 5 §5.4) once the new look is
      correct, never to paper over a layout bug.
- [ ] Confirm every component §5B.1a touched has been checked against every page that
      renders it, not just the one page it was templated/designed against — a shared
      component's change radius is every one of its call sites.

## Definition of done

- [ ] `docs/PROGRESS.md` updated: this phase marked complete, next phase named
- [ ] Mascot exists, is used somewhere real (not just a design file), respects
      reduced-motion
- [ ] `/welcome` (kiosk idle/promo screen) visibly elevated, admin-configurable content
      pipeline unchanged
- [ ] Animated background has visibly more presence than the pre-revamp 6%/10% ceiling,
      QA-mode freeze re-verified
- [ ] A real, skippable in-system tutorial exists and covers both buy and sell flows
- [ ] Loading states use real animation (Lottie or equivalent), not skeleton-only, where
      it was deliberately chosen to replace or augment the skeleton
- [ ] Page transitions are visibly richer, the rapid-tap-through non-blocking guarantee
      re-verified
- [ ] Every shared component from §5B.0's real inventory (nav bar(s), sidebar(s), every
      modal, and the rest) has a saved template in `design/templates/components/` AND a
      deliberate revamp decision (elevated, or confirmed already at-bar and left alone)
      — not silently skipped
- [ ] Every page touched has a saved template reference AND a passing visual-suite entry
      — no exceptions, per the two reaffirmed `CLAUDE.md` rules
- [ ] `npm run test:visual` passes clean across the whole suite, not just the newly
      touched routes (a revamp that breaks an untouched page's baseline is not done)
