# pages/shop-item-id

/item/[id]

Status: built from references already on disk (owner, 2026-11-05: "use whatever Reference we already have"): `pages/shop-home/`
(ref-01 Carousell: one listing with its price, condition, seller and a clear primary action; ref-02 Depop: the seller line and
"more from" strip) plus the gated template items in gate.json `reuses` (item-card, price, modal, review-card, rating, avatar,
state-block, skeletons, wishlist-toggle). No separate references.

## What the real app has

- Today (`review/before-*.png`): a photo and a sticky buy-box in two columns, a details card with a balance box, a seller card, a
  fixed "Buy now" bar above the phone tab bar, a bare confirm modal, reviews at the bottom.
- API: `GET /api/items/:id` (item, seller, `isSaved`, `savedCount`, `verifiedOnPlacement`), `GET /api/reviews?sellerId=`,
  `GET /api/config/platform-fee`, `GET /api/items?category=` (more like this), `POST /api/orders { itemId }` (409/400 refusals),
  `POST /api/wishlist/:id`, `GET /api/orders/my-purchases` (to know if a review is owed).

## What we take / do not take

- Carousell: price and condition first, the seller with a rating, one primary action. Depop: "more in" strip under the item.
- Not taken: chat / make-an-offer buttons, location chips, share sheets (nothing in the data or the product).

## Our states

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
