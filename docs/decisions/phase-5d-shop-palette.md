# Phase 5D: the shop palette

Date: 2026-10-30. Owner ruling the same day: the design is scrapped, each app's theming is
re-derived from its own references, still WCAG AA. References and the comparison verdict:
`design/references/shop/theming/palette/NOTES.md`.

## Decision

The shop gets its own token layer, `packages/design-system/themes/shop.css`, generated and
AA-gated by `themes/build_shop_palette.py` and imported by `client/shop` only:

- seven 12-step scales, each step with one job (Radix's model): `paper` (warm neutral, step
  12 the ink), `tag` (marigold signature), `positive`, `caution`, `critical`, `notice`,
  `discovery` (Atlassian's semantic roles);
- an `on-<scale>` colour for text on each solid: white where it passes AA on steps 9 and 10,
  the ink otherwise (`tag`, `caution`);
- step 8 of every scale is 3:1 against the light backgrounds, so it can be the boundary of an
  interactive control (WCAG 1.4.11).

96 pairs are checked by the generator and again in the browser by the item's works spec.

## Why these choices

- **A loud signature with ink text, not a muted accent.** The owner called the October
  output bland twice. Mailchimp's Cavendish/Peppercorn shows a single confident colour can
  carry a brand; a marigold price tag fits a thrift shop. Primary actions are ink, not the
  signature, so "press this" and "this is UniThrift" stay distinct.
- **Warning is orange.** With a yellow signature, a yellow warning would read as brand.
- **New names, old ones untouched.** `success`, `danger`, `info`, `warning`, `ink` and the
  terracotta/sage ramps belong to the scrapped layer that still renders every page not yet
  rebuilt. The new names never collide with them; the old layer is deleted when the last
  page moves over (Phase 5D definition of done).
- **Light only.** The shop is forced light today; a dark set would be its own item.

## Alternatives not taken

- Re-tuning the existing beige/terracotta palette: the ruling scraps it.
- Hand-picked hexes: a generator with a failing gate is what kept the old palette honest,
  and the same Lab maths is reused (imported from `build-palette.py`), so both agree.
