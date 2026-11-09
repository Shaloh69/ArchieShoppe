# Refund reason and the buyer's evidence (photos and videos) (Phase 5E E11.1)

Date: 2026-11-10 (session 15).

**Owner, 2026-11-10:** "Refunds dont actually show why. Admin dont see Evidences Shown", then "Also Photos and Videos also".

## What was wrong (measured, not assumed)

- `POST /api/refunds` has required `reason` (10-500 characters) since Phase 0, but `refunds` had no column for it: the reason was
  written only into the `REFUND_REQUESTED` audit row's metadata. No admin page, the seller's sale and the buyer's own purchase
  ever showed it, while the shop form told the buyer "An admin reads this".
- The buyer had no way to show the problem: the admin's Return review compared only the kiosk's drop-off and return photos.

## Decision (additive)

- Migration `20261110140000_refund_reason_evidence`: `refunds.reason` (VARCHAR 500, nullable), `refunds.reasonKind` (nullable
  enum NOT_AS_DESCRIBED, DAMAGED, WRONG_ITEM, MISSING_PARTS, CHANGED_MIND, OTHER), table `refund_evidence` (refundId, kind
  PHOTO|VIDEO, url, mimeType, bytes, uploadedById, createdAt; cascades with its refund). Backfill: every existing refund's reason
  from its latest `REFUND_REQUESTED` audit row.
- `POST /api/refunds` stores `reason` and accepts an optional `reasonKind` (an unknown kind is a 400; omitted stays null, so old
  clients keep working). The response is the refund row, so it now also carries both fields (additive).
- `POST /api/refunds/:id/evidence` (multipart `files`, the buyer of that refund only, while REQUESTED or PROCESSING): photos
  (jpg, png, webp, up to 8 MB) and videos (mp4, webm, mov, up to 50 MB), at most 3 per refund (409 beyond). Stored under
  `/media/refund-evidence/` with random names, like payment proofs. Audited `REFUND_EVIDENCE_ADDED`.
- Read: `GET /api/refunds/:id` (buyer, seller, admin) includes `evidence`; `GET /api/refunds/:id/review` includes `evidence`
  and the refund's reason; `GET /api/refunds/admin/all` rows carry `reason`, `reasonKind` and `evidenceCount`.
- Shown: the admin /refunds list (kind + the reason's first line + a photo/video count), the Return review ("What the buyer
  says": kind, reason, the photos and playable videos, beside the drop-off and return photos), the seller's sale and the
  buyer's purchase. The shop refund form gains the kind and up to 3 photos/videos, uploaded right after the request is made.

Tested: `qa/tests/api-audit/refund-reason-evidence.spec.ts`.
