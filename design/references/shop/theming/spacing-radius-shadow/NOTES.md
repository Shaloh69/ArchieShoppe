# shop/theming/spacing-radius-shadow

Spacing scale, radii, elevation

Status: 4 references saved, each opened and checked: design only, no page around it.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-govuk-responsive-spacing.png (1444x1012) | https://design-system.service.gov.uk/styles/spacing/ | GOV.UK Design System (GDS), Spacing: the responsive spacing scale | 2026-10-30 | yes, design only: the responsive spacing table alone (unit, small screens, large screens), cookie banner hidden |
| ref-02-m3-corner-radius-scale.png (1352x2784) | https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Fm0c881mj-1.png?alt=media | Material Design 3 (Google), Shape: corner radius scale, from m3.material.io/styles/shape/corner-radius-scale | 2026-10-30 | yes, design only: the spec's own figure, ten numbered shapes from square to full, downloaded as the image file |
| ref-03-atlassian-elevation-layers.png (2172x1074) | https://atlassian.design/assets/4a72207a2517/fdde9264ab85151d346351aa961a7856/elevation-layers.png | Atlassian Design System, Foundations: Elevation (elevation layers), from atlassian.design/foundations/elevation | 2026-10-30 | yes, design only: the docs' own illustration of sunken, default, raised and overlay surfaces, downloaded as the image file |
| ref-04-comeau-shadow-palette.png (1168x1672) | https://www.joshwcomeau.com/shadow-palette/ | Josh W. Comeau, Shadow Palette Generator: low, medium and high elevation preview | 2026-10-30 | yes, design only: the generator's preview panel with its three figures, no controls; the dark slivers at the two top corners are the page showing behind the panel's own rounded corners |

## What we take

- ref-01 (GOV.UK responsive spacing): the structure. A short numbered scale, `0` to `9`,
  where the small steps stay fixed and the **large steps grow on large screens** (their 4 is
  15 / 20, their 9 is 40 / 60), so a phone keeps its density and a desktop breathes. Ours
  switches at 768 px, the same breakpoint as the type scale.
- ref-02 (M3 corner radius scale): one scale from square to fully round, and the rule behind
  it: **each component maps to one step** rather than picking a radius ad hoc. Taken: the
  progression (square, small, medium, large, extra large, full) and the full step for pills.
- ref-03 (Atlassian elevation): **elevation as named surface roles**, not as shadow sizes:
  `sunken` (a well below the page, darker, no shadow), `default` (the page), `raised` (cards:
  a light shadow plus a hairline edge, as the raised tiles in the figure), `overlay` (modals,
  popovers: the biggest shadow, the only one that floats over other content). Also Atlassian's
  "hovered" raised surface, which becomes our `lifted`.
- ref-04 (Comeau shadow palette): how the shadows are drawn. **Layered shadows** (3, 4 and 7
  layers for low, medium, high), **tinted with the background's own hue** rather than grey
  or black (the figure's shadows are purple on purple), each higher level bigger, softer and
  further offset, so it reads as one light source. Ours take the paper's warm hue (40 deg),
  so a card on the beige page casts a brown-ish shadow, like paper on a wooden counter.

## What we deliberately do not take

- ref-01: GOV.UK's 5 px unit (ours is the 4 px grid Tailwind and the existing code use) and
  its top value of 60 px (ours grows to 96 at step 9 for page and hero spacing).
- ref-02: all ten M3 steps (seven is enough for a shop; the 4 px and 6 px neighbours, and
  "extra large increased", would never be told apart), its lavender colours, and the M3
  names (ours name the use: `control`, `card`, `sheet`...).
- ref-03: Atlassian's blue-grey shadows and its dark-theme elevation (the shop is light only
  for now), and its "overflow" scroll shadow (a component decision, not a token).
- ref-04: the sideways light. Comeau's default light comes from the top left (x = y / 2);
  ours comes straight from above (x = 0): in a two-column grid of item cards a sideways
  shadow makes one column look heavier. Also its high opacity (0.34 on a saturated pink);
  on near-white paper ours are lighter (0.14 to 0.20). The pink, obviously.

## The tokens to build (shop only; names checked free in the scrapped layer, which has
`--shadow-xs..2xl`, `--radius-xs..4xl`, `--space-tight/snug/base/roomy/section/page`)

Spacing, `--spacing-sp-N` (Tailwind utilities `p-sp-4`, `gap-sp-3`, `mt-sp-7`...), small
screens < 768 px / large screens >= 768 px:

