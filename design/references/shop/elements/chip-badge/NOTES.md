# shop/elements/chip-badge

Filter chips, count badges

Status: 6 references saved, each opened and checked: design only, no page around it.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-m3-filter-chips-shopping.png (1004x600) | https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Fm8sn3s8s-32.png?alt=media | Material Design 3 (Google), Chips guidelines: filter chips for shopping categories | 2026-10-31 | yes, design only: M3's own figure: a phone frame, "Electronics" app bar, "Shop popular categories:", five outlined filter chips in two rows, "Games consoles" selected (tinted, leading check); no site chrome |
| ref-02-m3-filter-chips-multi.png (1352x600) | https://lh3.googleusercontent.com/_FpN2Q4Pn2ev44ZnzH3j7EUtUJdwZ7AqRLNVQjhY8btJIKk135AcrsJAjufT287fOoUU5QbPvcm586-RL9RJTPDGJSBQAW7WZ1QIQabJ5P1Naw=s0 | Material Design 3 (Google), Chips guidelines: multi-select filter chips | 2026-10-31 | yes, design only: M3's own figure: a search field, four chips under it with Slides and Sheets selected (tint + check), "About 302 results" and one result; no site chrome |
| ref-03-m3-filter-chips-scroll.png (1004x796) | https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Flztl40h2-42.png?alt=media | Material Design 3 (Google), Chips guidelines: a scrolling row of filter chips | 2026-10-31 | yes, design only: M3's own figure: a phone frame, "Filter results", a Category row of chips running off the right edge, a Color row with one selected chip carrying a trailing ×; no site chrome |
| ref-04-m3-badge-counts.png (1352x600) | https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Fme8ks60f-13.png?alt=media | Material Design 3 (Google), Badge guidelines: number badges and the 999+ cap | 2026-10-31 | yes, design only: M3's own figure on its dotted ground: a nav bar of four icons with red number badges 3, 10, 99+, 999+ on their corners; nothing else |
| ref-05-m3-badge-tab-end.png (1004x600) | https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Fme8kyp7i-18_do.png?alt=media | Material Design 3 (Google), Badge guidelines: a count at the end of a tab | 2026-10-31 | yes, design only: M3's own figure: a heart, "Favorites", a red 84 badge after the label, the active-tab bar under it; nothing else |
| ref-06-shadcn-badge-demo.png (1280x208) | https://ui.shadcn.com/view/new-york-v4/badge-demo | shadcn/ui (shadcn), Badge demo (new-york-v4 view page) | 2026-10-31 | yes, design only: shadcn's view page renders the demo alone, cropped to its column (first capture at 1440 wide was mostly empty space, deleted and re-taken at 320): four variants, a Verified badge with an icon, round count badges 8, 99, 20+ |

## What the real app needs (measured 2026-10-31, the scrapped shop, the API and the local DB)

- The scrapped browse page drew its category filter as hand-built emoji pills, built from the
  categories seen in one page of results; no count, no shared chip, no badge anywhere in the shop.
- Browse filters the API serves (`GET /api/items`, `itemService` query schema): `category` (one
  string per request), `condition` (one value per request), `minPrice`, `maxPrice`, `search`,
  `sortBy`. Every response carries `total`, so a category's count is `total` for
  `?category=<c>&limit=1`. The sell form's categories are Clothing, Accessories, Shoes, Tech.
- Local DB today: 1 ACTIVE item (Tech), 3 PENDING, 59 SOLD, 161 REMOVED. So most categories count
  0 right now: the zero state is a real one, not a made-up one.
