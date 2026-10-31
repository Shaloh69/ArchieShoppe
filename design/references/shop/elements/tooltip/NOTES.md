# shop/elements/tooltip

Tooltip / popover

Status: 6 references saved, each opened and checked: design only, no page around it. Built and gated 2026-10-31 (gate PASS 9/9).

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-m3-plain-and-rich.png (1352x700) | https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Fme6qs96y-02.png?alt=media | Material Design 3 (Google), Tooltips guidelines: plain and rich tooltip | 2026-10-31 | yes, design only: the guideline figure alone: a dark one-line "Plain Tooltip" chip (1) beside a light rich tooltip card with a title, three lines of text and an "Action" text button (2), on M3's lavender ground; no site chrome |
| ref-02-m3-plain-icon-label.png (1004x600) | https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Fme6qu5gx-03-do.png?alt=media | Material Design 3 (Google), Tooltips guidelines: a plain tooltip labels an icon-only button | 2026-10-31 | yes, design only: the "Do" figure alone: a video-call control bar of round icon buttons, the pointer on "present", a dark "Present now" tooltip just above it; the photo is the figure's own content |
| ref-03-m3-rich-extra-info.png (1004x600) | https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Fme6qx7on-05-do.png?alt=media | Material Design 3 (Google), Tooltips guidelines: a rich tooltip with extra information and an action | 2026-10-31 | yes, design only: the "Do" figure alone: an "add person" icon button in a rail, a light card below-right of it with "Add others", two lines of explanation and "Learn more" |
| ref-04-m3-rich-positions.png (1352x1096) | https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Fme6riq0z-15.png?alt=media | Material Design 3 (Google), Tooltips guidelines: four rich tooltip positions from dynamic placement | 2026-10-31 | yes, design only: the figure alone, four phone corners each with a paint-brush button and the same rich tooltip placed below-right, above-left, above-right and below-left so it stays on screen |
| ref-05-carbon-toggletip-overview.png (1216x912) | https://s3.us-south.cloud-object-storage.appdomain.cloud/cxp-prod-payload-cms/toggle-tip-usage-1.png | Carbon Design System (IBM), Toggletip usage: overview, an info button opening a toggletip | 2026-10-31 | yes, design only: Carbon's drawn product mock (its own illustration, not the docs site): a "Support cases" heading with an ⓘ, a dark toggletip below it with a caret pointing at the ⓘ, text, "Learn more" and a "Manage cases" button |
| ref-06-carbon-toggletip-anatomy.png (1216x810) | https://s3.us-south.cloud-object-storage.appdomain.cloud/cxp-prod-payload-cms/toggle-tip-usage-anatomy.png | Carbon Design System (IBM), Toggletip usage: anatomy | 2026-10-31 | yes, design only: the anatomy figure alone: (1) the ⓘ trigger, (2) the caret, (3) the container with text, a link and a button; numbered callouts are the figure's own |

Ruled out while choosing (2026-10-31): Carbon's "placement" and "scrolling toggletip" figures (the
same toggletip again, nothing new beyond ref-04's placement); M3's spacing figure (one plain
tooltip and a 4 dp measure, kept as a number below instead). Our scrapped UI never counts.

## What the real app needs (measured 2026-10-31, the code, the API and the local DB)

