# Admin listing review with evidence, and reject with a reason (Phase 5E E11.4)

Owner 2026-11-10: "Admin dont see Evidences Shown etc. Improve upon the pages and features that we already have, think critically,
find missing parts of features." INDEX row: admin / listing-id (NEW /listings/[id]).

## What exists (measured 2026-11-10)

- Admin /listings approves from a table row (`PATCH /api/items/:id/activate`) and removes with `DELETE /api/items/:id`. The drawer
  shows no photo, no description, no condition evidence, no drop-off capture. Removing says nothing to the seller: no reason is
  stored, no notification is sent, My listings just shows "removed".
- The drop-off capture exists: `CameraCapture` rows with `captureType: 'PLACEMENT'` per item (the refund review already reads the
  latest one: `refundService.getRefundReview`).
- Since E11.3 every new listing has 3 to 8 photos (`imageUrls`) and maybe a video (`videoUrl`).

## Plan (additive)

1. **Migration** `20261110170000_listing_review`: `items.removedReason VARCHAR(500) NULL`, `items.removedAt DATETIME(3) NULL`,
   `items.removedById VARCHAR(191) NULL`. No backfill (older removals had no reason; the UI says "No reason recorded").
2. **`GET /api/items/admin/:id/review`** (admin): the item (every field the admin needs, photos, video; never the seller code),
   the seller (name, email, joined, verified, rating and review count, listings by status, open penalties), the drop-off capture
   (url, when, its classification if any), the orders on it, and the item's history (audit rows: created, edited, approved,
   removed, rejected).
3. **`POST /api/items/admin/:id/reject {reason}`** (admin): reason 10 to 500 characters. Only a DRAFT or ACTIVE listing (PENDING
   has an order: 409; SOLD / REMOVED: 409). Sets REMOVED with the reason, frees the item's slot like removal does, notifies the
   seller with the reason ("Your listing X was not approved: <reason>"), audits `ITEM_REJECTED`.
   **Money and the locker (decision):** no money moves, the same as the existing admin removal. Unlike removal, a locker rented
   together with the listing is NOT ended: it stays the seller's ACTIVE rental until its end date, so they can list a corrected
   item into it from My lockers (E2.3) without paying again. Rejecting is a correction, not a penalty.
4. **Seller side (shop, gated pages, additive):** My listings shows a removed listing's reason ("Not approved: <reason>"), and the
   notification carries it. The existing DELETE path keeps its behaviour; an admin removal through the new page always has a reason.
5. **Admin /listings/[id]** (NEW page, template reuse, rule 2a): photos and video (admin port of components/media-gallery), the
   drop-off capture beside the seller's cover (components/photo-compare's pair, no score unless one exists), description,
   condition, category, price (elements/price, from the API), the seller panel, the history (components/event-timeline), and a
   decision panel: Approve (DRAFT: ConfirmDialog) and Reject (FormDialog, reason required) or the decision once made. The /listings
   table gets a link to it (admin's existing page: one deliberate, read rebaseline).
6. **Tests first:** `qa/tests/api-audit/listing-review.spec.ts`: review shape and no seller code; admin only (401 / 403); reject:
   reason required (400), DRAFT and ACTIVE rejected (row REMOVED with reason, slot freed, rental still ACTIVE, notification with the
   reason, audit row), PENDING / SOLD / REMOVED refused (409), no wallet change for anyone.