| Step | Small | Large | Typical use |
|---|---|---|---|
| sp-0 | 0 | 0 | reset |
| sp-1 | 4 | 4 | icon to label, tight stacks |
| sp-2 | 8 | 8 | chip gaps, label to field |
| sp-3 | 12 | 12 | control inner padding, card grid gap (phone) |
| sp-4 | 16 | 20 | page gutter, card padding |
| sp-5 | 20 | 24 | card grid gap, between fields |
| sp-6 | 24 | 32 | between related blocks |
| sp-7 | 32 | 48 | between sections |
| sp-8 | 40 | 64 | major section break |
| sp-9 | 48 | 96 | page top, hero |

Radius, `--radius-<use>` (`rounded-control`, `rounded-card`...):

| Token | Value | For |
|---|---|---|
| square | 0 | tables, dividers, full-bleed images |
| tight | 4 px | checkbox, tooltip, inline code |
| control | 10 px | button, input, select |
| card | 14 px | item card, wallet card, list panels |
| panel | 20 px | large feature panels, image galleries |
| sheet | 28 px | modal, bottom sheet (top corners) |
| pill | 9999 px | chips, status pills, avatars, tags |

Nested corners (our rule): an element inside a rounded box with padding `p` uses the
outer radius minus `p` (a card at 14 with a 4 px inset image uses `control`, 10).

Elevation, surfaces by role (Atlassian) drawn with layered, tinted shadows (Comeau),
`--shadow-tint: 40deg 28% 24%` (the paper ramp's hue), light straight from above:

| Role | Background | Shadow (`shadow-*`) | For |
|---|---|---|---|
| sunken | paper-3 | none | wells: filter bar, code display, empty slots |
| default | paper-2 | none | the page |
| raised | paper-1 + paper-6 hairline | `shadow-raised`, 3 layers, 0.16 | cards at rest |
| lifted | paper-1 + paper-6 hairline | `shadow-lifted`, 4 layers, 0.18 | a raised card hovered or dragged |
| overlay | paper-1 | `shadow-overlay`, 7 layers, 0.20 | modal, popover, toast, bottom sheet |

## Our states to design

- Token layer: no interaction states. The harness `/harness/theming/spacing-radius-shadow`
  shows the spacing scale as measured bars with their value printed (so 390 shows the small
  column and 768 / 1440 the large), the seven radii as tiles, the four surface roles side
  by side on the page colour, a raised tile next to its lifted (hover) twin, and one composed
  example (a card on the page using the gutter, padding, gap, radius and shadow tokens
  together) so the scale is judged in use and not only as swatches.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

- At 390x844 every `sp-N` computes the small column (measured as a real padding); at 768x1024
  and 1440x900 the large column.
- Every radius computes its value (`pill` is a fully round end on a 40 px box).
- Shadows: `shadow-raised`, `shadow-lifted`, `shadow-overlay` compute 3, 4 and 7 layers, every
  layer has x = 0 (light from above), every layer's colour is warm (red > green > blue, the
  paper hue, never neutral grey), and the reach (offset + blur) grows raised < lifted < overlay.
- The surfaces compute their paper backgrounds (sunken paper-3, default paper-2, raised and
  overlay paper-1) and sunken has no shadow.
- Additive: the scrapped layer still computes its own `shadow-md`, `rounded-lg` and
  `--space-base` unchanged, and the old visual suite passes.
- Shop-only: admin and kiosk do not define `--radius-card` or `--shadow-raised`.

## Reference comparison

Read 2026-10-30, `review/side-by-side-ref-0N-*.png` at 1440x900 (390 and 768 captures beside them).

- **ref-01 GOV.UK, matches the structure.** Same numbered 0-9 scale whose small steps are fixed
  and large steps grow on large screens; the harness prints both columns and the bars measure
  the live one (at 390 sp-9 is 48 px, at 1440 it is 96). Differs on purpose: a 4 px grid, not
  5 px, and a steeper top (96 against their 60) for page and hero spacing.
- **ref-02 M3, matches the intent.** One progression from square to fully round, each step tied
  to the components that use it (printed under each tile). Differs on purpose: seven steps, not
  ten; named by use; marigold outline on tag-3 rather than lavender.
- **ref-03 Atlassian, matches the roles.** The sunken well is a darker paper with no shadow, the
  page is the default surface, raised tiles have the hairline edge plus a light shadow as in
  the figure, and overlay is the only surface that clearly floats. Differs on purpose: a flat
  front view instead of the isometric illustration, and warm paper instead of blue-grey.
- **ref-04 Comeau, matches the method, quieter on purpose.** Layered shadows (3 / 4 / 7, measured
  in the works spec) in the background's own hue: on the beige page they read brown, never
  grey, the same way his read purple on purple. Honest differences: our overlay is much
  smaller and lighter than his high elevation (0.20 against 0.34, 35 px against 50 px at the
  last layer), and raised against lifted is a subtle step at a glance; it is meant as a hover
  change on the same card, not a separate level. Light comes from straight above, not the top
  left.
