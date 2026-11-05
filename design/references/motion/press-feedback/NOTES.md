# motion/press-feedback

Hover / press / focus

Status: built from gated template items (gate.json `reuses`); no reference images of its own (owner ruling 2026-11-04:
an item built from already-gated template items names them instead of gathering references).

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|

## What the real app has

- Every pressable control in the shop is a gated template item, and each already carries its own hover, press and focus
  feedback, built from its own references: `elements/button` (M3 state layers: a `::before` layer at 8 % on hover, 14 % on
  press, a bottom edge that flattens when pressed, 120 ms), `elements/chip-badge` (filter chips), `elements/checkbox-radio-
  switch` (choice controls), `components/tabs-segmented` (tabs and segments), `components/item-card` (the card's link and
  its heart `IconButton`). Focus is a 2 px paper-12 outline offset 2 px, on `:focus-visible` only.
- What is missing is the proof that they behave as **one system**: the same timing, a visible change on hover and on press,
  keyboard-only focus rings, and nothing moving under reduced motion. This item is that proof and the one board that shows
  them side by side; it adds no new look.

## What we take

- `elements/button`: the state-layer model (hover 8 %, press 14 %) and the 120 ms timing every other control is held to.
- `elements/chip-badge`: the chip's hover and pressed (selected) feedback.
- `elements/checkbox-radio-switch`: the choice controls' hover ring and press feedback.
- `components/tabs-segmented`: the tab and segment hover and press feedback.
- `components/item-card`: the heart `IconButton`'s hover / press background and the card link's focus ring.

## What we deliberately do not take

- No new hover scale, glow or ripple: the gated items' own feedback stands; a ripple would be a second system.
- No feedback that depends on colour alone (each pressed state also changes shape or an edge, from the gated items).

## Our states to design

- The board: each control at rest, hovered, keyboard-focused and pressed, drawn with the visual spec's state captures.
- Timing: every control's feedback transitions in 80-200 ms; none instant, none slow.
- Focus: visible ring for keyboard focus; no ring after a mouse press.
- Reduced motion: the state changes still happen, the transitions collapse to none (theme.css's rule).

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On `/harness/motion/press-feedback` (the gated controls, live):
1. **Hover** changes each control's drawn state (its state layer, background or border, measured with getComputedStyle)
   from rest, and **press** (mouse down) changes it again or differs from rest.
2. **Timing**: every control's feedback transition lasts 80-200 ms.
3. **Focus**: Tab draws the 2 px outline on each control; a mouse press does not.
4. **Reduced motion**: the transitions collapse (under 1 ms), and hover still changes the state.

## Reference comparison

Built from gated items: the board's captures are compared against each reused item's own gated baselines (they must not
change: the gated items' visual sets pass unchanged), and the verdict is in the works results below. Current captures at
390, 768, 1440 in `review/`; read 2026-11-05: every control draws as in its own gated harness (primary and outline buttons,
the Books chip, the heart icon button, the checkbox, the switch, the Tiles / Rows segmented control), on raised cells.
The state captures (`shop-motion-press-feedback-{chip,icon-button,switch}-{default,hover,focus-visible,active}`) show the
hover layer, the 2 px keyboard ring and the pressed state of each.

Works (`qa/tests/works/shop/motion-press-feedback.works.spec.ts`, 3/3 on the live board, QA mode off): for all seven
controls, hovering changes the drawn state (computed background / border / shadow / opacity / transform of the control, its
`::before` and its drawn box) and a mouse press changes it from rest; each one's longest feedback transition is between 80
and 200 ms (the button family at 120 ms); a mouse click on the button, the chip and the icon button leaves no outline,
while reaching the primary and outline buttons, the chip and the icon button with Tab makes them `:focus-visible` with a
solid ring; under reduced motion the transitions are under 1 ms and hovering still changes the state.
