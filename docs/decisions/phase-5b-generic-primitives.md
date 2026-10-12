# Phase 5B §5B.1a — buttons, cards, toasts, form fields

**Date:** 2026-10-12

## What exists today, checked rather than assumed

There is no `<Button/>`/`<Card/>`/`<Input/>` wrapper component anywhere in this codebase —
every app reaches for HeroUI's own primitives directly, styled through a small set of
shared Tailwind utility classes (`.btn-cta`/`.btn-brand`/`.btn-soft`/`.btn-ghost`,
`.card-elevate`/`.product-card`, `.focus-ring`), each duplicated per-app in
`client/{shop,admin,kiosk}/styles/globals.css` rather than centralised (the Phase 1 token
layer IS centralised in `packages/design-system/theme.css`; these interaction classes
are not — a real, pre-existing gap, not introduced this session).

Reviewed each category against real code, not memory, before deciding where to spend this
bucket's effort:

- **Buttons** — already carry real Phase 3 investment: a global `:active { transform:
  scale(0.97); transition: none }` rule in `theme.css` (instant press feedback, deliberately
  snap rather than ease, with a documented reason for why `transition: none` is
  load-bearing), solid fills shifted to the 700 step for WCAG AA in Phase 1. Confirmed
  working live throughout this session (every screenshot from `.btn-cta` CTAs shows the
  fill/hover/press states functioning).
- **Cards** — `.card-elevate` (hover lift + shadow) and `.product-card` (hover lift +
  larger shadow) already exist and are already used across the shop catalogue and every
  admin card-based page.
- **Toasts** — already deliberately built, not stock HeroUI: `toastMotionProps` in
  `packages/design-system/react/variants.ts` is a named Phase 3 spring (documented as
  "the exact motion kiosk's ToastProvider already defined — reused here so shop and admin
  stop falling back to HeroUI's own default toast animation"), wired into every app's
  `<ToastProvider toastProps={{motionProps: toastMotionProps}}/>`.
- **Form fields** — the one category with no documented Phase 3 (or earlier) motion
  investment at all: HeroUI's `<Input>`/`<Select>`/`<Textarea>` used directly, styled only
  via `.focus-ring` (a static ring that SNAPS in instantly on `:focus-visible`, no
  transition).

## Decision

**Buttons, cards, and toasts are confirmed already at the bar this phase is aiming for —
left untouched, deliberately, not silently skipped.** Re-deriving or re-skinning three
already-deliberately-built interaction systems across three apps' `globals.css` files
carries real, broad blast radius (every button/card in the entire system) for a
speculative gain, and CLAUDE.md's own brief explicitly warns against exactly this: "most
shop/admin pages should stay closer to their current restrained treatment... use judgment
on where richness serves the page vs. where it would just be noise."

**Form fields got one small, low-risk, universal touch**: added `transition-shadow
duration-150 ease-out` to `.focus-ring` in all three apps' `globals.css` (shop/admin/
kiosk — `client/web` is dead, not touched). The ring now eases in rather than snapping,
the one genuinely under-invested interaction surface found in this category. Deliberately
minimal — not a new glow colour, not a bigger ring, not kiosk's own separate
`.kiosk-glow`/`.kiosk-glow-action` treatment bleeding into the general web apps — just the
missing transition on an effect that already exists everywhere.

## Verification

Full `npm run test:visual` (all three `visual-*` projects, 34 real tests) re-run after
this change, since it touches a class used on effectively every interactive element in
the system:

- 28 passed.
- 5 already-documented pre-existing data-drift failures (`shop item-detail`, admin
  `/users`, `/reports`, `/analytics/orders` — all previously flagged; `kiosk buy/browse`
  deep flow — new this run, investigated and confirmed to be the same class: the diff
  shows entirely different item titles/prices/images, real throwaway items from this
  session's own other test activity in the shared dev DB, not a layout or style change).
- One real cleanup done along the way: a genuinely pending ₱500 manual top-up request
  this session's own `manual-top-up.tsx` verification created was still sitting in the
  dev DB, moving admin `/top-ups`'s "waiting for you" count from 0 to 1 and failing that
  baseline — rejected it via the real admin API (not deleted/faked), confirmed `/top-ups`
  back to clean afterward.
