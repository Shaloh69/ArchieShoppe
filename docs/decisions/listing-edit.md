# Edit a listing (Phase 5E E8.4)

Date: 2026-11-10 (session 15). Owner: "Also add Edit Listing in the Listing Page in Users so that they can add more stock, change
price etc."

- **API (additive, `qa/tests/api-audit/item-edit.spec.ts`):** `PATCH /api/items/:id`, the listing's own seller only (403
  otherwise, 404 unknown), body = any of title, description, price, category, condition with the create schema's rules
  (`updateItemSchema`, which existed unused); an empty body is a 400. Allowed while the listing is DRAFT or ACTIVE; PENDING
  (bought, awaiting pickup), SOLD and REMOVED answer 409. Every edit writes an `ITEM_EDITED` audit row with `{field: {from, to}}`.
  The response is the item without its seller code (the seller's own listing reads carry the code; this answer does not need it).
- **Money:** orders store their own amount at purchase, so a price change never touches an order already placed; the next buyer
  pays the new price plus the service fee read from config (tested with a stocked listing: buy, edit, buy again).
- **Stock:** "add more stock" stays the existing `POST /api/items/:id/restock` (E5.2): units go into a locker, so the opening is
  recorded and counted. The Edit form sits beside Restock and Count on My listings; it does not set stock by itself.
- **Not done here:** no re-approval after an edit (the admin already approved the item and its drop-off photo; the edit history
  is in the audit log). Photos are E11.3 (at least 3 photos and a video), which adds them to this same form.
