# DESIGN-SYSTEM.md — the beige system

**Phase 1 output.** Live reference: run the shop app and open **`/design-system`**.
Source of truth: `packages/design-system/`.

Nothing in Phase 2+ should need to touch a raw hex code. If you find yourself reaching for
one, the token is missing — add it here rather than inlining a colour.

---

## 1. Where things live

```
packages/design-system/
├── build-palette.py     GENERATOR + WCAG GATE. Edit the anchors here, never the output.
├── tokens.css           GENERATED — the six ramps and the neutrals.
├── heroui-colors.ts     GENERATED — the same palette, shaped for HeroUI's theme.
├── theme.css            HAND-WRITTEN — semantic layer, compat layer, type, spacing,
│                        radius, elevation, motion. Imports tokens.css.
└── react/
    ├── animated-background.tsx
    └── status-pill.tsx
```

All three apps consume it: `styles/globals.css` imports `theme.css`, `hero.ts` imports
`heroui-colors.ts`, and components import from `@unithrift/design-system/react`. The
package is installed with npm's `file:` protocol, so it is a symlink — edits are live, no
build step.

**After changing any colour, re-run the gate:**

```bash
python packages/design-system/build-palette.py --emit
```

It **refuses to write** a palette that fails WCAG AA. That is the point: the check cannot
be skipped by forgetting to run it, because forgetting means the tokens never change.

---

## 2. The palette

Six hues, eleven steps each, interpolated through **CIELAB** rather than sRGB. Interpolating
terracotta toward white in sRGB runs the midtones muddy and grey; Lab keeps the hue honest,
which matters when the whole system is low-chroma earth tones on beige.

| Hue | Role | Seed (`CLAUDE.md` §3) |
|---|---|---|
| **terracotta** | The one primary accent — CTAs, links, active states | `#A9714A` at 600 |
| **sage** | Success, verified, locker unlocked | `#5C7A4B` at 600 |
| **amber** | Warning, pending review, hold expiring | `#C08A3E` at 600 |
| **brick** | Errors, denied refunds | `#A6432E` at 600 |
| **teal** | Info, admin/system messages | `#5A7A8C` at 600 |
| **plum** | Escrow / held funds | added — the admin app already had a token for it |

Neutrals are `CLAUDE.md` §3's beige family unchanged, except `--color-border-strong`, which
had to darken from `#CDBBA0` to `#8C8067` to carry a 3:1 boundary on form controls.

### 2.1 The two rules that matter in practice

Everything else follows from the tokens, but these two catch people out:

1. **Solid buttons fill with 700, not 600.** White body text on terracotta-600 is
   **4.08:1** — below AA. On 700 it is 5.91:1. The 600 step stays the brand colour for
   fills, borders and focus rings, all of which are non-text and need only 3:1.
2. **Warning *text* uses amber-800, not 600 or 700.** Amber is the lightest hue in the
   system; even amber-700 only reaches 4.35:1 on canvas. amber-600 remains correct for chip
   fills, where the label inside carries the meaning and is contrast-checked separately.

There is a third, smaller one: **a bare status dot needs 3:1 against the page**, because
colour alone is carrying the meaning. Use `--color-warning-indicator` (amber-700), not
amber-600, which is only 2.64:1.

### 2.2 Use the semantic layer, not ramp steps

Components should reach for `--color-danger-ink`, not `--color-brick-800`. The semantic
names say what a colour *means*, so a palette change flows through without a find-and-replace.

```
--color-accent / -strong / -press / -soft / -soft-ink
--color-success / -ink / -soft        --color-warning / -ink / -soft / -indicator
--color-danger  / -ink / -soft        --color-info    / -ink / -soft
--color-escrow  / -ink / -soft
--color-locker-empty | -locked | -occupied | -unlocked | -error | -oos
--color-viz-1 … -6
```

### 2.2b Chart colour — read this before colouring anything

The six `--color-viz-*` tokens were **validated with a checker, not by eye**, and the
result changed the design. The original six 600-steps FAIL as a categorical palette:

- **Chroma floor: fails, and cannot be fixed.** Four of six read as gray. This is what
  "low-chroma earth tones" means — the brief and a saturated categorical palette are
  mutually exclusive. Accepted deliberately, not overlooked.
- **Normal-vision separation: sage-600 vs teal-600 came out at ΔE 9.8**, below the 15
  floor. Two adjacent series a full-colour reader cannot distinguish is a real defect,
  and that one IS fixed: the trio was re-stepped to terracotta-600 / teal-700 / sage-400
  (normal ΔE 17.8, worst CVD 12.3).

**In order of preference:**

1. **Most charts need no categorical colour at all.** A bar chart of nominal categories
   uses ONE hue for every bar (`--color-viz-single`) — the category is identified by its
   axis label, and colouring each bar differently double-encodes bar length as hue.
2. Magnitude uses one hue light→dark (`--color-viz-seq-1..5`). Never a rainbow.
3. Only 2–3 series that genuinely need identity use `--color-viz-1..3`, **always with
   direct labels** — the chroma-floor failure means colour is doing less work here than
   it would in a saturated system.
4. `--color-viz-4..6` no longer exist. A fourth simultaneous series is a signal to facet
   or fold the tail into "Other", not to invent a hue.
