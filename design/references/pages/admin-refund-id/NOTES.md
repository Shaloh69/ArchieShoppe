# pages/admin-refund-id

NEW /refunds/[id]: the Return review: drop-off vs return photos, the comparison, the deadline, approve or deny
(Phase 5E E1.3; INDEX row admin/refund-id).

Status: a NEW admin page built from the template (owner 2026-11-04: admin's new pages use the shop's gated items; CLAUDE.md §1
rule 2a), gate.json `reuses`; no reference images of its own. The admin shell around it (sidebar, top bar) is admin's existing
look, unchanged; the page body is the template.

## What the real app has

- `GET /api/refunds/:id/review` (E1.2, docs/decisions/return-review.md): refund (status, policy, amounts, requestedAt,
  returnDeadline, adminNotes), order, item, buyer, seller, dropOffPhoto, returnPhotos (+comparison), comparison, returned, events.
- `POST /api/refunds/:id/process {approved, adminNotes}` (existing): approve credits the buyer (and a PARTIAL seller share) once;
  deny settles the sale (completeOrder). Accepts REQUESTED and PROCESSING; a second decision answers 400.
- The existing /refunds list keeps its layout (admin not revamped); the link from its rows to this page is added in E8 with a
  deliberate, read rebaseline (5E E8.1), so this gate moves no existing admin pixel.

## What we take

- `components/photo-compare` (gated for this page): the pair, the slider, the verdict.
- `components/event-timeline` (admin, from `components/order-timeline`): the refund's history with the deadline step to come.
- `elements/status-pill`: the refund's status in the header (refund kind: Requested, Being checked, Approved, Part refunded, Denied).
- `elements/price`: the amounts (buyer gets back, seller keeps), from the API, never computed here.
- `elements/button`: Approve (primary) and Deny (danger) in the decision panel; `components/modal`: Deny opens the template's
  FormDialog with a required reason (`elements/text-input` TextArea), Approve the ConfirmDialog with the amount.
- `components/state-block`: loading failure, not found, the API down; `loading/skeletons`: the loading frame.
- `components/toast`: none: results are on the page (the decided panel replaces the buttons).
- `theming/palette`, `theming/typography`, `theming/spacing-radius-shadow`, `theming/iconography`, `theming/imagery`,
  `sprites/icon-set`.

## What we deliberately do not take

- Admin's old /refunds row actions (its table buttons and HeroUI chips): this page is template only.
- Any automatic decision from the vision score: the score is shown, the admin decides (never "Verified", G5).
- The penalty on deny for a wrong or damaged item: E3 adds it to this page's deny dialog once penalties exist.

## Layout

- 1440: a back link and the header (item title, refund status pill, "Requested Nov 4, 2:00 PM", buyer → seller) over two
  columns: left (wide) the photo comparison, then the history; right a sticky decision panel: the deadline or "Returned"
  state, the policy in words, the amounts, Approve / Deny, or the decision once made. 768: one column, the decision panel
  after the photos. 390: the same column, the panel's buttons full width.

## Our states to design

- Loading (skeleton), not found (404), failed (API down, retry), waiting for the return (deadline, the photos say "Not returned
  yet", deciding is still possible but the panel warns the item is not back), returned with a photo (comparison), returned
  without a photo, expired (DENIED "Not returned in time", read-only), approved / part approved / denied (read-only, with the
  admin's note), deciding (buttons busy), a decision refused (already decided elsewhere: the panel reloads to the decision).

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

`qa/tests/works/admin/pages-refund-id.works.spec.ts` (serial, real API and DB):
1. A refund returned with a photo: the page shows the real drop-off and return captures (naturalWidth > 0), the item, the
   amounts from the API, the history with "Returned at the kiosk".
2. Approve: confirm → the refund APPROVED in the DB, the buyer's balance up by buyerRefundAmount exactly once, the item ACTIVE;
   the panel shows the decision; reloading keeps it.
3. Deny: the reason is required (empty → the field's error, nothing sent); with a reason → DENIED with that note, the item SOLD,
   the seller paid once; the panel shows the reason.
4. Waiting for the return: the deadline from the API is shown; an expired refund is read-only with "Not returned in time".
5. Not found and a non-admin: an unknown id shows the not-found block; a buyer's session cannot open the page (the admin login).

## Reference comparison

Read 2026-11-08 (`review/current-*.png`, the baselines at 390/768/1440): every piece is a gated template item drawn as its own
gate shows it: the capture prints and verdict (components/photo-compare), the history (components/event-timeline, the
order-timeline look), the status pill, the template buttons (ink primary, outline Deny), the FormDialog with the TextArea's error
state, the paper card with raised shadow for the decision panel. Admin's shell around it is unchanged (its sidebar, top bar
and colours), which is deliberate: admin is not revamped, its new pages are. On a phone the decision panel comes straight after
the photos (the admin decides from them), the history last; from 1024 px the panel sits beside both, sticky.

## Phase 5E E3 (2026-11-08): the deny dialog issues the wrong-item penalty

Under the reason, the template checkbox (elements/checkbox-radio-switch, ported as components/choice) "Also issue a wrong-item
penalty to the buyer" with the escalation in its hint (₱50; a second within 90 days ₱100 and a hold). Checked, the deny is followed
by `POST /api/penalties/admin {kind: WRONG_ITEM_RETURN, reason, orderId}`; the API sets the amount and the hold. Works: the deny
test checks it and finds the OPEN ₱50 penalty with the order and reason in the DB. The deny-dialog baselines were re-taken and
read; nothing else on the page moved.

## Phase 5E E11.1 (2026-11-10): what the buyer says

Above the photo comparison: the buyer's reason kind (a caution chip), the quoted reason with the buyer's name, and their photos and
playable videos in the capture print the openings page uses (theming/imagery). An old refund with no recorded reason and no
evidence says so. Baselines re-taken after reading (the returned state at 1440 read; new state `no-claim`).
