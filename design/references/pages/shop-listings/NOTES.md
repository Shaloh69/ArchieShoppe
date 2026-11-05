# pages/shop-listings

/listings

Status: built from references already on disk (owner, 2026-11-05: "use whatever Reference we already have"): `pages/shop-home/`
(ref-01 Carousell, ref-02 Depop) plus the gated template items in gate.json `reuses`. No separate references.

## What the real app has

- Today (`review/before-*.png`): a title, a search box and a Status select side by side, then a wide table (min 860 px, so a phone
  scrolls sideways) with Title / Status / Price / Slot / actions, and a details panel for the selected row showing the seller code,
  plan name, plan end date and slot status.
- API: `GET /api/items/my/listings` (the seller's items with `status`, `price`, `slotId`, `sellerCode` on own drafts,
  `subscriptionEndsAt`), `POST /api/items/:id/activate` (DRAFT to ACTIVE), `DELETE /api/items/:id` (REMOVED, slot released).

## What we take

- Carousell: "Manage listings" as a list of item rows, each with its photo, price and status and the actions on the row itself.
  Depop: the seller's numbers above the list.
- `pages/shop-home`: the page frame (the new shop nav, the paper background, the section rhythm).
- `components/tabs-segmented`: the status tabs with their counts, kept in the URL (`?status=`).
- `elements/status-pill`: each listing's status, in the seller's words.
- `elements/code-display`: the drop-off code ticket inside each row.
- `components/modal`: the Unlist confirm dialog.
- `components/state-block`: signed out, nothing listed, no match, and failed to load.
- `loading/skeletons`: the list skeleton while the listings load.
- `elements/price`: every amount (`formatPeso`).

## What we deliberately do not take

- Boost / promote buttons, views and likes analytics, bulk edit (nothing in the data or the product).

## Our states to design
Signed out (log-in gate); loading (list skeleton); failed (offline / error variant, Try again); nothing listed (Sell an item);
populated (stats + tabs + rows); a tab or search with no match (filtered, Clear filters); Unlist confirm dialog; toasts after
Make live and Unlist.

## Works check (CLAUDE.md §1.2)

`qa/tests/works/shop/pages-listings.works.spec.ts` against the real API and DB: signed out is the log-in gate; a seller with nothing
listed sees the empty state; the rows, the tab counts and a draft's drop-off code are the API's; Make live turns the DRAFT row
ACTIVE in the DB; Unlist asks first, then the item is REMOVED and its locker slot released; a status tab filters through the URL.

## Rebuilt, not restyled (CLAUDE.md §1.2)

- Before: `review/before-390x844.png`, `before-768x1024.png`, `before-1440x900.png`.
- Layout change: from a search + select bar over a sideways-scrolling table with a separate details panel, to three stat tiles,
  status tabs with counts, and one card per listing that carries its own photo, facts, plan line, drop-off code and actions.
- New content: the numbers (how many are for sale and what they are worth, drafts waiting for a drop-off, sold or awaiting
  pickup); the locker time left on each plan in days ("3 days of locker time left", "Locker plan ends today"); "is what you
  receive" beside each price; the drop-off code on the row itself; Make live for a draft.
- Evidence: `review/before-after-<viewport>.png` side by side, read, verdict below.

## Reference comparison
