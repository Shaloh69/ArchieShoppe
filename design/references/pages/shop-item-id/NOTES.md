# pages/shop-item-id

/item/[id]

Status: built from references already on disk (owner, 2026-11-05: "use whatever Reference we already have"): `pages/shop-home/`
(ref-01 Carousell: one listing with its price, condition, seller and a clear primary action; ref-02 Depop: the seller line and
"more from" strip) plus the gated template items in gate.json `reuses` (item-card, price, modal, review-card, rating-stars, avatar,
state-block, skeletons, wishlist-toggle). No separate references.

## What the real app has

- Today (`review/before-*.png`): a photo and a sticky buy-box in two columns, a details card with a balance box, a seller card, a
  fixed "Buy now" bar above the phone tab bar, a bare confirm modal, reviews at the bottom.
- API: `GET /api/items/:id` (item, seller, `isSaved`, `savedCount`, `verifiedOnPlacement`), `GET /api/reviews?sellerId=`,
  `GET /api/config/platform-fee`, `GET /api/items?category=` (more like this), `POST /api/orders { itemId }` (409/400 refusals),
  `POST /api/wishlist/:id`, `GET /api/orders/my-purchases` (to know if a review is owed).

## What we take

- Carousell: price and condition first, the seller with a rating, one primary action. Depop: "more in" strip under the item.
- `pages/shop-home`: the page frame (the new shop nav, the paper background, section rhythm, the live locker line).
- `components/item-card`: the "More in <category>" tiles.
- `elements/price`: the price with its fee toggletip (item price, service fee, total).
- `components/modal`: the confirm-purchase dialog.
- `components/review-card`: the seller's reviews.
- `elements/rating-stars`: the seller's average and count.
- `elements/avatar`: the seller.
- `components/state-block`: not found and error.
- `loading/skeletons`: the detail skeleton.
- `motion/wishlist-toggle`: the save heart.

## What we deliberately do not take

- Chat / make-an-offer buttons, location chips, share sheets (nothing in the data or the product).

## Our states to design
Loading (detail skeleton); populated signed out ("Log in to buy", the heart goes to log in); signed in with enough balance ("Buy now");
signed in without enough balance ("Top up your wallet", the plan says how much is missing); own listing (disabled, says why);
not found (also an item that is no longer ACTIVE); error (offline / error variant, Try again); no reviews yet; more in category
(hidden when there is nothing else); confirm dialog (breakdown, busy, the API's refusal shown inside).

## Works check (CLAUDE.md §1.2)

`qa/tests/works/shop/pages-item-id.works.spec.ts` 7/7 against the real API and DB: the page shows the API's item and a signed-out
visitor is sent to log in with `?next=`; an unknown id is the not-found state; a buyer without balance gets Top up and "you need";
the seller sees "This is your listing"; buying creates the order row (6-character code, amount equal to the displayed total) and
reduces the wallet by exactly that total, then lands on `/history`; a purchase refused by the API (bought by someone else while the
dialog was open) is said inside the dialog, nothing is charged and no order exists; saving writes the wishlist row.
Not driven here: writing a review (the order must be COMPLETED, which needs the kiosk); that form is gated in
`components/review-card` against the real API.

## Rebuilt, not restyled (CLAUDE.md §1.2)

- Before: `review/before-390x844.png`, `before-768x1024.png`, `before-1440x900.png`.
- Layout change: from a photo + sticky buy-box split (details, seller and buy action stacked in a right column) to one story
  column: photo and title/price header, then "How you get it" (three steps), About this item with a facts grid, The seller with
  their reviews, More in the category, and a buy bar that is the same on every viewport.
- New content: "How you get it" with the buyer's real balance and what is left after paying (or what is missing); the price's
  breakdown (item price, service fee at the platform's rate, total) in the toggletip and in the confirm dialog; Listed date and
  Saved-by count; "Photographed on drop-off" in precise words; a "More in <category>" strip of real listings; the own-listing
  and top-up states, which the old page did not distinguish.
- Evidence: `review/before-after-<viewport>.png` side by side, read, verdict below.

## Reference comparison

Verdict (2026-11-06, `review/before-after-*.png` and `current-*.png` read at 390 / 768 / 1440): follows the shop-home refs'
intent (Carousell: price and condition first, the seller with a rating, one primary action; Depop: the seller line). The old
photo + buy-box card stack is gone: one story column with How you get it (three numbered steps naming the real locker), About
this item with a facts grid (condition, category, locker, listed, saved by), The seller with the rating breakdown and every
review card, and one buy bar on every viewport ("Log in to buy" signed out, "Buy now" signed in). Differs on purpose: no
chat / offer / share. In full-page captures the fixed buy bar sits at the viewport's bottom edge, over the middle of the
page; that is how a full-page screenshot draws a fixed bar, not a layout overlap (the live page scrolls under it).
Route switched 2026-11-06: `app/(rebuilt)/item/[id]/page.tsx`; old `shop-visual` "item detail" entry re-baselined on frozen
fixtures (read, passed twice without an update).

## Phase 5E E5.3 (2026-11-08): stock (several identical units in one locker)

Built from this page's own pieces and the template (CLAUDE.md §1 rule 2a); docs/decisions/locker-stock.md. Item page: "N in stock"
under the price (the palette's positive step 11), and in the buy dialog a quantity stepper (elements/button outline "−"/"+",
the count between, "N in stock · ₱X each") with "2 × ₱X = ₱Y" under the breakdown; single-unit listings unchanged. Sell form: a
"How many" short field after Price (1..999, its error like the others) and "Units" on the review. My listings: a stocked row shows
"N in stock", Restock and "Count what is there" (template FormDialogs with their errors) and "At the locker since the last count"
(the openings, an open shortfall report in the caution tone). Works: buying a quantity from the picker (the DB order has it, the
stock went down), listing 6 units, restock / a short count (a report) / the openings. Visual: new stocked states; the sell details
step's three states re-taken and read (only the new field moved); every other baseline unchanged.

## Phase 5E E11.3 (2026-11-10): the photo is now the listing's gallery

The single photo became components/media-gallery: every photo the seller added (at least 3 since E11.3) and the optional video,
one slide at a time, counter and arrows, a thumbnail rail, moving on its own until the buyer takes over. Listings from before keep
their one photo (no controls) or the "No photo yet" plate: every existing baseline is pixel-identical. New state captured: gallery
with three photos and a video, on the second photo. Works: `pages-item-id.works.spec.ts` (a real listing's three photos are the
slides, in order; next and a thumbnail move it).
