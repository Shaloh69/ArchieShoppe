# The public locker reads no longer return the seller code or the seller's email (security fix, 2026-11-06)

**Found** while building the kiosk welcome screen's live locker strip (Phase 5D, `pages/kiosk-welcome`): `GET /api/lockers`
and `GET /api/lockers/:slotId` need no login, and both returned each slot's `currentItem` with its `sellerCode`; the list
also returned the seller's `email`. An ACTIVE item's seller code is what `POST /api/items/verify-seller-code` takes to open
that item's locker at the kiosk, so anyone could read a code from the list and open a locker holding an item for sale. The
2026-10-26 fix (`server/src/utils/sellerCode.ts`) covered browse, detail, wishlist, orders and refunds, not these two.

**Fix** (`server/src/services/lockerService.ts`, `publicSlot`): both reads drop `currentItem.sellerCode` and select only the
seller's `id` and `fullName`. No client reads either field from these routes (admin's lockers and monitor pages use the
slot status, the item's title and the seller's name). The seller still gets the code from their own listings and the
create response, as before.

**Pinned** by `qa/tests/api-audit/seller-code-exposure.spec.ts`: after a real listing, neither locker read contains its code,
the `sellerCode` key, or (the list) the seller's email. `lockers.spec.ts` still passes (21/21 with the exposure spec).

**Live:** the live server runs `3fc519f`, which still has the leak. It reaches the live API with the next deploy (the one
blocked by upload speed on 2026-11-06). Owner told.
