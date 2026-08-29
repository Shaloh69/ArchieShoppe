# PHASE 1 — Design System Foundation

**Goal:** lock a beige-forward design system (tokens, type scale, spacing, the one unique
animated background concept) that every later phase builds on. Nothing in Phase 2+ should
need to touch a raw hex code — everything routes through tokens defined here.

## 1.1 Palette
- [ ] Start from `CLAUDE.md` §3 seed palette, refine using Coolors / Realtimecolors /
      Radix Colors (see `TEMPLATE-LINKS.md` bottom section)
- [ ] Generate full 12-step scales for `accent` and `accent-soft` via Radix Colors so you
      have real hover/active/disabled/focus-ring shades instead of hand-guessing opacity
- [ ] Run every text/background pairing through a contrast checker — WCAG AA minimum
      (4.5:1 body text, 3:1 large text/UI). Beige-on-beige is the easiest way to fail
      this — budget real time here, don't skip it.
- [ ] Write final tokens to `client/web/app/theme.css` as CSS custom properties, then
      wire into `tailwind.config` so `bg-canvas`, `text-ink`, `bg-accent` etc. work as
      utility classes.
- [ ] Dark mode: not required for buyer/seller web app in v1 (kiosk never needs it — it's
      a fixed physical screen). Decide explicitly and note the decision rather than
      leaving it ambiguous.

## 1.2 Typography
- [ ] Pick a pairing: one warm serif or slab-serif for headings (evokes "thrifted/paper"
      feel — e.g. a Google Fonts option like Fraunces, Lora, or DM Serif Display) + one
      clean geometric sans for body/UI (Inter, or whatever HeroUI already ships, don't
      add a second sans unnecessarily).
- [ ] Define a type scale (sm/base/lg/xl/2xl/3xl/4xl) as tokens, not ad-hoc per-component
      `text-[19px]` values.
- [ ] Kiosk gets its own larger base scale — minimum 18px body / 24px+ for anything
      tappable, per Phase 4's touch-target rules. Define `--kiosk-scale-multiplier` now so
      Phase 4 doesn't invent a parallel system.

## 1.3 Spacing, radius, elevation
- [ ] Standard Tailwind spacing scale is fine — just document which increments this
      project actually uses (don't let every component invent its own padding).
- [ ] Radius: pick one consistent value family (e.g. `rounded-xl` cards, `rounded-full`
      pills/buttons) — the "warm/tactile" feel wants softer corners than a corporate
      dashboard, avoid sharp 0/2px radii.
- [ ] Elevation: soft, warm-toned shadows (a pure black shadow reads cold/corporate on a
      beige background) — tint shadow color toward `--color-ink` at low opacity, not
      generic gray.

## 1.4 The unique animated background — concept + spec
This is meant to be genuinely tied to what UniThrift *is*, not a generic particle effect.
Pick one concept and spec it fully rather than half-building three:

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

- [ ] Decide, document the choice + rationale in this file (edit this section once
      decided), then implement as a single reusable `<AnimatedBackground />` component
      (CSS/SVG animation preferred over canvas/WebGL for battery/perf reasons on the
      kiosk PC — this runs 24/7 on physical hardware, keep it cheap: target <2% CPU)
- [ ] Respect `prefers-reduced-motion` — freeze to a static frame, don't just slow down
- [ ] Verify it doesn't fight the Playwright visual-QA screenshots in Phase 5 (freeze
      the animation to a deterministic frame, or disable it, when `NEXT_PUBLIC_QA_MODE=1`
      is set — otherwise every visual-diff run is flaky by construction)

## 1.5 Component tokens for reused primitives
- [ ] Button variants (primary/secondary/ghost/destructive) as documented tokens, not
      per-page one-offs
- [ ] Card, badge/chip, input, and status-pill (locker EMPTY/LOCKED/OCCUPIED/UNLOCKED/
      OUT_OF_SERVICE — map each status to a token color now, Phase 2's admin locker grid
      needs this)
- [ ] Toast/notification style (used heavily — order events, refund updates, WS broadcasts)

## Deliverable
`client/web/app/theme.css`, updated `tailwind.config`, a `client/web/app/(design-system)`
storybook-style page or Storybook instance showing every token/component in one place for
visual sign-off before Phase 2 starts consuming them.

## Definition of done
- [ ] `docs/PROGRESS.md` updated: this phase marked complete, next phase named as the
      next concrete step (per `CLAUDE.md` §6) — do this before moving on or clearing context
- [ ] All checkboxes above checked
- [ ] Contrast-checked palette committed
- [ ] `<AnimatedBackground />` built, perf-checked, reduced-motion-respecting, and
      QA-mode-freezable
- [ ] A single reference page renders every token/component for review
