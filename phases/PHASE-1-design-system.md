# PHASE 1 — Design System Foundation

**Goal:** lock a beige-forward design system (tokens, type scale, spacing, the one unique
animated background concept) that every later phase builds on. Nothing in Phase 2+ should
need to touch a raw hex code — everything routes through tokens defined here.

## 1.1 Palette
- [x] Start from `CLAUDE.md` §3 seed palette, refine using Coolors / Realtimecolors /
      Radix Colors (see `TEMPLATE-LINKS.md` bottom section)
- [x] Generate full 12-step scales for `accent` and `accent-soft` via Radix Colors so you
      have real hover/active/disabled/focus-ring shades instead of hand-guessing opacity
- [x] Run every text/background pairing through a contrast checker — WCAG AA minimum
      (4.5:1 body text, 3:1 large text/UI). Beige-on-beige is the easiest way to fail
      this — budget real time here, don't skip it.
- [x] Write final tokens to `client/web/app/theme.css` as CSS custom properties, then
      wire into `tailwind.config` so `bg-canvas`, `text-ink`, `bg-accent` etc. work as
      utility classes.
- [x] Dark mode: not required for buyer/seller web app in v1 (kiosk never needs it — it's
      a fixed physical screen). Decide explicitly and note the decision rather than
      leaving it ambiguous.

## 1.2 Typography
- [x] Pick a pairing: one warm serif or slab-serif for headings (evokes "thrifted/paper"
      feel — e.g. a Google Fonts option like Fraunces, Lora, or DM Serif Display) + one
      clean geometric sans for body/UI (Inter, or whatever HeroUI already ships, don't
      add a second sans unnecessarily).
- [x] Define a type scale (sm/base/lg/xl/2xl/3xl/4xl) as tokens, not ad-hoc per-component
      `text-[19px]` values.
- [x] Kiosk gets its own larger base scale — minimum 18px body / 24px+ for anything
      tappable, per Phase 4's touch-target rules. Define `--kiosk-scale-multiplier` now so
      Phase 4 doesn't invent a parallel system.

## 1.3 Spacing, radius, elevation
- [x] Standard Tailwind spacing scale is fine — just document which increments this
      project actually uses (don't let every component invent its own padding).
- [x] Radius: pick one consistent value family (e.g. `rounded-xl` cards, `rounded-full`
      pills/buttons) — the "warm/tactile" feel wants softer corners than a corporate
      dashboard, avoid sharp 0/2px radii.
- [x] Elevation: soft, warm-toned shadows (a pure black shadow reads cold/corporate on a
      beige background) — tint shadow color toward `--color-ink` at low opacity, not
      generic gray.

## 1.4 The unique animated background — concept + spec
This is meant to be genuinely tied to what UniThrift *is*, not a generic particle effect.
Pick one concept and spec it fully rather than half-building three:

**DECIDED: "Locker Grid Drift."** Full rationale, rejected alternatives and the spec are
in `docs/decisions/animated-background.md`. Short version: it is the only one of the three
that encodes the product's actual mechanic rather than a mood, and the only one cheap
enough for a screen that runs 24/7 — paper grain needs `feTurbulence` (one of the most
expensive filter primitives there is) and the map trace re-strokes complex paths every
frame. The chosen concept animates `transform` and `opacity` only, both compositor-only.

**Recommended concept: "Locker Grid Drift."** A very subtle, slow-moving field of soft
outlined squares/rounded-rects (echoing the 6-slot physical locker grid, `S-01`…`S-06`)
drifting in a loose parallax behind content, occasionally one square "fills in" with a
warm accent tone and fades — a quiet visual metaphor for items being listed and picked
up in real time across campus. Runs at low opacity (≤6%) so it never competes with
foreground content or hurts text contrast.

Alternative concepts to consider before locking one in (don't build all three — pick and
justify):
- **"Paper grain drift"** — a subtle animated noise/grain texture + occasional drifting
  torn-paper-edge shapes, leaning into the "secondhand/thrifted paper" feel
  - **"Campus map trace"** — a faint abstract line-drawing of connecting paths (buyer →
  locker → seller) that slowly animates drawing and redrawing, more literal to the
  "connects students safely" value prop

- [x] Decide, document the choice + rationale in this file (edit this section once
      decided), then implement as a single reusable `<AnimatedBackground />` component
      (CSS/SVG animation preferred over canvas/WebGL for battery/perf reasons on the
      kiosk PC — this runs 24/7 on physical hardware, keep it cheap: target <2% CPU)
- [x] Respect `prefers-reduced-motion` — freeze to a static frame, don't just slow down
- [x] Verify it doesn't fight the Playwright visual-QA screenshots in Phase 5 (freeze
      the animation to a deterministic frame, or disable it, when `NEXT_PUBLIC_QA_MODE=1`
      is set — otherwise every visual-diff run is flaky by construction)

