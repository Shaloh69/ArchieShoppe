# Stock: several units of one item in one locker (Phase 5E E5, 2026-11-08)

Owner, 2026-11-08: "a seller can sell multiple items in one Locker but only one type of item … add 5 resistors in stock … Sellers
can also check stock and add stock open the locker if stock is correct and will report and check the last user that stealed".
Design notes: docs/decisions/locker-stock-and-open-recording.md §1-3 and "The design questions".

## Schema (additive, migration `20261108160000_stock`)

- `items.stock INT NULL`: null means one unit, today's listings, unchanged.
- `orders.quantity INT NULL`: null means one. `orders.amount` stays the total the buyer paid.
- `stock_counts` (E5.2): a seller's count at the locker (expected, counted, the openings since the last count).

## Buying N

- `POST /api/orders {itemId, quantity?}` (quantity optional, 1..99, default 1). A listing without stock sells one unit, exactly
  as before (quantity > 1 is 400). With stock, the claim is a conditional update `stock >= quantity` → `stock - quantity` in the
  same transaction as the debit and the order: two buyers for the last unit cannot both win, and the loser is charged nothing
  (409). The listing stays ACTIVE until its stock reaches 0, then PENDING.
- What is charged: (price + the service fee) × quantity, the same per-unit figure the buyer was shown.
- The ORDER_CREATED event records `basePrice = price × quantity` (and `unitPrice`, `quantity`): saleSplit already pays the seller
  that recorded basePrice, so a settled order pays the seller price × quantity with no change to the split, the commission or the
  books check.

## Settling, refunds

- `completeOrder` (admin complete, the hold running out, a denied or expired refund) settles that one order; the item becomes
  SOLD only when its stock is 0 (or it had none) **and** no other order on it is still HELD or REFUND_REQUESTED. Otherwise it
  keeps its status (ACTIVE while units are left, PENDING while the last ones wait for pickup).
- An approved refund puts the order's units back: stock + quantity, and the listing ACTIVE again (as a single item already went
  back on sale), because the item is back in its locker (the return process, kiosk-return-process.md).

## Tests

`qa/tests/api-audit/stock.spec.ts`: validation (stock 1..999, quantity 1..99, >1 only from a stocked listing, the single-unit path
unchanged); buying some units (charged per unit, ACTIVE until 0, then PENDING, more than left 409, the item page shows the stock);
the oversell race (one 201, one 409, one PURCHASE debit); settlement per order (seller paid 300 for 3 × 100), SOLD only once every
order settled, an approved refund returns its unit and the listing goes back on sale.
