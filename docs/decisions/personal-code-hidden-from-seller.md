# The buyer's pickup code is never shown to the seller

Date: 2026-11-01. Found while building `shop/elements/code-display` (Phase 5D): deciding who may
see which code meant reading every response that carries one. Security finding (CLAUDE.md §7.3):
fixed at once, owner told.

## What was wrong

An order's `personalCode` is the buyer's credential. `POST /api/orders/verify-personal-code` with
it opens the order's locker at the kiosk: the pickup while the order is HELD, the return while it
is REFUND_REQUESTED. The seller's reads of their own sales loaded the order with `include` and no
field filter, so every column came back, the code included:

- `GET /api/orders/my/sales` (each order in the list);
- `GET /api/orders/:id` read by the order's seller;
- `GET /api/refunds/:id` read by the refund's seller (`order.personalCode`).

A seller could read the code, open the locker at the kiosk and take back an item the buyer had
already paid for. Proven on the local API before the fix: a throwaway sale's code ("3APEPU") was
in the seller's `/my/sales` response.

The mirror case, the seller's `sellerCode` shown to buyers and the public, was fixed on 2026-10-26
(`server/src/utils/sellerCode.ts`).

## What changed

`server/src/utils/personalCode.ts withoutPersonalCode()` strips the field on those three reads when
the reader is the seller. The buyer still gets the code from the order they create, their
purchases, the order and their refund; admins still see it (the admin transactions page shows it).
No route, table or field meaning changed; a seller's response simply no longer has the buyer's
credential in it. The old shop history page hides its "Pickup code" row when the order has none
(a sale card).

## Proof

`qa/tests/api-audit/personal-code-exposure.spec.ts`: fails on the old code at the seller's sales
list, passes after; the seller-code, orders and refunds audits still pass.

## For Phase 6

Nothing to migrate. Whether a seller ever used a buyer's code cannot be told from the code alone:
the kiosk's `BUYER_KIOSK_ACCESS` audit rows record the buyer's id, not who stood at the kiosk.
