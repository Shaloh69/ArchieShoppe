# loading/skeletons

Skeletons

Status: 3 references saved and checked.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-dribbble-finance-skeleton-frames.png (1600x966) | https://dribbble.com/shots/12105359-Skeleton-Loading-for-a-Finance-App | Dribbble shot 12105359, Skeleton Loading for a Finance App (Isaac Sanchez); 12 frames of its own 11.7 s video at 0.98 s steps, drawn into one sheet | 2026-11-05 | yes, design only: the shot's video frames only (a phone held in a hand, as the shot was filmed); a spending dashboard ($204.05, a period picker, "Last Purchases" rows); choosing a new period draws the whole screen as a skeleton in the same layout (3.9-4.9 s: header bar, avatar circle, two tiles, list rows of two lines and an amount), then the real content replaces it; a second change (8.8-9.8 s) keeps the header and the balance real and skeletons only the list |
| ref-02-carbon-progressive-loading.png (2240x1454) | https://carbondesignsystem.com/patterns/loading-pattern/ | Carbon Design System, Loading pattern: figure "Second phase of a dashboard using skeleton states to demonstrate progressive loading" | 2026-11-05 | yes, design only: the docs' own figure image (a mock IBM Cloud window): the shell, the title "Resource list", the "Create resource" button, the column headings and the filter fields are already real, and the eight table rows are still empty skeleton rows |
| ref-03-carbon-text-skeleton.png (2240x1184) | https://carbondesignsystem.com/patterns/loading-pattern/ | Carbon Design System, Loading pattern: figure "Example of a text skeleton state in a data table" | 2026-11-05 | yes, design only: the docs' own figure image: a table whose header holds short grey text bars of different widths (one long, the rest short) over eight plain pale rows divided by hairlines; no text, no shimmer drawn |

ref-01 drawn from the shot's own video in the browser (`qa/.frames.mjs`); ref-02 and ref-03 downloaded as the figure images.
Rejected after looking: Dribbble 14211125 (kinetic type, no skeleton).

## What the real app has