5. `--color-viz-good/warn/bad` are **reserved for things that mean good/warning/bad** —
   never "series 4" — and always ship with a label.

Re-run the checker after any change:
`node scripts/validate_palette.js "<hex,...>" --mode light --surface "#FFFDF9"`
(from the dataviz skill's directory).

### 2.3 The compatibility layer

The three apps already had a semantic token vocabulary and ~200 component files written
against it (`bg-surface-bg-1`, `text-text-2`, `border-border-subtle`, `bg-brand-primary-600`).
`theme.css` re-points **those exact names** at beige values.

That is why this redesign did not begin with a mass rename: the entire look changed without
touching a single `className`. Each app had also invented its own accent family — shop
teal/gold/green, admin coral/cyan/indigo/peach, kiosk action — and the union of all three
is mapped.

**A ramp is used in both directions.** An early attempt shifted the brand ramp one step
darker so the apps' `-600` CTA fill would clear AA. It broke the admin login page, which
used the same ramp as a *dark* theme. Fix contrast where the problem is — at the button
class — not by distorting a ramp that other code reads the other way round.

---

## 3. Typography

**Fraunces** for display, **Inter** for body and UI, both self-hosted through `next/font`.

Fraunces is variable and loaded with its `SOFT` and `opsz` axes: SOFT rounds the terminals,
which is where the thrifted-paper warmth comes from, and `opsz` lets the face adapt across
the scale. `wonk` is deliberately left off — at heading sizes it reads as a mistake.

The apps previously used Space Grotesk for body text, which is a display face doing body
work; it is what made dense admin tables feel noisy.

Scale is a 1.25 major third, `--text-xs` (12px) through `--text-5xl` (60px). Every size is
a token. No `text-[19px]`.

**Kiosk scaling** is one rule, not a second scale: `data-surface="kiosk"` on `<html>`
multiplies every step by `--kiosk-scale-multiplier` (1.35). There is no way for the two to
disagree because there is only one set of numbers. Phase 4 builds on this rather than
inventing a parallel system, and `--kiosk-min-tap-target` (64px) is defined here too.

---

## 4. Spacing, radius, elevation

- **Spacing** — `--space-tight` 8px through `--space-page` 64px. Standard Tailwind
  increments; these just name the ones this project actually uses so components stop
  inventing their own padding.
- **Radius** — `--radius-sm` 6px through `--radius-2xl` 28px, plus `--radius-full`.
  **Nothing uses a 0–2px corner.** The warm, tactile feel wants softer edges than a
  corporate dashboard.
- **Elevation** — `--shadow-xs` … `--shadow-xl`, plus `--shadow-inset` for the kiosk's
  physical-feeling pressed states. All tinted toward `--color-ink` (a warm near-black),
  **never pure black**: a `#000` shadow on beige reads grey and cold and undoes the palette.

## 5. Motion tokens

Defined here so Phase 3 does not invent a parallel system:

| Token | Value | Use |
|---|---|---|
| `--duration-instant` | 90ms | Button press |
| `--duration-fast` | 150ms | Hover, colour shifts |
| `--duration-base` | 220ms | Page transitions, modals |
| `--duration-slow` | 420ms | Kiosk, deliberate emphasis |
| `--ease-out-soft` | `cubic-bezier(.22,1,.36,1)` | Entrances |
| `--ease-in-out-soft` | `cubic-bezier(.65,0,.35,1)` | Loops, reversible motion |

---

## 6. Components

### `<AnimatedBackground intensity="ambient" | "attract" />`

"Locker Grid Drift" — see `docs/decisions/animated-background.md` for why this concept and
not the other two. SVG + CSS keyframes only; animates `transform` and `opacity` exclusively,
both compositor-only, so it never touches layout or paint. Capped at 6% opacity (10% for the
kiosk attract loop). `aria-hidden`, `pointer-events: none`.

### `<StatusPill status={LockerStatus} size="sm|md|lg" />`

The six real `LockerStatus` values — including `ERROR`, which `Analyzation.md` §9 never
documented. Colour is never the only signal: every pill is labelled and the dot is
decoration on top, so the fleet grid still reads for a colour-blind admin.

---

## 7. Decisions recorded

- **Dark mode: not built, deliberately.** Phase 1 §1.1 asked for an explicit decision. The
  buyer/seller app does not need it in v1, and the kiosk never will — it is a fixed screen
  in a fixed room with fixed lighting. The token structure would support it (swap the
  semantic layer, leave components untouched), but no dark values are defined and no
  component assumes them.
- **One shared package, not three copies.** Three `theme.css` files drift apart before a
  phase is over. See `docs/decisions/client-app-topology.md`.
- **`@theme static`, not `@theme`.** Tailwind 4 tree-shakes theme variables it cannot see
  referenced in scanned markup. Most of this system is consumed through other custom
  properties or inline styles, which the scanner cannot see — without `static`, most of
  every ramp silently evaporates at runtime. This cost real debugging time; do not
  "optimise" it back.
- **HeroUI has its own palette and needed re-pointing too.** Each app hardcoded a separate
  HeroUI theme in `hero.ts`, which the `@theme` swap does not reach. Every Input, Button and
  Chip kept rendering Shopee coral (shop) or Tailwind blue (admin) until that was generated
  from the same anchors.
