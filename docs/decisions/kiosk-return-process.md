# The kiosk return tells the system the item is back (2026-11-08)

Owner: "Add to that: The Return Process." (docs/decisions/next-session-return-camera-engirent.md §2.)

## The process, end to end, as it was

1. Buyer: My Purchases → Request refund (`POST /api/refunds`). Within 12 h: FULL (everything paid, price plus fee); 12 to 24 h:
   PARTIAL (75 %, the seller keeps 25 %); later: DENY (the sale settles at once). Order HELD → REFUND_REQUESTED.
2. Kiosk /return: the pickup code (`verify-personal-code`, open:false), Open locker (open:true, UNLOCK_SLOT), put it back, photo
   (`kiosk-capture` RETURN; the vision service compares it with the drop-off photo), done.
3. Admin /refunds: approve (buyer credited, item ACTIVE again in its locker) or deny (the sale settles: item SOLD, seller paid).

**The gap:** step 2 never reached the system unless a photo was saved, and even then nothing on the refund changed. The admin saw
the same REQUESTED refund whether or not the item had come back, and could approve (credit the buyer, put the item back on sale)
for an item still in the buyer's hands. The return comparison also picked the slot's newest capture instead of this item's
drop-off photo (fixed with the camera work: docs/decisions/kiosk-locker-camera-capture.md).

## What changed (additive; no route, field or enum changed; no migration)

- `refundService.markItemReturned(orderId, {captureId?, classificationResult?})`: refund REQUESTED → **PROCESSING** (an existing
  enum value, already counted as pending by admin and labelled "Being checked" in the shop), the comparison stored on the refund,
  one `ITEM_RETURNED` order event (actor KIOSK, `{captureId, photo}`), an audit row, a REFUND_UPDATE to admins. Conditional update,
  so it happens once; a later photo comparison still lands on a PROCESSING refund that had none. **No money moves**: only the admin
  decision (processRefund, which accepts PROCESSING as before) credits anyone.
- A RETURN capture (upload or locker camera) calls it.
- **`POST /api/orders/kiosk-return {code}`** (new, no auth, the pickup code is the credential as in verify-personal-code): the
  same marking for a return finished without a photo. 400 without a code, 404 for a code with no refund in progress.
- **`verify-personal-code`** answers an optional `refund {status, policy, buyerRefundAmount, requestedAt}` for a REFUND_REQUESTED
  order, so the kiosk can say what comes back to the wallet. Absent for a pickup.
- Kiosk /return rebuilt on the gated template (pages/kiosk-return): code → the item and its amount, then the locker → photo
  (locker camera when the browser has none) → done, which calls kiosk-return and shows the three steps the refund goes through.

## Not changed, on purpose

- The admin refunds page keeps its layout (admin is not revamped, owner 2026-11-04); PROCESSING already shows there as pending.
- No buyer notification for "returned": it would need a new NotificationKind (a migration) for a status the shop already shows.
- No door sensor: the door pins float without external pull-ups, so "returned" means the buyer finished the kiosk steps, with the
  photo as the evidence when there is one.

## Tests

`qa/tests/api-audit/kiosk-return.spec.ts` (4, on the works fixtures, against the real API and DB): the optional refund field (FULL,
the amount the buyer paid) and its absence on a pickup; validation, a wrong code and a HELD order refused with no event; a
photo-less return moves the refund to PROCESSING once (one event, photo:false) with the buyer's balance unchanged, then approval
from PROCESSING credits the buyer exactly once; a RETURN photo marks it (photo:true, the capture id) and a deny from PROCESSING
still settles the sale (item SOLD, no refund credit).
