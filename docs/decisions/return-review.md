# The admin return review (Phase 5E E1.2, 2026-11-08)

`GET /api/refunds/:id/review`, new, admin only (401 without a session, 403 for anyone else including the refund's own buyer
and seller, 404 unknown). Read-only. Feeds the admin Return review page (E1.3).

Answers:
- `refund`: id, status, policy, amounts, adminNotes, requestedAt, processedAt, **returnDeadline** (requestedAt + the
  `return_window_hours` config, docs/decisions/return-deadline.md) and `windowHours`.
- `order` (id, status, slotId, amount, createdAt), `item` (id, title, imageUrl, price, condition), `buyer`, `seller`
  (id, fullName, email).
- `dropOffPhoto`: this item's latest PLACEMENT capture (the same one the return comparison uses), `{id, url, createdAt}`.
- `returnPhotos`: RETURN captures of this item taken since the request, each with its own comparison.
- `comparison`: the vision result stored on the refund (`refund.classificationResult`).
- `returned`: the ITEM_RETURNED event `{at, actor, photo, captureId}` or null.
- `events`: the order's event trail `{event, actor, at}`.
- `opening`: null until E4 (the locker opening and its recording).

Photo URLs are `/media/captures/<file>`: captures were always written under `MEDIA_DIR/captures` and that folder was already
served by the `/media` static route (random hex names). No code is ever in the answer (tested: no pickup or seller code).

Tests: `qa/tests/api-audit/refund-review.spec.ts` (3): auth; before the return (deadline = request + 24 h, no photos, not
returned, no codes); after a photo return (drop-off and return photo ids, ITEM_RETURNED with photo:true, both URLs served 200).
