# shop/elements/button

All variants, sizes, states

Status: 4 references saved, each opened and checked: design only, no page around it.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-m3-button-configurations.png (2048x1216) | https://lh3.googleusercontent.com/qtqOoy4NuC3QFb7pfhfLLiZPXFCDrM-rLo38WY2V4ao1NGmIml-wNHF0Gk4ydIEttrZsWWGMlACpZAu5YiQZTrK5NaG52Zqr0PSE4IpQVBoi=s0 | Material Design 3 (Google), Buttons specs: configurations figure, from m3.material.io/components/buttons/specs | 2026-10-30 | yes, design only: the spec's own figure, four numbered rows (sizes XS to XL, round and square shapes, the five types, 24 and 16 dp padding) on a dark dotted canvas, downloaded as the image file |
| ref-02-m3-state-layers.png (2048x800) | https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Fly2qnx2g-1p_state_layer_tokens%26value.png?alt=media | Material Design 3 (Google), States: state layer opacities figure, from m3.material.io/foundations/interaction/states/state-layers | 2026-10-30 | yes, design only: the spec's own figure, four columns (hover, focus, press, drag) each with a button, its state layer drawn as stacked planes and the layer's opacity, downloaded as the image file |
| ref-03-radix-themes-variants.png (2190x192) | https://www.radix-ui.com/themes/docs/components/button | Radix Themes (WorkOS), Button docs: Variant example | 2026-10-30 | yes, design only: the docs' live example box alone, five 'Edit profile' buttons (classic, solid, soft, surface, outline); the box's own rounded border is the only frame, no site navigation or code |
| ref-04-radix-themes-loading.png (2190x192) | https://www.radix-ui.com/themes/docs/components/button | Radix Themes (WorkOS), Button docs: Loading example | 2026-10-30 | yes, design only: the docs' live example box alone, the same five buttons in the loading state, a spinner in place of the label at the same width; only the box's own border around it |

Tried and not used: M3's per-state button shots (states overview, enabled/hovered/focused/pressed/
disabled) are 656 px, under the 1000 px floor; M3's buttons hero collage (guidelines, figure 01) is
decoration, not a spec; Apple HIG's buttons page timed out headless.

## What the real app needs (measured 2026-10-31, the scrapped shop)

- Actions that move money or state and must never fire twice: buy (`POST /api/orders`), request a
  top-up (`POST /api/wallet/top-up`, up to 3 pending per user, so a double click makes a second
  row), cash out, request a refund, list an item. Every one of them is a submit with a wait.
- Destructive actions with their own colour: cancel a listing, cancel an order, log out.
- Navigation that looks like a button: "Browse", "List an item", "Top up" on empty states and the
  home page, which must stay links (`<a href>`), open in a new tab, and be crawlable.
- Icon-only actions already have `IconButton` (shop/theming/iconography): 44 px round, the label on
  the button. This item does not duplicate it.

## What we take

