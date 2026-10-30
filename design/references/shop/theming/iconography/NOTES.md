# shop/theming/iconography

Icon style

Status: 5 references saved, each opened and checked: design only, no page around it.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-m3-icon-grid-1000.png (1004x600) | https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Fmlhiddsr-8.png?alt=media | Material Design 3 (Google), Icons: designing icons, icon at 1000% on a 24dp grid, from m3.material.io/styles/icons/designing-icons | 2026-10-30 | yes, design only: the spec's own figure, the 24 x 24 grid with its dimension marks on the dotted canvas, downloaded as the image file |
| ref-02-m3-live-area.png (1004x600) | https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Fmlhienpf-10.png?alt=media | Material Design 3 (Google), Icons: designing icons, 24dp grid with the 20dp live area, from m3.material.io/styles/icons/designing-icons | 2026-10-30 | yes, design only: the spec's own figure, the 20 x 20 live area highlighted inside the 24 grid, downloaded as the image file |
| ref-03-apple-sf-weights-scales.png (1452x468) | https://developer.apple.com/tutorials/images/com.apple.HIG/sf-scales-weights@2x.png | Apple Human Interface Guidelines, SF Symbols: weights and scales, from developer.apple.com/design/human-interface-guidelines/sf-symbols | 2026-10-30 | yes, design only: the HIG's own matrix, one symbol in nine weights by three scales with its row and column labels, downloaded as the image file |
| ref-04-apple-sf-variants.png (1274x398) | https://developer.apple.com/tutorials/images/com.apple.HIG/sf-variants@2x.png | Apple Human Interface Guidelines, SF Symbols: design variants (outline and fill), from developer.apple.com/design/human-interface-guidelines/sf-symbols | 2026-10-30 | yes, design only: the HIG's own figure, five heart symbols in outline above their fill twins, downloaded as the image file |
| ref-05-m3-consistent-style.png (1004x600) | https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Fmlhibyvj-5.png?alt=media | Material Design 3 (Google), Icons: designing icons, four icons with a consistent style, from m3.material.io/styles/icons/designing-icons | 2026-10-30 | yes, design only: the spec's own figure, four icons (checkbox, close, tree, camera) on a plain canvas, downloaded as the image file |

Tried and not used: carbondesignsystem.com/elements/icons/design/ renders nothing to a headless
browser (no images, no headings); lucide.dev's icon design guide rendered no content either.
Ruled out earlier (2026-10-30): phosphoricons.com (an icon grid, a gallery), the Phosphor READMEs
(logo only).

## The library

**Phosphor, `@phosphor-icons/react@2.1.10`** (MIT, May 2025, React >= 16.8; shop only, installed
in `client/shop`). 1512 icons drawn on one 256 grid, six weights. Chosen over Lucide and the
hand-rolled `client/shop/components/icons.tsx` (eight theme-template icons, kept for the
scrapped pages until they are rebuilt):

- it has a **fill twin of every outline icon**, which is what ref-04's selected state needs
  (Lucide is outline only);
- **round caps and joins** and soft corners read as friendly and hand-made against the brief's
  "vintage paper and canvas tote", where M3's square ends (ref-05) read as engineered;
- it already draws our domain: `Lockers`, `Tote`, `Wallet`, `QrCode`, `Keyhole`, `Storefront`,
  `Tag`, `Receipt`, `Coins`, `Hourglass`, `Camera`, `Backpack`, `TShirt`, `Sneaker`, `BookOpen`;
- **duotone** gives a second ink for large illustrative icons, which we tint marigold.

Its gaps, drawn by us (below): a single locker door, an open locker door, a standing kiosk.

## What we take

- ref-01 + ref-02 (M3 grid and live area): **one canvas and one live area** for every glyph.
  Phosphor's canvas is 256 units (24 at our default size); its glyphs sit inside about
  32..224, the same padding M3 gives (2 of 24). Our custom glyphs are drawn on that canvas and
  keep their ink, stroke included, **inside 24..232** (the live area), so they line up with
  Phosphor's beside them.
- ref-03 (Apple weights and scales): **the icon's weight follows the text beside it, and the
  icon has a small, a medium and a large scale tied to the type**. Ours: `regular` next to body
  text, `bold` next to semibold labels (buttons, tab labels) and at the 16 px size, where
  regular's 1 px stroke is too faint on paper. Sizes are a five-step scale on the 4 px grid,
  each tied to a type role.
- ref-04 (Apple variants): **outline at rest, fill when selected or on**. A tab, a saved
  heart, a chosen filter switches its glyph from `regular` to `fill`, never only its colour.
