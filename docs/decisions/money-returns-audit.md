# Money going back to people: audit, fixes, and the buyer's free cancel

**Date:** 2026-11-11 (session 18). **Owner:** "buyer cancel should be free and return money also (Analyze the return money etc
process if they are returned properly and logged properly)"; "the rest is for your recommendation".

## Every path that returns money, as found in the code

| Path | Before 2026-11-11 | Verdict |
|---|---|---|
| Cashout denied (`cashoutService.denyCashout`) | balance back + `CASHOUT_RETURN` row, one transaction | correct |
| Top-up approved / rejected | credit + `TOP_UP` row in one transaction / nothing moves | correct |
| Penalty paid from the wallet | debit + `PENALTY` row in one transaction; /money counts it earned | correct |
| Sale settled (`completeOrder`: admin "complete", hold release, denied refund) | order claimed COMPLETED in a transaction, THEN the seller credited, THEN the COMMISSION row, THEN the order event, each a separate write | **not atomic**: a failure in between left a COMPLETED order with the seller unpaid, and nothing retries a COMPLETED order |
| Refund approved (`processRefund`) | refund claimed, THEN buyer credited, THEN seller's share, THEN order status, THEN item; no order event; only the buyer notified | **not atomic**; **not on the order's timeline**; **seller never told** |
| Refund approved before the item came back (REQUESTED) | the listing went back ACTIVE (on sale) and a stocked one got its units back | **wrong**: the item is still with the buyer; the next buyer would pay for an empty locker |
| Partial refund (75 / 25) | each share computed and stored separately, unrounded | could differ from what was paid by a centavo |
| Buyer cancels before pickup | no way to do it | missing (owner: free, money back) |

The /money books check (cash on hand = wallets + cashouts to send + held + earned) is sound; every path above keeps it balanced
once it is atomic. Full refunds return exactly what the buyer paid (`orders.amount`, which includes the platform fee).

## Decisions

1. **One transaction per money decision.** `walletService.creditWalletInTx`; `orderService.settleSaleInTx` (claim, item SOLD when
   nothing is left, seller payout, COMMISSION row, order event) is run by `completeOrder` alone and by `processRefund`'s denial
   inside the refund's own transaction; `processRefund` claims, credits, updates the order and the item and writes the event in
   one transaction.
2. **Every refund decision is on the order's timeline** (`REFUND_APPROVED` / `REFUND_PARTIAL_APPROVED` / `REFUND_DENIED`, with the
   amounts and whether the item was back) and **the seller is notified** as well as the buyer.
3. **Back on sale only when it is back in the locker**: approved while PROCESSING (returned at the kiosk) the listing goes ACTIVE
   and a stocked one gets the units back; approved while REQUESTED (not returned) a single item is REMOVED with the reason
   "Refunded without being returned" and a stocked listing keeps its count.
4. **Partial split**: the buyer's share is rounded to the centavo and the seller's share is what is left, so they always add up.
5. **Buyer cancel before pickup (E11.19)**: `POST /api/orders/:id/cancel`, the buyer only, while HELD and no BUYER opening that
   unlocked: FREE, everything paid back as one `REFUND` ledger row (referenceId = the order), the unit back on sale, order
   CANCELLED with an `ORDER_CANCELLED` event and audit row, the seller notified (`ORDER_CANCELLED` notification kind), the pickup
   code stops working. Once the locker was opened for the buyer it is a refund, not a cancel.
6. **Notification kinds added** (additive migration `20261111020000_notification_kinds_cancel_penalty`): `ORDER_CANCELLED`,
   `PENALTY_ISSUED`, `PENALTY_DECIDED`, `STOCK_REPORT_DECIDED` (the last three for E11.14).

## Still open (phase file Batch D)

The refund window is clocked from the PURCHASE (100 % within 12 h, 75 % within 24 h, then denied) and the seller is paid 24 h after
purchase whether or not the buyer came: E11.15 moves both to the pickup. A denied refund whose item was already returned settles
the sale while the item sits back in the locker (the buyer's code no longer opens it): to resolve with E11.15's "not collected".

Proof: `qa/tests/api-audit/money-returns.spec.ts` (exact pesos, ledger rows, audit rows, order events, item state, seller
notification, books difference unchanged, cancel races).