## 1.5 Component tokens for reused primitives
- [x] Button variants (primary/secondary/ghost/destructive) as documented tokens, not
      per-page one-offs
- [x] Card, badge/chip, input, and status-pill (locker EMPTY/LOCKED/OCCUPIED/UNLOCKED/
      OUT_OF_SERVICE — map each status to a token color now, Phase 2's admin locker grid
      needs this)
- [x] Toast/notification style (used heavily — order events, refund updates, WS broadcasts)

## Deliverable
`client/web/app/theme.css`, updated `tailwind.config`, a `client/web/app/(design-system)`
storybook-style page or Storybook instance showing every token/component in one place for
visual sign-off before Phase 2 starts consuming them.

## Definition of done
- [x] `docs/PROGRESS.md` updated: this phase marked complete, next phase named as the
      next concrete step (per `CLAUDE.md` §6) — do this before moving on or clearing context
- [x] All checkboxes above checked
- [x] Contrast-checked palette committed
- [x] `<AnimatedBackground />` built, perf-checked, reduced-motion-respecting, and
      QA-mode-freezable
- [x] A single reference page renders every token/component for review


---

## Completion note — 2026-08-29

Phase 1 complete. Deliverables: `packages/design-system/` (the shared package),
`docs/DESIGN-SYSTEM.md`, `docs/decisions/animated-background.md`, and a live reference page
at `/design-system` in the shop app. All three apps boot on the new system (smoke 3/3).

Deviations from this file, per `CLAUDE.md` §8:

- **Tokens live in `packages/design-system/`, not `client/web/app/theme.css`.** There are
  three deployed apps; three copies of a theme drift apart before a phase is over. See
  `docs/decisions/client-app-topology.md`.
- **There is no `tailwind.config` to wire into.** The apps are on Tailwind 4, which is
  CSS-first: tokens are declared in `@theme` blocks, and `bg-canvas` / `text-ink` work from
  there. `@theme static` is required — plain `@theme` tree-shakes most of the ramps away.
- **The palette is generated, not hand-picked.** `build-palette.py` builds the ramps
  through CIELAB and gates every pairing against WCAG AA, refusing to emit CSS if any fail.
  It caught seven real failures on the first run, including the seed accent being unable to
  carry white button text.
- **§1.5's component tokens landed as tokens plus two components**, not tokens alone:
  `<StatusPill />` because Phase 2's locker grid and Phase 3's animated transition both
  need one settled mapping, and `<AnimatedBackground />` as §1.4 requires.
- **HeroUI needed re-pointing separately.** Not mentioned in this file, but each app
  hardcoded its own HeroUI palette in `hero.ts` that the token swap does not reach. It is
  now generated from the same anchors, so the component library and the utility tokens
  cannot drift.

One page was changed beyond token work: `client/admin/app/auth/login/page.tsx` was built as
a dark surface, and a dark card inside a light-only HeroUI theme renders its input labels
unreadable regardless of token mapping. It was flipped to the light surface so the phase
does not ship an unusable page; Phase 2 rebuilds its structure against its named template.
