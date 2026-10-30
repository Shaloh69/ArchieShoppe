# shop/theming/palette

Colour palette, semantic colours

Status: 4 references saved, each opened and checked: design only, no page around it.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-radix-scale-use-cases.png (1460x978) | https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale | Radix Colors (WorkOS), docs: Understanding the scale | 2026-10-30 | yes, design only: the step / use-case table alone |
| ref-02-mailchimp-brand-colors.png (2880x612) | https://mailchimp.com/about/brand-assets/ | Mailchimp (Intuit), Brand Assets: Our colors | 2026-10-30 | yes, design only: the two brand swatches alone |
| ref-03-atlassian-color-roles.png (1512x1494) | https://atlassian.design/foundations/color | Atlassian Design System, Color: Color roles | 2026-10-30 | yes, design only: the role table alone |
| ref-04-radix-sand-scale.png (2265x99) | https://www.radix-ui.com/colors/docs/palette-composition/scales | Radix Colors (WorkOS), docs: Scales, Sand | 2026-10-30 | yes, design only: the Sand ramp row alone |

Two Dribbble shots of resale apps were looked at first and not used: one was near-monochrome
(nothing to take for a palette), and Dribbble rate-limited the rest.

## What we take

- ref-01 (Radix, the scale's use cases): the structure. Every shop scale has 12 steps, and
  each step has one job: 1 app background, 2 subtle background, 3-5 component backgrounds
  (rest, hover, selected), 6-8 borders (subtle, element and focus, hovered), 9-10 solid
  fills (rest, hover), 11 low-contrast text, 12 high-contrast text. Components pick a step by
  its job, never a hex.
- ref-02 (Mailchimp, Cavendish yellow and Peppercorn): the attitude. ONE loud signature
  colour used in large confident areas, paired with a warm near-black ink instead of pure
  black, and dark text ON the signature colour rather than white. Ours is a marigold
  "price tag" yellow (`tag`): thrift price stickers, hero bands, the "new" and price
  highlights. Primary buttons are ink on paper, the way Mailchimp's are Peppercorn.
- ref-03 (Atlassian, colour roles): the semantic set and its rules: neutral, brand,
  information, success, warning, danger and discovery as separate roles, each meaning one
  thing; an accent never carries a semantic meaning; inverse text on bold fills. Ours:
  `positive` (verified, ready for pickup, top-up approved), `caution` (pending review, hold
  expiring), `critical` (rejected, refund denied, errors), `notice` (system information,
  in progress), `discovery` (new listings, the tutorial, new features).
- ref-04 (Radix Sand): the neutral. A warm, slightly yellow grey ramp rather than a cool
  grey or the old beige: it reads as paper and canvas, and lets item photos carry the
  colour. Our `paper` ramp is a touch warmer than Sand at the light end.

## What we deliberately do not take

- ref-01: Radix's own hex values, its P3 and alpha variants (we ship sRGB solids only), and
  its step 8 lightness: our `paper-8` is darkened to 3:1 so it can be the boundary of an
  interactive control (WCAG 1.4.11); Radix step 8 is lighter.
- ref-02: Mailchimp's exact yellow (#FFE01B) and its logo or any brand asset. Our signature
  is a different, warmer marigold. Their white-space-heavy marketing layout is not palette.
- ref-03: Atlassian's blue `brand` (our brand action is ink, our signature is `tag`), its
  `accent` rainbow, and its yellow `warning`: with a yellow signature, warning must be a
  distinct orange or it would read as brand.
- ref-04: Sand's grey-green dark end; our ink (`paper-12`) is warmer and browner, closer to
  ref-02's Peppercorn.
- The scrapped palette (beige canvas, terracotta, sage, amber, brick, teal, plum): nothing
  carries over; the new token names do not reuse the old ones.

## Our states to design

- Token layer only, no interaction states of its own. Shown on the harness
  `/harness/theming/palette`: every scale's 12 steps with its hex, every text-on-background
  pair the components will use with its measured contrast ratio and AA pass, and the
  role table (which step does which job), at 390, 768 and 1440.
- Light only: the shop is forced light today and stays so for this item. A dark set would
  be its own decision.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

- The generator (`packages/design-system/themes/build_shop_palette.py --check`) fails on any
  pair under WCAG AA (4.5 text, 3 non-text) and passes for the emitted set.
- The shop app really serves every token: on the harness, each swatch's computed colour
  equals the generated hex, for all 84 steps plus the `on-*` text colours (no token silently
  missing, the Tailwind 4 tree-shaking trap `@theme static` exists for).
- Contrast is measured again in the browser, from computed colours, for every pair the
  palette promises; all pass AA.
- The tokens are scoped to the shop: admin and kiosk do not define them.
- The live shop pages are unchanged by adding the layer: the old visual suite still passes.

## Reference comparison

Read 2026-10-30 from `review/side-by-side-ref-0{1,2,3,4}-*.png` (1440 capture beside each).

- ref-01, matches the intent: every scale is 12 steps, and the harness's "Which step does
  which job" table is ref-01's table with one deliberate difference: our step 8 is
  "Interactive border, 3:1" (Radix: hovered border), measured 3.16-3.54 against paper 1-3.
- ref-02, matches the intent: one loud signature (`tag-9` #f6be2c, marigold) carrying the
  warm ink (`on-tag` = `paper-12` #2f291c, 8.47:1), the way Cavendish carries Peppercorn.
  Differs on purpose: a warmer, oranger yellow than #FFE01B, and the ink is browner than
  #241C15. `tag`'s light steps 3-7 read as manila (tag-card paper), not lemon: kept, they sit
  behind ink text and next to item photos without competing.
- ref-03, matches the intent: one scale per role (neutral `paper`, signature `tag`, then
  `positive`, `caution`, `critical`, `notice`, `discovery`) and an `on-*` colour for text on
  each bold fill (ref-03's inverse). Differs on purpose: no blue brand (brand action is ink),
  no accent rainbow, and warning is orange (`caution`) because yellow is the signature;
  `caution`, like `tag`, carries ink text (5.99:1) instead of white.
- ref-04, matches the intent: `paper` is a warm stepped neutral like Sand, from near-white
  paper (#fffcf6) to a dark ink. Differs on purpose: warmer at the light end, and the dark end
  is brown (#2f291c), not Sand's grey-green.
- Nothing from the scrapped palette (beige #F5EFE6 canvas, terracotta, sage, brick, teal,
  plum) appears.