- ref-01 (M3 configurations): **a size scale, a shape choice, a variant set ranked by emphasis,
  and padding that follows the size.** Ours: three sizes, `sm` 36 px (dense rows on desktop),
  `md` 44 px (the default: the same 44 px as IconButton and the WCAG 2.5.5 target), `lg` 52 px
  (the one main action of a page, full width on a phone); the square-ish shape, `rounded-control`
  (10 px, the spacing item's radius for controls) rather than the pill, which belongs to chips and
  status pills; horizontal padding 12 / 16 / 24 px by size. Variants ranked filled > tonal >
  outlined > text: `primary`, `secondary`, `outline`, `ghost`.
- ref-02 (M3 state layers): **every state is one translucent layer of the label's own colour
  laid over the container, so a state looks the same on every variant.** Ours: a `::before` layer in
  `currentColor`, hover 8 % (M3's value), press 14 %, focus marked by the ring instead (below).
- ref-03 (Radix variants): **the variant to palette mapping by step job**, which our palette was
  built on: solid = step 12 or 9 with its `on-` text, soft = step 3 background with step 12 text,
  surface/outline = step 1 background with the step 8 border (3:1, WCAG 1.4.11), and from
  `classic` the **bevel**: a lit top edge and a darker bottom edge on solid buttons, so a filled
  button reads as a thing you press, the tactile "canvas tote" note of the brief.
- ref-04 (Radix loading): **loading keeps the button's exact width and swaps the label for a
  spinner**, and the button cannot be pressed while loading.

## What we deliberately do not take

- ref-01: M3's pill default, XS and XL sizes (no shop action needs them), the `elevated` variant
  (the shop's raised surfaces are cards, not buttons), its purple and Roboto, its toggle buttons
  (filters and saved are chips and IconButton toggles, their own items).
- ref-02: the drag state (nothing in the shop is dragged); M3's focus layer (10 %): on ink a layer
  is nearly invisible, so focus is the 2 px ink ring with a 2 px offset IconButton already uses, one
  focus language for every control. Press is 14 %, not 10 %: on low-chroma paper and ink 10 % did
  not read as a change.
- ref-03: Radix's blue; `surface` and `outline` as two variants (ours is one `outline`, on paper-1);
  the classic bevel's gradient, kept to two inset edges.
- ref-04: greying the button out while loading. Ours keeps the variant's colour (the action is
  happening, not unavailable), and keeps the label in the DOM, transparent, so the accessible name
  and the width stay.
- A marigold (`tag`) button. The palette record decided primary actions are ink, so "press this"
  and "this is UniThrift" stay distinct; marigold stays on prices and the brand.
- Uppercase labels, letter-spaced labels, gradients, glow.

## The element to build (shop only)

`client/shop/components/button/button.tsx`: `Button` (a `<button>`, `type="button"` by default) and
`ButtonLink` (Next `Link`, the same look, for navigation).

| Prop | Values | Notes |
|---|---|---|
| `variant` | `primary` (ink: `paper-12` bg, `on-paper` text, bevel), `secondary` (`paper-3` bg, `paper-12` text), `outline` (`paper-1` bg, `paper-8` border, `paper-12` text), `ghost` (no bg, `paper-12` text), `danger` (`critical-9` bg, `on-critical` text, bevel) | default `primary` |
| `size` | `sm` 36 / `md` 44 / `lg` 52 px tall; label `type-body-sm` / `type-body` / `type-body-lg` (14 / 16 / 18, 19 from 768 px) Figtree 600; icon xs / sm / md; padding 12 / 16 / 24 | default `md` |
| `icon`, `iconEnd` | an icon name from the map | leading / trailing |
| `block` | full width | phone CTAs |
| `loading` | spinner over the transparent label, `aria-busy`, `aria-disabled` and the click swallowed (not the `disabled` attribute: that would throw keyboard focus to the page mid-submit) | width unchanged, focus kept |
| `disabled` | `paper-4` bg, `paper-8` text, no border, no bevel, no layer | outline: `paper-6` border; ghost: `paper-8` text |

Motion: background and shadow 120 ms; press moves a bevelled button down 1 px (none under reduced
motion); the spinner turns at 0.8 s per turn, still under reduced motion and QA mode. The full
inline-loading motion is its own item (`shop/loading/inline-loading`), which may replace the glyph.

## Our states to design

- Every variant x every size, with and without a leading and a trailing icon, and full width.
- Each variant: default, hover, focus-visible, active (pressed), disabled, loading.
- `ButtonLink`: default, hover, focus-visible.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

- Sizes: heights 36 / 44 / 52, radius 10 px, label Figtree 600 at 14 / 16 / 18 px (19 from 768).
- Each variant computes its tokens; label contrast at least 4.5:1 and the outline border at least
  3:1 against paper-1 and paper-2, measured in the browser.
- States: hover lays an 8 % layer, press 14 % and a 1 px drop on bevelled variants; Tab shows the
  ink ring, a mouse click does not.
- Disabled and loading cannot be activated (click, Enter, Space: the handler never runs); loading
  keeps the exact width, `aria-busy="true"`, its accessible name and keyboard focus.
- Enter and Space activate a button; `ButtonLink` is an `<a href>` and navigates.
- **The real one: a throwaway buyer, signed in through the API, presses "Request a ₱100 top-up"
  in the harness's live cell; the request is held, the button shows loading, a second click lands
  on it; once released, exactly one `POST /api/wallet/top-up` was sent, exactly one pending manual
  top-up row exists for that buyer in the DB, and the cell shows the reference the API returned.**

## Reference comparison (review/side-by-side-*.png, read 2026-10-31)

- ref-01 (M3 configurations): **matches its intent.** A size row that grows height, label and
  padding together (ours sm / md / lg beside M3's XS to XL), one shape held across every variant,
  and the variants in the same descending emphasis, filled > tonal > outlined > text, each a step
  quieter than the last. **Differs on purpose:** three sizes not five; the 10 px `control` corner,
  not the pill (M3's "square" option is the nearer one); no `elevated`; ink and paper, not purple.
- ref-02 (M3 state layers): **matches.** Hover and press are one translucent layer of the label's
  own colour over the container: a light wash on paper buttons, a lighter ink on the ink button, a
  pinker brick on danger (captured per variant in the state baselines). **Differs:** press is 14 %,
  not 10 %; focus is the 2 px ink ring outside the button rather than a 10 % layer (on ink a layer
  is nearly invisible); no drag state.
- ref-03 (Radix variants): **matches.** The five variants stand side by side as Radix's do, and map
  onto the palette by the same step jobs: solid on 12 (and critical 9) with the `on-` text, soft on
  paper-3, outline on paper-1 with the step-8 edge, ghost as text. The classic bevel survives as
  two inset edges on ink and brick, flattening on press. **Differs:** Radix's blue; one `outline`
  instead of `surface` plus `outline`; no gradient in the bevel.
- ref-04 (Radix loading): **matches.** The spinner sits where the label was and every loading
  button keeps its rest width (measured equal by the works spec). **Differs on purpose:** Radix greys
  every loading button out; ours keep the variant's colour, so a loading "Buy" still reads as the
  main action in progress, not as unavailable. Disabled is the grey one.
