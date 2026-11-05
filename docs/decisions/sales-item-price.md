# GET /api/orders/my/sales sends the item's price and category (2026-11-06)

**Found while gating `pages/shop-history`.** The seller's Orders page printed `order.amount` as "is yours when the buyer
collects it" on every sale. `order.amount` is what the buyer paid, the platform's service fee included, so the page overstated
the seller's money on every row, and said "when the buyer collects it" on sales that were already completed, refunded or
cancelled. The sales response had no item price to show instead (`getOrdersBySeller` selected only id, title, imageUrl).

**Change (additive, CLAUDE.md §2):** `getOrdersBySeller` also selects `item.price` and `item.category`. No field removed or
changed; the buyer's responses are untouched; `personalCode` is still stripped.

**Client:** `sellerPayout(order)` in `client/shop/components/shop-history/` follows `orderService.saleSplit` exactly: the
`basePrice` recorded on ORDER_CREATED, else the item's price. The line reads by status: paid to your wallet (COMPLETED),
yours when the buyer collects it (HELD), cancelled before pickup: nothing paid out, returned for a refund (no amount: the
split is the admin's decision), refund requested.

**Tested:** `qa/tests/api-audit/sales-payout-fields.spec.ts` (401 without a login; price and category present and equal to the
listing; basePrice equal to it; below the order amount when a fee applies; the buyer's view unchanged) plus the existing
`personal-code-exposure.spec.ts`.