- The gated components already draw their own loading shapes: `ItemCardSkeleton` (tile and row), `OrderTimelineSkeleton`,
  `NotificationListSkeleton`, review and receipt skeletons, each with its own bone class. This item adds the shared pieces
  every page will use for the rest: `Bone`, `SkeletonGroup` (one shimmer for a whole group, the status and its label),
  `ListSkeleton` (orders, history, wallet activity, listings), `DetailSkeleton` (an item page), `TextSkeleton`, and
  `GridSkeleton` (the browse grid, built from the gated `ItemCardSkeleton`, so the skeleton is the card's own box).
- The data the pages wait for: `GET /api/items` (browse; `{ items, total }`), `/api/orders/my/purchases`,
  `/api/wallet` activity, `/api/items/my/listings`, `/api/items/:id`.

## What we take

- ref-01: **the skeleton is the layout the content will have**: the same rows, tiles and circles in the same places, so the
  content lands where the eye already is; and **on a later change only the part that changes is skeletoned** (the header
  and balance stay real). Ours: each composition is drawn from the real component's own box (the grid from
  `ItemCardSkeleton`, rows at the row's own height), and the works check measures that the content lands in the same box.
- ref-02: **progressive loading: the page's real structure draws first** (title, actions, column heads, filters) and only
  the data is a skeleton. Ours: page headings, filters and actions are never skeletoned; `SkeletonGroup` wraps only the
  data region.
- ref-03: **text bars of varied widths on plain rows, quiet, low contrast**. Ours: bones in paper-4 on paper (paper-5 on a
  raised surface), widths varied per line (92 %, 60 %, 36 %), radius tight, no text.

## What we deliberately do not take

- ref-01: the full-screen skeleton on a period change (ours keeps the page's frame real, per ref-02), the blue picker, the
  device-in-hand framing.
- ref-02 / ref-03: Carbon's grey and its table-only scope; the empty white rows without bars (ours always shows the row's
  shape, so the count of rows is visible).
- Never: a skeleton that stays when the request failed (an error is the state block's), a skeleton with a different
  number of items than the request asked for, a shimmer that runs under reduced motion.

## Our states to design

- **Bone** shapes: line (text), block, circle (avatar), photo (3:4 / 1:1 frames from `theming/imagery`).
- **Compositions**: grid (8 tiles; 2 / 3 / 4 columns at 390 / 768 / 1440), list (rows of thumb + two lines + amount),
  detail (photo + title + price + actions), text (paragraph lines).
- **Group**: `role="status"`, `aria-busy="true"`, a visible-to-screen-readers label ("Loading items"); one shimmer sweep for
  the whole group (1.6 s, in sync across bones); reduced motion and QA mode: still bones.
- **Progressive** frame: a page with its real heading and filter chips over a skeleton grid.
- On a raised card: bones one step darker.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On `/harness/loading/skeletons?live=grid` (the real browse list from the real API, shown through the skeleton):
1. **While the API is held**: exactly as many skeleton cards as the request asks for (8), inside a group with
   `role="status"`, `aria-busy="true"` and the label; the heading and filters are already real.
2. **When it answers**: the skeleton is gone and the grid shows exactly the items the API returned (count equal to
   `items.length` from the same request), each in the box its skeleton held (first card's width and photo height equal
   within 1 px: no layout shift).
3. **Empty answer** (a search with no match): no skeleton left, the filtered empty state shows. **Error** (500): no
   skeleton left, the error state shows.
4. **Shimmer**: with QA mode off the group's shimmer runs (one animation for the group); under reduced motion none.

## Reference comparison

Side-by-sides: `review/side-by-side-ref-01-dribbble-finance-skeleton-frames.png` (390),
`review/side-by-side-ref-02-carbon-progressive-loading.png` and `review/side-by-side-ref-03-carbon-text-skeleton.png`
(1440); current captures at 390, 768, 1440 in `review/`. Read 2026-11-05.

- **ref-01 matches in intent:** each skeleton is the layout the content will have (the grid is the gated card's own
  skeleton; rows have the row's height, thumb, two lines and the amount at the right), and the works check proves the
  first real card lands in its skeleton's box.
- **ref-01 deliberately differs:** never a whole-screen skeleton; no device framing; quieter bones (paper-4 on paper).
- **ref-02 matches in intent:** progressive loading: the heading and the page's sentence are real, only the data region
  is a skeleton group (`role="status"`, busy, labelled).
- **ref-02 deliberately differs:** no blue action or dark shell; empty rows are never blank, they show the row's shape.
- **ref-03 matches in intent:** quiet text bars of varied widths (92 / 60 / 36 / 78 / 48 %) on plain rows with hairlines.
- **ref-03 deliberately differs:** paper instead of grey; a single slow shimmer instead of none (still under reduced
  motion and in QA mode).
- Honest weak spot: at 1440 the item-page photo bone is tall (3:4 at 26 rem wide); it is the real photo's frame, so the
  content lands there, but the text column ends well above it.

Motion: one animation (`skeleton-sweep`, 1.6 s) on the group drives a registered `--skeleton-x`; every bone (the new
`.bone` and, inside a group only, the gated card's `.item-card-bone`) paints the same fixed-attachment band at that
position, so all bones read the same position at the same moment (checked: one distinct `background-position-x` across
all 32+ bones, and a different one 300 ms later). At rest the band is off screen, so a still bone is plain paper-4 and the
gated item-card harness (no group) is unchanged.

Works (`qa/tests/works/shop/loading-skeletons.works.spec.ts`, 3/3 against the real local API): with `GET /api/items?limit=8`
held there are 8 skeleton cards in a `role="status"` `aria-busy="true"` group labelled "Loading items" under the real
"Browse" heading; once answered no skeleton is left and the grid holds exactly the API's items, the first card at the same
x / y / width and photo height as its skeleton within 1 px; a search with no match shows the filtered state with count 0,
a 500 shows the error state, neither leaves a skeleton; with QA mode off the group's one sweep runs and moves all bones in
step, under reduced motion there is no animation.