- A real count to badge: saved items. `GET /api/wishlist` returns the signed-in user's saved
  items that are still ACTIVE; `POST /api/wishlist/:itemId` toggles one (`{ saved }`),
  `DELETE /api/wishlist/:itemId` removes one. Nothing else in the shop has a count today (no
  notifications endpoint yet; that is `shop/components/notification-item`'s business).
- Order, item and refund statuses are the next row (`shop/elements/status-pill`), not this one.

## What we take

- ref-01 (M3, shopping categories): **a filter chip is a short label in a rounded outline, in a
  row under a plain-language label for the row** ("Shop popular categories:"); **selected gains a
  fill and a leading check**, so selection is a shape change too, not colour alone. Ours: the
  category row.
- ref-02 (M3, multi-select): **several chips can be on at once, each with its own check**, the
  results count right under the row. Ours: conditions, and the result count the filter-bar will
  show.
- ref-03 (M3, scrolling row and removable chip): **at phone width a row of chips scrolls sideways
  and the last chip is cut by the edge**, the cut itself saying "more this way"; **an applied
  filter can be a chip with a trailing × that removes it**. Ours: the browse row on a phone, and
  the "active filters" line.
- ref-04 (M3, number badges): **a count on an icon's corner, a small pill that grows with the
  number and caps** ("99+"). Ours: the saved-items heart in the nav.
- ref-05 (M3, badge after a label): **beside a text label the count sits after the label, never
  over it**. Ours: a count after a nav link's or tab's text, and a chip's count after its label.
- ref-06 (shadcn): **badges are full pills, a round one for a single digit**, numbers in
  tabular figures, **a solid ink badge as the default**, an outline one as the quiet variant.

## What we deliberately do not take

- ref-01, ref-02, ref-03: M3's lavender tint for the selected chip. **Selected is ink** with a
  light check, as every checked control in this shop is (checkbox, switch, radio card edge;
  `shop/elements/checkbox-radio-switch`), and the palette keeps marigold off control states.
  M3's 8 dp corners: ours are full pills, so a chip never reads as one of our 10 px buttons.
- ref-03: the colour swatches inside chips (the shop has no colour attribute); a separate × target
  inside a toggle chip (ours: the whole applied-filter chip is one button, "Remove filter: Shoes").
- ref-04, ref-05: **red badges**. In this palette `critical` means errors and only errors (palette
  record, Atlassian roles); a count of saved items is not an error. Ours is ink, and a marigold
  `tag` tone only for "new" counts (the palette's job for `tag`). The 999+ cap: ours caps at 99+
  (the shop never needs more than two digits in a nav icon).
- ref-06: the blue "Verified" badge (the shop never says verified: items are "photographed on
  drop-off", G5) and the red destructive badge; a status word in a badge (that is the status pill).

## The element to build (shop only)

`client/shop/components/chip/` (`chip.tsx` + `chip.css`):

| Export | What | Notes |
|---|---|---|
| `ChipGroup` | `role="group"` named by a visible label above the row | `layout: "wrap" \| "scroll"`; scroll keeps one row and scrolls sideways (ref-03), with room for the focus ring |
| `Chip` | `<button type="button" aria-pressed>` | label, optional `count` (shown after the label, ref-05), optional leading `icon`; pressed: ink fill + check in place of the icon; `disabled` |
| `RemoveChip` | `<button type="button">` with a trailing × | an applied filter; accessible name "Remove filter: <label>" |
| `CountBadge` | a pill with the number | `count`, `max` (99, shows "99+"), `tone: "ink" \| "tag" \| "outline"`, `srLabel` (what a screen reader hears; the visible number is aria-hidden, so "99+" is heard as the real count); nothing at 0 unless `showZero` |
| `IconCount` | an icon with a `CountBadge` on its corner (ref-04) | the badge ringed by the surface colour so it reads off the icon |

| Part | Value |
|---|---|
| Chip | 36 px tall (the small button's height), a transparent extension to a 44 px target; `rounded-pill`; 14 px inline padding (12 on the side with an icon or check); 6 px between parts; `type-body-sm` 500; rest `paper-1` ground, 1 px `paper-8` edge (the outline button's), `paper-12` text |
| Hover, press | the button's state layer in currentColor: 8 %, 14 % |
| Pressed | `paper-12` fill and edge, `paper-1` text, a 16 px bold check (Phosphor Check, as the checkbox's) |
| Count in a chip | 20 px pill, `type-caption` 600 `tnum`; rest `paper-4` ground, `paper-12` text; pressed `paper-1` at 22 % on the ink, `paper-1` text |
| Disabled | transparent ground, `paper-6` edge, `paper-8` text, no state layer (a category with nothing for sale) |
| Focus | the button's ring: 2 px `paper-12` at 2 px offset |
| RemoveChip | the pressed look with a trailing 16 px × (`close`) |
| CountBadge | 20 px tall, min 20 px wide (a circle for one digit), 6 px inline padding, `rounded-pill`, `type-caption` 600 `tnum`; ink: `paper-12` with `paper-1` text; tag: `tag-9` with `on-tag`; outline: `paper-1` with a 1 px `paper-8` edge and `paper-12` text |
| IconCount | the badge's centre on the icon's top-right corner, a 2 px ring in the surface colour (`--badge-ring`, `paper-1` by default) |

Motion: a badge whose count changes pops from 80 % to 100 % in 160 ms; the chip's fill and check
fade 120 ms. Nothing under reduced motion or the QA freeze.

## Our states to design

- Chip: rest, pressed, with a count, pressed with a count, with an icon, disabled at 0; hover,
  focus-visible, active; on paper-1, paper-2, paper-3.
- ChipGroup: wrap (the four real categories with "All"), scroll at 390 (cut at the edge),
  multi-select (conditions, two pressed).
- RemoveChip: one and two applied filters; hover, focus-visible, active.
- CountBadge: 1, 8, 12, 99, 100 (shows 99+), 0 (nothing) and 0 with `showZero`; each tone.
- IconCount: the heart with 3 and with 99+, on paper-1 and paper-2.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

- A chip is a button whose pressed state is `aria-pressed`; its name is its label and count
  ("Shoes 2"); a group is a `group` named by its visible label; a disabled chip cannot be pressed.
- The chip's target is at least 44 px tall although it draws 36; the whole chip is the target.
- Keyboard: Tab reaches each chip, Space and Enter press it, the ring shows; in a scrolling row a
  focused chip off the edge is scrolled into view; removing an applied filter puts focus on its
  chip in the row (never on the page).
- A badge's visible "99+" is heard as the real count (120); nothing is drawn at 0.
- Contrast in the browser: chip label 4.5:1 on paper-1/2/3, the chip edge 3:1, the pressed label
  and check on ink 4.5:1, a badge's number on its fill 4.5:1 (each tone).
- **The real ones, against the local API and DB:**
  1. Category chips: with a throwaway listed in Shoes, the row shows All, Clothing, Accessories,
     Shoes, Tech, each chip's count equal to the DB's ACTIVE count in that category and All's
     equal to every ACTIVE item; a category at 0 is disabled. Pressing Shoes shows the DB's
     Shoes count of results and an applied "Shoes" chip; pressing that chip's × goes back to all
     (the DB's ACTIVE count), unpresses Shoes and leaves focus on it.
  2. Saved count: a buyer who saved the throwaway (`POST /api/wishlist/:id`) sees the heart's
     badge read 1, equal to the DB's wishlist rows for that buyer on ACTIVE items; removing it in
     the cell sends `DELETE /api/wishlist/:id`, the badge goes and the DB has 0; saving it again
     brings 1 back.

## Reference comparison (review/side-by-side-*.png, read 2026-10-31)

- ref-01 (M3, shopping categories): **matches its intent.** A plain label over a row of short
  pill-outlined chips; the pressed one gains a fill and a leading check, so the change is a shape
  as well as a colour; the category row carries the real four categories and "All".
  **Differs on purpose:** ink, not lavender; full pills, not 8 dp corners; each chip carries its
  count after the label, and a category with nothing for sale is drawn disabled at 0.
- ref-02 (M3, multi-select): **matches.** Several chips pressed at once, each with its own check
  (Condition: Like new and Good). **Differs:** the results line is the live cell's job and the
  filter-bar's, not drawn under every row.
- ref-03 (M3, scrolling row, removable chip): **matches.** "Popular this week" keeps one row and
  scrolls, the last chip cut by the edge; applied filters are chips with a trailing ×.
  **Differs:** the whole applied chip is one button named "Remove filter: Shoes"; no swatches.
- ref-04 (M3, number badges): **matches.** Counts on an icon's top-right corner, pills that widen
  with the number and cap ("99+"), ringed by the surface they sit on (paper-1, 2 and 3).
  **Differs:** ink, not red (critical means errors here); the cap is 99+, not 999+.
- ref-05 (M3, badge after a label): **matches.** "Saved 3" and "New in Tech 5" put the count after
  the label, never over it; a chip's count sits the same way. **Differs:** ink and marigold, no red.
- ref-06 (shadcn badges): **matches.** Full pills, a circle for one digit (measured: width equals
  height), tabular figures, a solid ink default and an outline variant. **Differs:** no blue
  "Verified" (the shop never says verified) and no red destructive badge; the marigold tone is the
  palette's "new".

## Findings while building (2026-10-31)

- **A held chip lost presses near its edge.** The old design's unlayered
  `button:not(:disabled):active { transform: scale(0.97) }` (`packages/design-system/theme.css`,
  Phase 3) shrank a held chip to 34.92 px (measured with `elementFromPoint` while the mouse was
  down), so a press 3.5 px below the 36 px chip, inside its 44 px target, went down on the chip
  and up on the card, and the click went to the card. The chip opts out with an unlayered
  `.chip:not(:disabled):active { transform: none }`; its press is its 14 % state layer. The works
  spec presses 3.5 px above and below the chip and failed before the fix. The new Button also
  inherits that scale; it is not a target-edge problem there (no extended target), and that old
  rule goes when the last old page does.
- React warned about `key` after a props spread in `CountBadge` (the JSX transform treats it as a
  list child): `key` now comes first.
- The harness repeats labels further down ("Category", "Remove filter: Shoes"): every live lookup
  in the works spec is scoped to its cell.
- Real data: the local DB has one ACTIVE item, so Clothing and Accessories count 0 and are drawn
  disabled in the live row; the works spec asserts disabled exactly when the DB's count is 0.
