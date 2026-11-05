# sprites/empty-state-art

Empty-state illustrations

Status: 2 references saved and checked.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-dribbble-blu-empty-states.png (1600x1200) | https://dribbble.com/shots/20278049-blu-Empty-State-Illustrations-in-Light | Dribbble shot 20278049, blu Empty State Illustrations in Light (Dariush for blubank) | 2026-11-05 | yes, design only: the shot's own image, six square tiles tilted on a dotted grid, each one soft object in pale blue on white over a low mound (a phone with a paper plane, a cloud with crossed-out eyes, a receipt with a plus, a planet with a plus, a propeller, a page with crossed-out eyes under a magnifier); small corner labels "Illustrations in blu", "Empty state illustrations"; no Dribbble chrome |
| ref-02-dribbble-merixstudio-empty-illustrations.png (1600x1200) | https://dribbble.com/shots/9535057-Empty-States-Illustrations-freebie | Dribbble shot 9535057, Empty States Illustrations freebie (Ania Cywińska for Merixstudio) | 2026-11-05 | yes, design only: the shot's own image, a mobile UI kit sheet of seven empty screens in lavender (an open empty fridge "Nothing was found / Search", an open birdcage "No new messages", a sad paper bag "The cart is empty / Back to shopping", a cat by a bell "No notifications yet", a torn calendar "Whoops!", an astronaut, a thief), each picture above a heading, two lines and one button |

Both downloaded from the shot's own CDN file. Rejected after looking: Dribbble 3512195 (Time Doctor empty states) and
2991897 (Box empty states), both 800x600, under the 1000 px rule.

## What the real app has

- The style is fixed by `theming/imagery` (gated): spot illustrations on a 160 canvas, a 3-unit paper-12 round-cap line,
  paper fills offset (+4, +3) out of register, registers clarify (paper only), encourage (marigold on the thing to act on),
  celebrate (green). `LockerSpot` is the one specimen drawn so far; this item draws the rest of the empty-state set in it.
- `components/state-block` (gated) draws empty / filtered / error / offline / not-found / runtime with an icon in a circle;
  this item adds an optional `art` slot so a page can put the illustration there instead (default unchanged).
- The empty lists the pages will show, from the API: saved (`GET /api/wishlist` → `items: []`), orders / history
  (`GET /api/orders/my/purchases` → `orders: []`), listings (`GET /api/items/my/listings`), notifications
  (`GET /api/notifications` → `notifications: []`), reviews (`GET /api/reviews?sellerId=` → `reviews: []`), wallet
  activity, a browse search with no match, plus offline, error and not found.

## What we take

- ref-01: **one object per empty state, alone, on a low ground, with a small "nothing here" sign on the object itself**
  (crossed-out eyes, a plus where something would go). Ours: one object per meaning on the spot ground line: a hanger with
  an empty heart tag (saved), a blank receipt with a dashed line where the items go (orders), an empty open locker (listings,
  the gated `LockerSpot` in encourage), a quiet bell (notifications), a magnifier over an empty shelf (search), an open
  wallet with a dashed coin (wallet), a speech card with empty stars (reviews).
- ref-02: **the object tells the story of the state** (an empty fridge for "nothing found", a sad paper bag for an empty
  cart, a torn calendar for an error) **and it sits above a heading, two lines and one action**. Ours: an unplugged plug
  (offline), a torn price tag (error), a signpost with a question mark (not found); composed through `StateBlock`'s `art`
  slot, so the heading, the sentence and the one action are the state block's.

## What we deliberately do not take

- ref-01: the pale blue, the soft blur glows, the dotted tilted grid, the planet and propeller (no meaning in our system).
- ref-02: the lavender gradient grounds, the grain, the characters (the mascot is its own item, `sprites/mascot`; the art
  stays objects), the thief and the bird (jokes about loss or theft next to people's money and items are not funny).
- Never: an illustration that says more than the words (no "verified" seal, no money pictured in an empty wallet), a
  photo, a gradient.

## Our states to design

- **Ten arts**: saved, orders, listings, notifications, search, wallet, reviews, offline, error, not-found; each with its
  register (clarify, or encourage where the state has an action on the object: search, listings) and its three sizes
  (sm 112, md 160, lg 224, the spot sizes).
- **Composed**: each art in `StateBlock` with the page's real copy (Saved "Nothing saved yet", History "No orders yet",
  ...), the default glyph StateBlock unchanged.
- **Placement**: on paper and on a raised card.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On `/harness/sprites/empty-state-art?live=empty` (signed in), each list is read from the real API and its art shows
exactly when the list is empty:
1. A fresh BUYER sees the saved, orders and notifications empty states, each with its own art, because the API returns
   `items: []`, `orders: []`, `notifications: []`.
2. After the buyer saves a real listed item (`POST /api/wishlist/:id`, the row in the DB), the saved empty state is gone
   and the count says 1; orders and notifications stay empty.
3. Offline (the requests fail): the offline art and state show, not three empty lists (an error is never drawn as empty).
4. Every art draws its own drawing (no two arts the same SVG), in its register's inks, at each size's box.
5. The gated StateBlock without `art` still draws its glyph circle.

## Reference comparison

Side-by-sides (1440): `review/side-by-side-ref-01-dribbble-blu-empty-states.png`,
`review/side-by-side-ref-02-dribbble-merixstudio-empty-illustrations.png`; current captures at 390, 768, 1440 in `review/`.
Read 2026-11-05.

- **ref-01 matches in intent:** one object per state, alone on a low ground, with the "nothing here" carried by the object
  itself: a dashed line where the items go on the receipt, a dashed coin in the open wallet, empty stars on the review card,
  an empty heart tag on the hanger; a set of ten reads as one family.
- **ref-01 deliberately differs:** paper inks and the spot line instead of pale blue fills with glows; a flat ground line
  instead of a mound; no tilted dotted grid; no crossed-out eyes (faces belong to the mascot).
- **ref-02 matches in intent:** the object tells the story (an unplugged plug for offline, a torn price tag for an error, a
  signpost with a question mark for not found, a quiet bell for all caught up) and sits above a heading, two lines and one
  action, here through StateBlock's `art` slot with the page's own copy.
- **ref-02 deliberately differs:** no gradient grounds, grain, characters, the thief or the bird; actions are the state
  block's buttons on paper, not a full-width colour bar.
- Honest weak spot: the error art (a torn tag) and offline art are the busiest drawings; at sm in a narrow state block they
  still read, but neither should be used below sm.

Works (`qa/tests/works/shop/sprites-empty-state-art.works.spec.ts`, 4/4 against the real local API and DB): a fresh BUYER's
`GET /api/wishlist`, `/api/orders/my/purchases`, `/api/notifications` are all `[]` and the live cell shows the three empty
states, each with its own art; after a real `POST /api/wishlist/:id` (one DB row) saved shows "1 in saved" and no art while
orders and notifications keep theirs; with those requests failing as a lost connection all three show the offline art and
state and none an empty state, and Try again after the network returns shows the real empty saved list; the ten arts are
ten different drawings at 160 px, only the encourage ones (listings, search) carry marigold, sizes 112/160/224; the gated
StateBlock harness has no art slot drawn and keeps its glyph circles.
