# pages/admin-verification

NEW /verification ("Student IDs"): students who asked to be verified, with a photo of their student ID; approve, or refuse with
a reason the student reads (Phase 5E E11.5; docs/decisions/account-verification.md).

Status: a NEW admin page built from the template (CLAUDE.md §1 rule 2a), gate.json `reuses`; no reference images of its own.
Admin's shell around it keeps its existing look. Reached from the overview's "Waiting on you" row (a sixth tile, "Student IDs",
from the additive `verifications` count of GET /api/reports/queue); the sidebar is not changed (it would move every admin page).
Not to be confused with /analytics/verification (the camera checks' analytics).

## What the real app has

- `GET /api/verification/admin?status=PENDING|APPROVED|REFUSED` → requests with the account (name, email, role, joined,
  deactivated, listings and orders counts), `photoUrl`, and the decision (when, by whom, the reason). PENDING oldest first.
- `POST /api/verification/admin/:id/decide {approved:true}` or `{approved:false, reason 10..500}`: exactly once (409 after).
- `GET /api/verification/:id/photo`: the PRIVATE photo, owner or admin only, no-store. Not under /media. API-tested in
  qa/tests/api-audit/verification.spec.ts.

## What we take

- `pages/admin-payment-proofs` (gated), almost whole: the head with what to check, the SegmentedControl status filter (To check /
  Approved / Refused), the raised rows with a plate at the left (here the student-ID photo, a link to it full size), the facts row
  (account and since when, listings and orders, sent), Approve as a ConfirmDialog that says what approving does and what to check,
  Refuse as a FormDialog with a required reason, the decided line with the reason.
- `pages/admin-stock`'s caution tag (`stock-state`) for "This account is deactivated."
- `components/modal`, `elements/text-input` (TextArea with a 500 counter), `elements/button`, `components/state-block` (empty and
  failed), `loading/skeletons`, `theming/palette`, `theming/typography`, `theming/spacing-radius-shadow`.

## What we deliberately do not take / do differently

- The plate is landscape (8:5) and shows the whole card (contain), where the proofs plate is portrait and cropped: a student ID is
  a landscape card, and the admin must read all of it.
- The photo cannot be an `<img src>` to the API (it needs the admin's token): it is fetched with the token and drawn from an object
  URL, revoked with the row. A photo the server no longer has shows "The photo is no longer stored" in the plate.
- No status pill on the row: the filter already says which list this is (proofs need one to tell top-ups from penalties).
- No OCR or automatic match against a student list: the admin decides.

## Our states to design

To check (one on a deactivated account), approved, refused (with the reason), empty, loading, failed, a photo no longer stored,
the approve dialog, the refuse dialog with its error. Fixture photo: a synthetic card
(`client/admin/public/harness/verification/student-id.png`, made with pngjs), never a real ID.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

`qa/tests/works/admin/pages-verification.works.spec.ts` (real API and DB): a student's request is listed with the account and
its real photo, fetched privately and drawn (a blob URL, natural width read); refuse needs a reason, then the request is REFUSED
in the DB with it and the student's VERIFICATION_DECIDED notification carries it; the refused list shows the reason; the student
sends again; Approve sets users.isVerified and the row moves to Approved; a student gets 403 on the queue and on someone else's
photo.

## Reference comparison

To be read at the gate against pages/admin-payment-proofs.
