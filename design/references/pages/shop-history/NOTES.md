# pages/shop-history

/history

Status: built from references already on disk (owner, 2026-11-05: "use whatever Reference we already have"): `pages/shop-home/`
(ref-01 Carousell: an account list of items with a status and one action; ref-02 Depop: purchases and sales as two lists) plus the
gated template items in gate.json `reuses` (tabs-segmented, status-pill, code-display, review-card, state-block, skeletons).
No separate references.

## What the real app has

- Today (`review/before-*.png`): two tabs of expandable cards with a star-rating modal and a plain refund link.
- API: `GET /api/orders/my/purchases`, `GET /api/orders/my/sales` (the buyer's `personalCode` only in the buyer's responses),
  `POST /api/reviews`, refunds are requested on `/refunds/new?orderId=`.

## What we take

- Carousell: status first, the next action under it. Depop: separate Purchases and Sales.
- `pages/shop-home`: the page frame (the new shop nav, the paper background, the section rhythm).
- `components/tabs-segmented`: the tabs with their counts.
- `elements/status-pill`: the status of each row.
- `elements/code-display`: the six-character codes in their boxes.
- `components/review-card`: the review form / review shown on a finished order.
- `components/state-block`: the empty, error and not-found states.
- `loading/skeletons`: the skeleton while the first data loads.

## What we deliberately do not take

- tracking maps, courier steps, chat (pickup is a locker).

## Our states to design
Loading (list skeleton); signed out (log-in gate); empty purchases / empty sales (with the next step); populated; failed (Try again);
held orders strip; a held order with its pickup ticket open; completed without a review (rate in place); refund requested (return code).

## Works check (CLAUDE.md §1.2)

`qa/tests/works/shop/pages-history.works.spec.ts` 5/5 against the real API and DB: the log-in gate; the empty state; a purchase's
status and pickup code are the API's and Request a refund goes to the form for that order; the seller sees the same order under
Sales and the buyer's code is nowhere on the page; the tab is the URL. Rating a seller needs a COMPLETED order (the kiosk); that
form is gated in `components/review-card`.

## Rebuilt, not restyled (CLAUDE.md §1.2)

- Before: `review/before-390x844.png`, `before-768x1024.png`, `before-1440x900.png`.
- Layout change: from expandable accordion cards and a rating modal to a tabbed list of order cards with the pickup ticket open on
  held orders, the next action on the card, and the review form in place.
- New content: a "ready at a locker" strip with the count; the pickup code as a ticket with its deadline; who it was bought from or
  sold to; the sale's real item price ("is yours when the buyer collects it"); the buyer's code is never shown to the seller.
- Evidence: `review/before-after-<viewport>.png` side by side, read, verdict below.

## Reference comparison
