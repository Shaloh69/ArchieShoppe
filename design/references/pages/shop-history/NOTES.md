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
- `components/modal` (ConfirmDialog): Cancel order (E11.19) and All good (E11.15) ask first.
- `elements/button`: primary for All good, secondary Request a refund, ghost Cancel order.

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

Verdict (2026-11-06, `review/before-after-*.png`, `current-*.png` and the signed-in baselines in
`design/baselines/redesign/shop/pages-history.visual.spec.ts/` read at 390 / 768 / 1440, frozen from the seeded accounts with
real orders: student02's 6 purchases, student10's 14 sales): follows the shop-home refs' intent. compare runs signed out, so
its "after" is the log-in gate; the old page showed "No history yet" to anyone. Signed in: "Orders" with Purchases / Sales tabs
and counts, one card per order with the other student, the date, what was paid (buyer) or what the sale pays out (seller, by
`orderService.saleSplit`, worded by status), the pickup or return code as the kiosk ticket, Request a refund and Rate the
seller. Building it found and fixed a money-copy bug: sales showed the buyer's total, fee included, as "is yours"
(`docs/decisions/sales-item-price.md`). Route switched 2026-11-06 (`app/(rebuilt)/history`); old entry re-baselined.

## Phase 5E E1.4 (2026-11-08): where a return stands

A return line on the order card, for both sides, while a refund waits for the item ("Bring it back to locker S-05 by Sat 7 Nov,
10:00 AM …" / "The buyer has until …"), is back and being checked, or closed because it never came back. Built from the page's
own pieces and the template (CLAUDE.md §1 rule 2a): the palette's caution and notice steps 3/11 like the page's notices,
`theming/iconography` glyphs (hold, in-progress) so it is never colour alone, the card's type-body-sm. The deadline is the API's
(`refund.returnDeadline`, docs/decisions/return-deadline.md). Works: the real buyer → kiosk return → seller → decided sequence;
visual: purchases and sales "returning" at 390/768/1440; the earlier baselines unchanged.

## Phase 5E E11.1 / E11.2 (2026-11-10): why, and the decision

Each refunded order card carries the reason (and its kind) to the buyer who wrote it and the seller it is about, and the admin's
decision note once decided ("not returned in time" keeps its own return line). Quiet record text under the return line, a paper
rule at the left, no tone. Fixture refunds gained reasons (real refunds carry them since the backfill); baselines re-taken.

## Phase 5E E11.15 (2026-11-11, session 19): the order clock runs from the pickup

docs/decisions/pickup-clock-and-collection.md. A notice line on the order card says where the clock stands, for both sides, from
the API's `holdEndsAt` and `pickedUpAt`: waiting ("Pick up by Sat 7 Nov, 10:00 AM. If it is not collected by then, the order is
cancelled and ₱979.00 comes back to your wallet." / "The buyer has until … to pick it up"), picked up ("Picked up …. Report a
problem by …; after that the sale completes and the seller is paid." / "The buyer can report a problem until …"), and not collected
(the buyer reads the cancellation and the refund; the seller's money line reads "Not picked up in time … back on sale"). After the
pickup, Cancel order goes (the API refuses it then) and **All good** (POST /api/orders/:id/confirm) sits beside Request a refund,
behind the template's ConfirmDialog ("Is everything all right?", naming the seller who gets paid). The seller's money line names
the day the payout lands. The pill reads "Picked up" (status-pill's `statusMeta` case for the shop-only PICKED_UP word, outside
STATUS_MAP so the gated element harness is unchanged); the pickup code folds closed after the pickup; the "ready at a locker"
banner counts only orders not yet picked up. Built only from the template (CLAUDE.md §1 rule 2a): the page's own notice line
(palette notice 3/11, as the E1.4 return line), `theming/iconography` glyphs hold / success / cancelled so it is never colour alone,
`elements/button` primary + ghost, `components/modal` ConfirmDialog. Works: a real pickup through the kiosk code with a board on
/ws/esp, then All good (Not yet changes nothing; confirmed, COMPLETED, BUYER_CONFIRMED once, seller paid ₱100 once, a second
confirm 409), and a real hold-release pass for "not collected" (10/10). Visual: purchases picked-up, the All good dialog and sales
picked-up at 390/768/1440 + reduced motion (18 new); waiting and cancel-confirm re-taken with the "Pick up by" line (12), all read.
