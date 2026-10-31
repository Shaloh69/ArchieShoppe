# A sale pays its seller the listed price; the hold release settles like a completion

Date: 2026-10-31. Found while building `shop/elements/tooltip` (Phase 5D): its fee explanation
says what the seller receives, so the payout path had to be read before writing that sentence
(G5: never overstate to buyers).

## What was wrong

1. **The payout followed the fee of the moment, not the fee the buyer paid.** `createOrder`
   charges the buyer `price + ceil(price × fee)` at the rate in force then. `completeOrder` and
   the hold-release cron paid the seller `amount / (1 + feeRate)` with the rate read **at
   settlement**. An admin changing the fee in between (the admin has a fee setting) paid the
   seller another price than the one listed. Proven through the API on the local DB, old code:
   a ₱200 listing bought at 8 % (₱216), fee raised to 10 %, completed: the seller got **₱196.36**;
   a ₱250 listing bought at 8 % (₱270), fee set to 0 %, hold expired: the cron paid **₱270**
   (the platform's fee handed to the seller).
2. **The hold release did not claim the order.** It read HELD orders, then updated each one
   unconditionally, so an admin completing the same order at that moment paid the seller twice
   (the race fixed for `completeOrder` on 2026-10-31, `refund-deny-settles-sale.md`, still open
   on this path).
3. **The hold release wrote no COMMISSION row** (nor an AuditLog row, a known gap since the
   Phase 0 audit, §6.2). `/money` counts COMMISSION rows as "earned", so the commission of every
   auto-released sale went missing from the books check.

4. **The total shown was not always the total charged** (found the same day by the tooltip's fee
   card, which reads both). The item endpoints computed `displayPrice = ceil(price × (1 + rate)
   × 100) / 100` and `createOrder` charged `price + ceil(price × rate × 100) / 100`, both in
   floating point: ₱200 at 10 % was **shown ₱220.01 and charged ₱220.00**; ₱150 at 7 % was charged
   a **₱10.51** fee (150 × 0.07 is 10.500000000000002); ₱333 at 8 % shown ₱359.65, charged ₱359.64.

## What changed (behaviour only; no route, response field, table or WS shape changed)

- `utils/money.ts` `priceWithFee(base, rate)`: the fee in whole centavos, float noise rounded away
  before it rounds up; total = price + fee. `withDisplayPrice` (every item response's
  `serviceFee` and `displayPrice`) and `createOrder` (the charge) both use it, so they cannot
  disagree. Values that were right before are unchanged (₱750 at 8 %: ₱60, ₱810).

- `saleSplit(order)` in `orderService`: the seller's payout is the item's price as recorded at
  purchase (the ORDER_CREATED event's `basePrice`; for older orders without it, the item's
  price, which no route can change while an order holds the item), capped at what the buyer
  paid; the commission is the rest.
- `completeOrder` uses it, and takes an optional `settledBy` (event name, payout description,
  WS `source`), defaulting to exactly what it wrote before.
- `releaseExpiredHolds` settles each expired hold through `completeOrder(id, 'SYSTEM', ['HELD'],
  { event: 'HOLD_EXPIRED_AUTO_COMPLETE', description: 'Auto-release: <title>', source: 'CRON' })`:
  the same event name, payout description and broadcast as before, plus the claim, the
  commission row and the audit log. A hold settled by someone else first is skipped (not counted
  as released).

## Tests

- `qa/tests/api-audit/sale-payout.spec.ts` (5 tests, 3 runs green; the first two fail on the old
  code with ₱196.36 and ₱270): fee raised after purchase and completed by an admin; fee lowered
  and released by the cron (one payout at the listed price, one commission row, a second pass
  changes nothing); the cron and three admin completions on one expired hold at once (one payout).
  The fee is restored in `finally`. `server/tests/releaseHolds.once.ts` runs one cron pass on the
  local DB (refuses any other).
- `server/tests/holdRelease.integration.ts` takes a free slot instead of a hard-coded S-05 (it
  failed once a fixture item kept S-05), puts the seed seller's balance back at cleanup (it used
  to stay credited), and checks the AuditLog row as a hard step.
- Same spec, two more tests (fail on the old code): ₱200 at 10 % and ₱150 at 7 %: the item and the
  list show the total, the buyer is charged exactly it, the seller paid the price, the commission
  is the fee.
- Related audits still pass: refund-settlement, orders, refunds, wallet, order-purchase-race (51).

## Open for Phase 6

Rows already settled on the live DB are not rewritten. Before deploying, check the live DB for
SELLER_PAYOUT rows that differ from the item's price on orders completed after a fee change, and
for auto-completed orders (`HOLD_EXPIRED_AUTO_COMPLETE`) with no COMMISSION row; any correction
is a person's decision (CLAUDE.md §7.2).