- The scrapped shop has **one** tooltip: HeroUI's `Tooltip` on the admin shell's "M" menu button
  (`components/unithrift/shell-nav.tsx`), and information hidden in `title=` attributes (the
  profile's "An admin checks new accounts..." note), which a phone never shows and a keyboard
  never reaches.
- Every price in the shop is fee-inclusive and never explained: the item page prints "incl.
  ₱60.00 fee", browse prints "incl. service fee". The API has the whole breakdown: `GET
  /api/items/:id` serves `price` (what the seller listed, a string), `serviceFee` and
  `displayPrice`; `GET /api/config/platform-fee` serves `feePct` (8 locally, set by an admin with
  `PATCH /api/config/platform-fee`, read fresh on every request, no cache). Example in the DB:
  "Desk Lamp with Clamp", ₱750 + ₱60 = ₱810, seller "Ivy T.".
- What the seller is paid: **the listed price, when the sale completes** (an admin's completion,
  a denied refund, or the 24 h hold running out). Checked before writing that sentence, and found
  wrong: the payout followed the fee at settlement, not at purchase, and the hold release wrote
  no commission and could pay twice. Fixed first (`6c4c14c`,
  `docs/decisions/sale-payout-at-purchase-price.md`, `qa/tests/api-audit/sale-payout.spec.ts`).
- Icon-only controls the redesign already has: `IconButton` (iconography: saved, filter, sort,
  close, notifications...) and the avatar's account button. Each has its name in `aria-label`;
  sighted mouse users see only the glyph.

## What we take

- ref-01 (M3 plain and rich): **two different things, drawn differently.** A plain tooltip is a
  small ink label, one line; a rich one is a light card with a title, text and an action. Ours:
  `Tooltip` (ink, `paper-12` ground, `paper-1` text, 14 / 20 at 500, 4 px corners, 28 px tall)
  and `Toggletip` (a `paper-1` card, `rounded-card` 14 px, the overlay shadow and a `paper-6`
  hairline, 16 px padding, a title in 16 / 600, text in `type-body-sm`, an optional action row).
- ref-02 (M3 icon label): **a plain tooltip names an icon-only button, above it, centred, on
  hover**, and says what it does in a word or two ("Present now"). Ours: "Save", "Filter",
  "Notifications"; the text is exactly the button's accessible name.
- ref-03 (M3 rich extra info): **a rich tooltip explains, in two or three sentences, and may
  offer one way to learn more.** Ours: the service fee, "Photographed on drop-off", a held order's
  24 h; at most one action, a text link.
- ref-04 (M3 positions): **placement follows the space**: preferred side first, the other side
  when it does not fit, and the card slid along so it never leaves the screen. Ours: a tooltip
  prefers above, a toggletip below; either flips; both clamp to the page gutter (8 px for a
  tooltip, 16 px for a toggletip, the shop's phone gutter).
- ref-05 / ref-06 (Carbon toggletip): **the trigger is a small ⓘ you click (or press), not
  hover, and a caret on the card points back at it.** Ours: the ⓘ is the `info` glyph at 20 px
  in a 24 px circle with a 44 px target; open, it shows its fill twin in ink (a solid disc, the "i" cut out); the card's caret sits
  over the trigger's centre even when the card is slid against a screen edge. A text trigger too
  ("incl. ₱60.00 service fee ⓘ", dotted underline) for prices.

## What we deliberately do not take

- ref-01 / ref-03 / ref-04: **a rich tooltip on hover.** Hover does not exist on a phone and a
  rich tooltip that vanishes when the pointer moves loses its link (M3 ref-18 itself says don't
  make one persistent on an icon button). Everything longer than a label is a toggletip, opened
  by a click or a tap, closed by Escape, a click elsewhere or the trigger again.
- ref-02: **tooltips carrying information.** A tooltip here only repeats an icon-only control's
  name; anything a person needs to know goes in a toggletip or on the page (a phone shows the
  tooltip only on a long press).
- ref-01 / ref-03: M3's lavender, its purple action colour. Our link is ink, underlined.
- ref-05 / ref-06: Carbon's dark toggletip and its filled blue button. A dark card holding a
  paragraph reads heavy on paper; dark is kept for the one-line label, so the two never look
  alike. No buttons inside a toggletip: one link at most (Carbon's two actions crowd a phone).
- M3's 4 dp gap: our icon buttons draw a 2 px focus ring 2 px outside, so the tooltip sits 8 px
  off the 44 px target, clear of the ring.

## The element to build (shop only)

`client/shop/components/tooltip/` (`tooltip.tsx`, `toggletip.tsx`, `place.ts`, `tooltip.css`),
both on the native Popover API (the top layer: never clipped by a card's `overflow`, never under
a sticky bar), positioned in page coordinates so they scroll with the page.

| Export | What | Notes |
|---|---|---|
| `Tooltip` | wraps one icon-only control; shows its name | `content` (must equal the control's accessible name), `side?: "top" \| "bottom"` (top), `open?` (forced, harness). The bubble is `aria-hidden`: the name is already on the control |
| `TooltipIconButton` | `IconButton` + its `Tooltip`, one label for both | the props of `IconButton` |
| `Toggletip` | an ⓘ (or text) trigger that opens a card | `label` (the trigger's name, e.g. "About the service fee"), `title?`, `children` (the text), `action?` (one link), `trigger?` (visible text: the text variant), `side?: "bottom" \| "top"` (bottom), `open?` (forced, harness) |
| `place()` | the placement maths, shared | preferred side, flip, slide, clamp, caret x |

Behaviour:

- **Tooltip**: mouse or pen hover shows it after 400 ms; moving to another icon button within
  600 ms of one closing shows the next at once; keyboard focus (`:focus-visible`) shows it at
  once. It hides 120 ms after the pointer leaves (time to move onto the bubble: hoverable,
  WCAG 1.4.13), on blur, on a press, and on Escape (focus stays; Escape is used up only when a
  tooltip was showing). On touch a 500 ms long-press shows it; it hides 1.5 s after the finger
  lifts. One at a time.
- **Toggletip**: `popover="auto"` with the trigger as its `popovertarget`, so the browser does
  the toggling, Escape, a click elsewhere, one-open-at-a-time and focus going back to the trigger;
  `aria-expanded` follows. The card follows the trigger in the DOM, so Tab goes from the trigger
  into the card's link.
- **Motion**: the tooltip fades and rises 2 px in 120 ms; the toggletip fades and grows from 97 %
  at its caret in 160 ms. Reduced motion and the QA freeze: no motion, shown at once.

## Our states to design

- Tooltip: above (default), below (`side="bottom"`), flipped below when the control is at the
  top of the screen, slid in from the left and the right edge at 390 px; a long label wrapping
  at 240 px. Its control: rest, hover (tooltip showing), focus-visible (tooltip showing), active,
  disabled (no tooltip: a disabled control gets no pointer events; its name is still read).
- Toggletip trigger, ⓘ and text: rest, hover, focus-visible, active, open (the fill glyph in ink /
  ink text with a solid underline).
- Toggletip card: title + text + link; text only; below (default), above, slid against the left
  and right edges at 390 px with the caret still over its trigger; the fee breakdown (rows with
  tabular figures and a rule before the total).

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

- Tooltip: not shown before 400 ms of hover, shown after; shown at once on Tab focus; hidden by
  Escape with focus still on the control; still shown while the pointer travels onto the bubble,
  hidden after it leaves both; one at a time; the bubble's text equals the control's accessible
  name for every tooltip in the harness; a long-press on touch shows it; inside the viewport at
  390 px for controls at both edges and the top.
- Toggletip: a click opens it (`aria-expanded="true"`), the trigger again closes it; Escape closes
  it and focus is on the trigger; a click elsewhere closes it; opening a second closes the first;
  Tab from the trigger reaches the card's link; inside the viewport at 390 px at both edges and
  near the bottom (flips above); the caret's centre within 1 px of the trigger's centre.
- **The real ones, against the local API and DB:**
  1. The fee: an item listed by a throwaway seller at ₱200 with the fee at 8 %; the live cell
     reads `GET /api/items/:id` and `GET /api/config/platform-fee`: the trigger reads "incl.
     ₱16.00 service fee", the card's rows read ₱200.00 to the seller's name, "Service fee, 8 %"
     ₱16.00 and "You pay" ₱216.00, each equal to the API and the DB's `items.price`. An admin sets
     the fee to 10 % through the API; after a re-read the card says 10 %, ₱20.00 and ₱220.00. The
     fee is restored whatever happens. A buyer then buys the item: the order's amount equals the
     card's "You pay", and an admin's completion pays the seller the card's item price.
  2. Save: a throwaway buyer signed in; the live cell's save button's tooltip and name read
     "Save"; a click sends one `POST /api/wishlist/:id`, the DB has the wishlist row, and the
     tooltip and name now read "Remove from saved" (`aria-pressed="true"`); a second click
     deletes the row and reads "Save" again.

## Reference comparison (review/side-by-side-*.png, read 2026-10-31)

- ref-01 (M3 plain and rich): **matches its intent.** Two things drawn differently: one-line ink
  labels ("Save", "Notifications", "Filter") and paper cards with a title, text and a link.
  **Differs on purpose:** the rich one opens on a click, never on hover; our ink is the palette's
  `paper-12`, not M3's grey; the link is ink and underlined, not purple.
- ref-02 (M3 icon label): **matches.** The label sits above the icon button, centred, says what
  the button does in a word or two, and is exactly the button's name (the works spec checks every
  one). **Differs:** 8 px off the 44 px target, not 4 dp, so it clears the focus ring.
- ref-03 (M3 rich extra info): **matches.** A short title, two or three sentences, one link
  ("How lockers work"); the fee card adds rows, which M3's text-only card has no need for.
  **Differs:** no hover; the card is the shop's paper with a hairline, 14 px corners.
- ref-04 (M3 positions): **matches.** Preferred side first, the other side when there is no room
  (the works spec drives both flips at 390 px), slid along the gutter at both edges; held open in
  the harness, the left and right cards sit against the 16 px gutter. **Differs:** a caret, which
  M3 does not draw (Carbon's, below), so a slid card still says which ⓘ it explains.
- ref-05 / ref-06 (Carbon toggletip): **matches.** A small ⓘ beside a label opens a card on click
  or Enter, with a caret on the ⓘ, text and a link; the caret stays within 1 px of the ⓘ's centre
  when the card is slid (works spec). **Differs:** paper, not Carbon's dark card; no button inside;
  open, the ⓘ turns into its solid ink twin so it is clear which one is open.

## Findings while building (2026-10-31)

- **Three money bugs found by asking what the fee card may truthfully say, fixed before the
  element (CLAUDE.md §7.3, owner told).** `6c4c14c`: the seller's payout followed the fee at
  settlement (₱196.36 for a ₱200 listing after the fee rose); the hold release could pay twice and
  wrote no commission or audit row. `3a53ede`: the total shown was not always the total charged
  (₱200 at 10 % shown ₱220.01, charged ₱220.00; a ₱10.51 fee on ₱150 at 7 %). Both in
  `docs/decisions/sale-payout-at-purchase-price.md`, audited in `sale-payout.spec.ts` (5 tests,
  each failing on the old code). The works spec's fee test covers the whole chain: card, charge,
  payout after a further fee change.
- ts-node-dev on Windows did not notice files replaced by `git stash` / `stash pop`; the API kept
  serving old code (and two stale API trees were found running from earlier sessions). Touch the
  file, then check the respawn line in the API log before trusting a run.
- A bubble placed by measuring the viewport flipped when it was off screen (a full-page capture,
  or a card held open further down): only an on-screen trigger flips, and the harness's held-open
  bubbles never do.
- The card is placed in the frame after it opens (before the first paint, so no one sees it at
  the UA's centred default); a test reading its box straight after the click saw x = 0. `data-side`
  is written on placement and removed on close, and the specs wait for it.
- The first open ⓘ (the fill glyph in paper on an ink disc) read as a muddy double ring; the open
  state is now the fill glyph alone in ink.
- The "active" capture ends with a mouse-up on the trigger: a click that opens the card; and a key
  pressed while the trigger has focus turns it into keyboard focus. The visual spec closes the
  card and blurs before capturing "open".
