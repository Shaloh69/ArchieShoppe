# A denied refund settles the sale; refund and completion decisions settle once

Date: 2026-10-31. Found while building `shop/elements/status-pill` (Phase 5D): mapping what each
order status means to its buyer and seller meant following every path an order takes.

## What was wrong

1. **A denied refund never paid the seller.** `refundService.processRefund` with
   `approved: false` set the order COMPLETED and did nothing else. The seller payout and the
   commission row are written only by `orderService.completeOrder` and by `releaseExpiredHolds`,
   and the hold release only scans HELD orders, so nothing ever paid that seller. The item stayed
   PENDING ("bought, awaiting pickup") for good. Proven through the API on the local DB: list,
   buy, request a refund, deny it: order COMPLETED, item PENDING, seller balance 0 before and
   after, no SELLER_PAYOUT or COMMISSION row for the order. The buyer's money sat with the
   platform.
2. **A refund asked for past the 24 h window** is created already DENIED (policy DENY), but the
   order was still moved to REFUND_REQUESTED: the same unsettled sale, and the order looked like
   it was waiting on an admin who had nothing to decide.
3. **Three read-then-write races**, the class already fixed for cashouts
   (`docs/decisions/manual-payments.md`): `processRefund` read the refund's status, then updated it
   unconditionally (two approvals at once both credited the buyer); `completeOrder` read HELD, then
   updated (a double click paid the seller twice); `requestRefund` read HELD, then moved the order
   to REFUND_REQUESTED (an admin completing it at the same moment paid the seller, and the refund
   could then also be approved: both sides paid).

## What changed (behaviour only; no route, response field or table changed)

- `completeOrder(orderId, actorId, from = ['HELD'])` claims the order with a conditional update
  from `from`, inside the transaction that marks the item SOLD; a lost claim is the same 400
  ("Order cannot be completed") the route always gave for a non-HELD order.
- `processRefund` claims the refund with a conditional update from REQUESTED/PROCESSING (a lost
  claim is the existing 400 "Refund already processed"). Approved: as before (REFUNDED or
  PARTIAL_REFUND, item back to ACTIVE, buyer credited). **Denied: `completeOrder(orderId, admin,
  ['REFUND_REQUESTED'])`**: the sale stands and settles exactly as a completed order does.
- `requestRefund` moves the order HELD → REFUND_REQUESTED with a conditional update in the same
  transaction as the refund row (lost claim: the existing 400 "Only HELD orders can be refunded").
  Past the window it creates the DENIED refund as before (still 201) and settles the sale at once
  with `completeOrder(orderId, 'SYSTEM', ['HELD'])`.

Rows already in the local DB from before the fix are not rewritten (the six DENIED refunds there
are seed fixtures with REFUNDED orders, not real flows). Before this reaches the live DB, check it
for orders COMPLETED through a denial with no SELLER_PAYOUT row (Phase 6 rules: backup first, a
person decides any correction of real balances).

## Tests

`qa/tests/api-audit/refund-settlement.spec.ts` (works fixtures, everything purged): a denial
settles (item SOLD, one payout and one commission summing to the order amount, buyer not
refunded, a second decision refused), auth (a buyer cannot decide, 403) and validation
(`approved` required, 400); four concurrent approvals give one 200 and the buyer is credited once;
three concurrent completes give one 200 and one payout; a refund request against a complete at the
same moment has exactly one winner and never both; a late refund is DENIED and the sale settles.
5/5, three runs in a row. The existing refunds, orders, wallet and purchase-race audits pass.
