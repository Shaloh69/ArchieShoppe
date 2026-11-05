# motion/list-entrance

Grid / list entrance

Status: 2 references saved and checked.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-dribbble-stagger-profile-frames.png (1600x988) | https://dribbble.com/shots/24893995-My-hand-crafted-stagger-animation | Dribbble shot 24893995, My hand crafted stagger animation (Mr Bird); 16 frames of its own 3.9 s video at 0.25 s steps | 2026-11-05 | yes, design only: the shot's video frames only (letterboxed in its own black bars); a link-in-bio page: everything fades out (1.23 s), then the parts come back one after another in reading order, the avatar, the name (1.47 s), the bio line (1.72 s), the "Featured article" card (1.96 s), the "Featured video" card (2.21 s), each a short fade with a small rise; the icon grid at the right stays |
| ref-02-dribbble-card-list-toggle-frames.png (1600x1288) | https://dribbble.com/shots/6125651-Card-to-List-View-Toggle-Animation | Dribbble shot 6125651, Card to List View Toggle Animation (Amy Chang, pixelgami); 16 of its GIF's 269 frames (5.4 s), times from the GIF's delays | 2026-11-05 | yes, design only: the GIF frames only; a coral recipe page with a grid/list switch: the card collapses into a table row (1.8 s) as the other rows appear around it, and toggling back grows the row into the card (4.3-4.6 s); the switch's pressed state moves with it |

ref-01 drawn from the shot's own video (`qa/.frames.mjs`), ref-02 from the shot's own GIF (System.Drawing, GIF delays).
Rejected after looking: Dribbble 12244794 (layout boxes rearranging, no list), 20284717 (Asana's loading illustration, not a
list), 9809369 (a device-pairing flow; only its last frames show cards arriving), and M2's speed and choreography pages
(no stagger figure).

## What the real app has

- Lists that arrive from the API: the browse grid (`ItemCard` tiles, `GET /api/items`), order / history rows, notifications,
  reviews, listings. Each is drawn after its skeleton (`loading/skeletons`) is replaced.
- The browse page will offer tile and row layouts (`ItemCard layout="tile" | "row"`, gated): switching is the layout
  change ref-02 shows.
- Filters and "load more" change a list that is already on screen: items already shown must not animate again.

## What we take

- ref-01: **items come in one after another in reading order, each a short fade with a small rise**, about a quarter second
  apart in ref-01 (a showcase); ours is quicker for a working list: 220 ms per item, 45 ms apart, rising 8 px, and only the
  first 8 are staggered (the rest arrive with the 8th), so a long list never waits.
- ref-02: **switching grid ↔ list re-enters the items in the new layout** (the card becomes the row and the others follow)
  and the switch is the only control that moves. Ours: a layout change re-runs the stagger from the first item; a filter
  or load more animates only the items that are new.

## What we deliberately do not take

- ref-01: fading everything out first (the skeleton already holds the place), the 250 ms gaps, the letterbox.
- ref-02: the morph of one card into a row (measuring and tweening boxes across layouts is heavy for little); coral.
- Never: animating items already on screen when a filter changes, a stagger longer than 400 ms in total, motion under
  reduced motion.

## Our states to design

- **enter**: first draw of a list: items 1-8 at 0, 45, 90 … 315 ms; 9 onward with item 8.
- **append**: new items after a filter or "load more": only the new ones enter, starting at 0.
- **relayout**: tile ↔ row: all re-enter from the first.
- **still**: reduced motion / QA mode: everything drawn at once.
- Works with both the grid (`ItemCard` tiles) and rows.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On `/harness/motion/list-entrance?live=browse&search=<unique>&limit=1` (the real browse list from the real API through
`Stagger`, with a tile/row switch and the real "Show more" of the API's paging; two real listed items, because the local
DB has two free locker slots):
1. **Enter**: the first page's card enters at 0 ms, a 220 ms `le-enter` animation.
2. **Append**: "Show more" (page 2 of the API) adds the second item: only it animates, starting at 0; the first keeps its
   finished state (no new animation).
3. **Relayout**: switching to rows re-enters both items at 0 and 45 ms in order.
4. **Order and cap**: in the harness's list of 12, the delays run 0, 45, 90 … 315 ms in DOM order and items 9-12 share
   item 8's delay.
5. Reduced motion: no animation on any item; the list is complete at once.

## Reference comparison

Side-by-sides (1440): `review/side-by-side-ref-01-dribbble-stagger-profile-frames.png`,
`review/side-by-side-ref-02-dribbble-card-list-toggle-frames.png`; current captures at 390, 768, 1440 in `review/`. Read
2026-11-05.

Motion checked frame by frame (the harness's first three items, their real animations paused, QA mode off): 0 ms all at
opacity 0, 8 px low; 45 ms item 1 at 0.51 / 3.9 px, items 2-3 not started; 110 ms 0.84 / 0.64 / 0.28; 200 ms item 1 at rest,
2 at 0.95, 3 at 0.84; 265 ms all but item 3 at rest; 360 ms all at rest. As in ref-01 each part fades up a little after the
one before it, in reading order; the whole first screen is in place by 535 ms (8th item's 315 ms + 220 ms).

- **ref-01 matches in intent:** reading-order entrance, each item a short fade with a small rise, one after another.
- **ref-01 deliberately differs:** 45 ms apart instead of about 250 ms (a working list, not a showcase), no fade-out
  first, a cap at 8 so long lists never wait.
- **ref-02 matches in intent:** a tile ↔ row switch re-enters the items in the new layout, the switch being the only
  thing pressed.
- **ref-02 deliberately differs:** no card-to-row morph; items already on screen never animate again on a filter or
  "show more".

Works (`qa/tests/works/shop/motion-list-entrance.works.spec.ts`, 3/3 against the real local API, two throwaway listed
items, `limit=1` paging): the first page's card enters at 0 ms with a 220 ms `le-enter` and finishes; "Show more" fetches
the API's page 2 and only the new card animates (from 0 ms) while the first does not run again, and no page 3 is offered;
switching to rows re-mounts both as row cards entering at 0 and 45 ms; the fixed list of 12 runs 0 … 315 ms in DOM order
and caps from the 8th; under reduced motion no item has an animation.