- ref-05 (M3 consistent style): **one stroke, one corner, one cap across the whole set**,
  including our own glyphs. Our custom glyphs use Phosphor's own stroke (16 units regular, 24
  bold), round caps and joins, and the corner Phosphor's rectangles use (8 units on the stroke's centre line, 16 on its outer edge).

## What we deliberately do not take

- ref-01/02: M3's own icon set and its 2 dp stroke with square ends (above), and its 20 dp
  live area as a literal number (ours is Phosphor's, 208/256 of the canvas, 19.5 of 24).
- ref-03: nine weights. We use four of Phosphor's six: `regular`, `bold`, `fill`, `duotone`.
  `thin` and `light` (0.4 and 1.1 px strokes at 24) disappear on the beige paper and are
  never used. No "ultralight to black" pairing to the font's every weight: two line weights.
- ref-04: Apple's enclosed variants (heart in a circle, a square) as a general pattern; an
  enclosure is a component decision (a badge, an avatar), not an icon rule. Apple's blue.
- ref-05: square ends, sharp corners (above). M3's lavender canvas.
- No icon fonts, no emoji as icons, no PNG icons: every icon is inline SVG in `currentColor`.

## The tokens and rules to build (shop only; `--spacing-icon-*` checked free in every layer)

Sizes, `--spacing-icon-<step>` (Tailwind `size-icon-md`...), and the weight each one takes by
default (ref-03), with the rendered stroke it gives (stroke units x size / 256):

| Token | Size | Default weight | Rendered stroke | Beside |
|---|---|---|---|---|
| icon-xs | 16 px | bold | 1.5 px | type-caption, chips, pills |
| icon-sm | 20 px | regular (bold next to semibold) | 1.25 px (1.88) | type-body, buttons, inputs |
| icon-md | 24 px | regular | 1.5 px | the default: nav, tab bar, icon buttons |
| icon-lg | 32 px | regular, or duotone | 2.0 px | list leading icons, feature tiles |
| icon-xl | 48 px | duotone | 3.0 px | empty states, confirmations |

Rule: a line icon's rendered stroke is never under 1.25 px; `xs` is always bold for that reason.
`duotone` only at `lg` and `xl` (its back layer is a fill, too small to read under 32 px).

Weights in use: `regular`, `bold`, `fill` (selected / on, ref-04), `duotone` (back layer in
marigold `tag-9` at 0.45, front stroke in the text colour: a second ink, like a two-colour
print). Never `thin`, `light`.

Colour: always `currentColor`, set by a text colour class; never a hard-coded fill. Tones:
default `paper-12`, muted `paper-11`, and the status tones `positive-11`, `caution-11`,
`critical-11`, `notice-11`, each at least **3:1 against paper-1, paper-2 and paper-3** (WCAG
1.4.11 non-text contrast) when the icon carries meaning. Status never by colour alone: each
status has its own shape (`CheckCircle`, `WarningCircle`, `XCircle`, `Info`).

One meaning, one glyph (`client/shop/components/icon/map.ts`), so the same idea always looks
the same across the shop:

| Meaning | Glyph | Meaning | Glyph |
|---|---|---|---|
| browse / shop | Storefront | locker | LockerDoor (ours) |
| search | MagnifyingGlass | locker open, pickup | LockerOpen (ours) |
| saved / wishlist | Heart | kiosk | Kiosk (ours) |
| buy, your bag | Tote | pickup code | Keyhole |
| wallet | Wallet | top-up | Coins |
| sell / list an item | Tag | orders, receipts | Receipt |
| photographed on drop-off | Camera | refund | ArrowCounterClockwise |
| hold timer | Hourglass | notifications | Bell |
| account | UserCircle | menu | List |
| filter | FunnelSimple | sort | SortAscending |
| close | X | back / next | CaretLeft / CaretRight |
| success / warning / error / info | CheckCircle / WarningCircle / XCircle / Info | expand (a select's chevron) | CaretDown |
| books, clothing, shoes, gadgets, supplies, bags | BookOpen, TShirt, Sneaker, DeviceMobile, PencilRuler, Backpack | | |

`expand` was added 2026-10-31 by `shop/elements/select` (the field's chevron); the harness's
map grid gained its tile, and the iconography baselines were re-made and compared with `HEAD`
(changed pixels only in the map grid and the reflow below it).

Never a "verified" seal for an item (G5: "Photographed on drop-off", not "Verified"): items get
`Camera`, not `SealCheck`.

Our three glyphs, `client/shop/components/icon/glyphs.tsx`, built on Phosphor's own `IconBase`
so they take the same `weight` and `size` props, each in regular, bold, fill and duotone:

- **LockerDoor**: one locker compartment seen from the front: a rounded door (8-unit corner),
  a number plate near the top and a round keyhole lock at the right edge.
- **LockerOpen**: the same compartment with its door swung open to the left and a parcel
  inside: pickup, "your locker is open".
- **Kiosk**: a standing touchscreen totem: a portrait screen on a column and a foot, the
  kiosk being a 1080 x 1920 portrait screen.

Accessibility (the `Icon` wrapper, `client/shop/components/icon/icon.tsx`):

- beside a visible label: decorative, `aria-hidden="true"`, `focusable="false"`;
- standing alone with meaning: `label` prop, `role="img"` and `aria-label`;
- an icon-only button carries the name on the button (`aria-label`), the icon stays hidden,
  and the button's hit area is at least **44 x 44 px** with a visible focus ring;
- the glyph never mirrors except the directional ones (`CaretLeft/Right`) in RTL; not needed now.

## Our states to design

Token layer plus one element, so the harness `/harness/theming/iconography` shows: the five
sizes with their weight and printed stroke; the four weights on three glyphs; the outline to
fill switch (a tab bar with one tab selected, a saved and an unsaved heart, as ref-04); the
custom glyphs on the 24 grid with the live area marked (as ref-01/02) and beside their
Phosphor neighbours (`Lockers`, `Storefront`, `Camera`) at the same size (ref-05); the meaning
map; the status tones on the three paper surfaces; and the icon button in rest, hover,
focus-visible, active and disabled.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

- Each size token computes its value, and the rendered svg is that size.
- The rendered stroke of a Phosphor line glyph, measured from its path (`Minus`'s bar height x
  size / 256), is 1.5 / 1.25 / 1.5 / 2.0 / 3.0 px at xs..xl in its default weight; never under
  1.25.
- Custom glyphs: their stroke width is Phosphor's (16 regular, 24 bold), round caps and joins,
  and their ink box (path bbox plus half the stroke) lies inside the 24..232 live area for every
  weight.
- Outline to fill: clicking a tab or the heart swaps its glyph weight to fill (the path changes)
  and sets `aria-selected` / `aria-pressed`; clicking again on the heart returns it to regular.
- Duotone back layer computes marigold `tag-9` at 0.45; the front is the text colour.
- Every status tone is at least 3:1 against paper-1, 2, 3, measured in the browser.
- A11y: decorative icons are `aria-hidden` with no accessible name; a labelled icon has
  `role="img"` and its name; every icon button has a name, is at least 44 x 44, is reached by
  Tab in order and shows a focus ring on focus-visible; a disabled one is not focusable.
- Additive: `client/shop/components/icons.tsx` still renders the scrapped navbar's icons; the
  scrapped visual suite passes.
- Shop-only: admin and kiosk do not define `--spacing-icon-md`.

## Reference comparison

Read 2026-10-30, `review/side-by-side-ref-0N-*.png` at 1440x900 (390 and 768 captures beside them).

- **ref-01 + ref-02 M3 grid and live area, match the method.** "Our glyphs" draws each custom
  glyph at 10x on the 24 grid with the live area shaded, as M3's figures do, and the ink stays
  inside it (measured in the works spec: every weight's ink box within 24..232 of 256). Differs
  on purpose: the live area is Phosphor's (195 of 240 px at 10x, 19.5 of 24) rather than M3's 20,
  and marigold on paper instead of lavender.
- **ref-03 Apple weights and scales, matches the idea, much narrower on purpose.** Weight is tied
  to size and to the text beside it (the Sizes rows pair each icon with its type role: xs bold
  beside a caption, md regular beside a title-4), and the printed stroke stays in 1.25..3 px.
  We keep two line weights where Apple shows nine; the thin end of Apple's row is exactly what
  we refuse on paper.
- **ref-04 Apple variants, matches.** The tab bar shows Browse in its fill twin and the rest in
  outline, and the saved toggle switches its heart from outline to fill (the works spec proves
  the path changes, not just the colour). Apple's enclosed variants (heart in a circle or a
  square) are not taken.
- **ref-05 M3 consistent style, matches the rule, not the look.** Beside Lockers, Storefront and
  Camera at 24 px, our LockerDoor, LockerOpen and Kiosk share the stroke, the round caps and the
  corners and do not stand out; M3's figure does the same with square ends, which we do not take.
- Honest weak spots: at 16 px LockerOpen's parcel's hole is 1.5 px (bold: 48 - 24 units x 16 / 256) and reads as "a box with a
  door" rather than "a parcel inside"; use LockerOpen at md or larger, and LockerDoor at xs. The
  xl Minus probe in Sizes shows Phosphor's duotone back square, which looks odd next to a bare bar;
  it is there to measure the front stroke, not as a usage example.
