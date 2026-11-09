# pages/shop-refunds-new

/refunds/new?orderId=

Status: built from references already on disk (owner, 2026-11-05: "use whatever Reference we already have"): `pages/shop-home/`
(ref-01 Carousell: a short request form under the thing it is about; ref-02 Depop: the item as a small receipt) plus the gated
template items in gate.json `reuses` (receipt-summary, form-layout, text-input, state-block, price, loading/skeletons).
No separate references.

## What the real app has

- Today (`review/before-*.png`): an order card, a policy sentence, a reason box and a three-step explainer.
- API: `GET /api/orders/:id`, `POST /api/refunds { orderId, reason }` (policy FULL under 12 h, PARTIAL 75% under 24 h, DENY after;
  the server recomputes the amount), refunds are processed by an admin.

## What we take

- Carousell: the request under the thing it is about. Depop: the item as a compact receipt.
- `pages/shop-home`: the page frame (the new shop nav, the paper background, the section rhythm).
- `components/receipt-summary`: the order being refunded, as a receipt.
- `components/form-layout`: the form column, labels, hints and the error summary.
- `elements/text-input`: every text field, with its inline error.
- `components/state-block`: the empty, error and not-found states.
- `elements/price`: every amount, with the fee toggletip where a fee applies.
- `loading/skeletons`: the skeleton while the first data loads.

## What we deliberately do not take

- photo evidence upload (the kiosk photographs the return), reason presets (nothing in the API).

## Our states to design
Loading; signed out; no order chosen; order not found or not yours; not eligible (already requested, or not waiting at a locker);
populated with the live policy band; field error; API refusal inside the form; sent (with the amount the API computed).

## Works check (CLAUDE.md §1.2)

`qa/tests/works/shop/pages-refunds-new.works.spec.ts` 5/5 against the real API and DB: the log-in gate; no order chosen;
another buyer's order is "not found"; a short reason sends nothing; a valid request creates the refund row (REQUESTED, FULL,
the reason), moves the order to REFUND_REQUESTED and the page shows the amount the API computed, and asking again is not offered.

## Rebuilt, not restyled (CLAUDE.md §1.2)

- Before: `review/before-390x844.png`, `before-768x1024.png`, `before-1440x900.png`.
- Layout change: from a two-column order card beside a form to one column: receipt, the policy now, the form, what happens next.
- New content: the refund amount if you ask right now and how long until the band changes ("In 3 h 20 min it becomes 75%"); the
  receipt with the exact time paid; every non-happy state (no order, not yours, already requested) in its own words.
- Evidence: `review/before-after-<viewport>.png` side by side, read, verdict below.

## Reference comparison

Verdict (2026-11-06, `review/before-after-*.png`, `current-*.png` and the baselines read): follows the shop-home refs' intent.
The order as a receipt card, the refund the policy gives right now and when it drops ("in 10 h it becomes 75%: the server works
out the final amount"), the reason field, and "What happens next" in three steps (send, return it at the kiosk, an admin
decides); ineligible orders say why and link to the orders. Route switched 2026-11-06 (`app/(rebuilt)/refunds/new`, Suspense
around the orderId param); old entry re-baselined on the history account's real settled order (the ineligible state).

## Phase 5E E11.1 (2026-11-10): the kind and the evidence

The form gains "What kind of problem" (elements/select, optional) and "Photos or videos (optional, up to 3)" in the GCash proof
form's dashed file field (components/top-up-form); a wrong type or size is refused in the form; the files go up right after the
request, and a failed upload is said plainly without undoing the request. The hint now says the seller reads the reason too.
