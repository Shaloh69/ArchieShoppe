# pages/admin-listing-id

NEW /listings/[id]: the listing review: every photo and the video, the drop-off photo, what the seller says, the seller, the
history; approve, or reject with a reason the seller reads (Phase 5E E11.4; INDEX row admin/listing-id). Owner 2026-11-10:
"Admin dont see Evidences Shown etc."

Status: a NEW admin page built from the template (owner 2026-11-04: admin's new pages use the shop's gated items; CLAUDE.md §1
rule 2a), gate.json `reuses`; no reference images of its own. The admin shell around it (sidebar, top bar) is admin's existing
look, unchanged; the page body is the template, laid out as its sibling pages/admin-refund-id.

## What the real app has

- `GET /api/items/admin/:id/review` (E11.4, docs/decisions/listing-review.md): the item (every photo `imageUrls`, `videoUrl`,
  condition, category, price, stock, saved count, plan, removal reason), the seller (joined, verified, rating and review count,
  listings by status, open penalties), the latest drop-off capture, the item's history (audit rows, locker codes stripped).
- `PATCH /api/items/:id/activate` (existing, admin): DRAFT to ACTIVE.
- `POST /api/items/admin/:id/reject {reason}` (E11.4): DRAFT or ACTIVE only; REMOVED with the reason; the seller notified
  (LISTING_REVIEWED) and shown "Not approved: <reason>" on My listings; no money moves; a rented locker stays the seller's.
- The existing /listings table keeps its layout (admin not revamped); its title cell becomes a link to this page, inheriting
  the cell's look (underline on hover only), so the list keeps its baseline.

## What we take

- `components/media-gallery` (admin port, client/admin/components/media-gallery/): every photo and the video, counter, arrows,
  the thumbnail rail; no auto-advance here (`autoAdvanceMs={0}`): an admin checks each photo at their own pace.
- `theming/imagery`: the photo frame (admin port of `ItemPhoto`) and the capture print with its caption for the drop-off photo
  (as on Openings and the Return review's buyer evidence).
- `components/event-timeline`: the listing's history (listed, edited, approved, not approved, removed).
- `elements/status-pill` (item kind), `elements/price` (the seller's price from the API), `elements/button` (Approve primary,
  Reject outline), `components/modal` (ConfirmDialog to approve; FormDialog with a required reason, `elements/text-input`
  TextArea and its error state, to reject), `components/state-block` (not found, failed), `loading/skeletons`.
- `theming/palette`, `theming/typography`, `theming/spacing-radius-shadow`, `theming/iconography`, `sprites/icon-set`.

## What we deliberately do not take

- Admin's old /listings drawer (HeroUI) and its row actions: this page is template only; the table keeps its own look.
- A vision verdict between the seller's photos and the drop-off capture: the API has no such comparison; the admin compares by
  eye (never "Verified", G5).
- Auto-advance in the gallery (the shop and kiosk shuffle; an admin should not have photos move under them).

## Layout

- 1440: a back link and the header (title, item status pill, "Listed <when> by <seller> · Locker S-0n · 3 photos and a video")
  over two columns: left the gallery, what the seller says, the drop-off photo, the seller, the history; right a sticky decision
  panel (price, plan, the state in words, Approve / Reject, or the decision once made). 768 and 390: one column, the decision
  panel right after the gallery (the admin decides from the photos), the seller's email on its own row on a phone.

## Our states to design

- Loading (skeleton), not found (404), failed (API down, retry); a draft with photos, a video and a drop-off photo; a draft not
  dropped off yet (a warning: no locker photo to check against); an older listing with one photo; for sale (Take off sale);
  not approved (the reason and when, read-only; "No reason recorded" for older removals); with an open order (read-only, why);
  the reject dialog refusing an empty reason; deciding (buttons busy).

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

`qa/tests/works/admin/pages-listing-id.works.spec.ts` (serial, real API and DB):
1. A draft: the gallery is the listing's own three photos in order (src = the API's imageUrls), not moving on its own; the
   seller's email; no drop-off photo yet and its warning; the history; Approve → ACTIVE in the DB and on the page.
2. The drop-off photo is the real locker capture (through `POST /api/lockers/:slotId/kiosk-capture`), decoded.
3. Reject: an empty reason is refused in the dialog with nothing sent; with a reason → REMOVED with it in the DB, the seller's
   LISTING_REVIEWED notification carries it, the rented locker stays ACTIVE, the seller's balance unchanged; the page shows it.
4. A listing with an open order: no Reject, the reason it cannot be; an unknown id is the not-found block.
5. The Listings table's title opens this page.

## Reference comparison

Read 2026-11-10 (`review/current-*.png`, the baselines at 390/768/1440): every piece is a gated template item drawn as its own
gate shows it: the gallery (counter between the arrows, the outlined current thumbnail, the video's thumbnail last), the capture
print with "Locker camera" and the time, the history in the order-timeline look, the status pill, the template buttons (ink
primary, outline Reject), the FormDialog with the TextArea's error state, the paper card with raised shadow for the decision
panel. It reads as the Return review's sibling (same header, same panel, same history). Admin's shell around it is unchanged,
which is deliberate: admin is not revamped, its new pages are.
