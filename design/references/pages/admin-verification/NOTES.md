# pages/admin-verification

NEW /verification ("Student IDs"): students who asked to be verified, with a photo of their student ID; approve, or refuse with
a reason the student reads (Phase 5E E11.5; docs/decisions/account-verification.md).

Status: a NEW admin page built from the template (CLAUDE.md §1 rule 2a), gate.json `reuses`; no reference images of its own.
Admin's shell around it keeps its existing look. Reached from the overview's "Waiting on you" row (a sixth tile, "Student IDs",
from the additive `verifications` count of GET /api/reports/queue) and, since 2026-11-18, from the sidebar: Marketplace >
Student IDs, last in that group, so no other entry moves (the group sits below the fold of every admin baseline, as Orders did).
Not to be confused with /analytics/verification (the camera checks' analytics), which is what the sidebar's "Verification" opens.

## Rebuilt 2026-11-18 (owner: "in the admin checkin IDs I still cant see the ID Images Attached. Revamp that page as well")

Why the owner could not see the photos: the sidebar had no link to this page, and its "Verification" entry opens the camera
analytics, which has no ID photos (the live API log shows no /api/verification/admin request since 11-10, while
/api/reports/verification was opened on 11-17); and on this page the photo was an 80 px plate, too small to read.

Layout change (before: `review/before-*.png`, a list of rows with an 80 px plate at the left and the buttons in each row):
a review desk. The queue is a column of numbered names at the left (from 1024 px; a strip that scrolls sideways under it), one
request is open at a time (`?id=`), its card is the stage across the whole detail column (832 px wide at 1440), with Zoom in /
Fit the card, Rotate (a quarter turn) and Open full size under it; under the card the decision panel (sticky, at the right once
the detail column is 44rem wide, a container query) and, beside it, what to check and the account.

New content: the summary line (how many are waiting and when the oldest was sent; how many approved or refused), the position
("1 of 2 waiting"), a checklist with this account's name in it ("The name on the card is Ana V."), whether the account is
verified now, what approving does (buy, sell, rent a locker), and after a decision the next student in line opens by itself.
Only the open request's photo is fetched (before: every row's photo at once).

What is taken from the template for it: `pages/admin-refund-id` (the decision panel: raised card, status callout `review-return`
in caution while waiting, positive or caution when decided, the policy line, block Approve with the success icon and outline
Refuse with the close icon, the decided block with who, when and the note; `review-h2`, `review-meta`), `pages/admin-listing-id`
(the big photo stage on paper-3 with its inset border, the facts grid of label over value), `pages/admin-payment-proofs` (the
head and the SegmentedControl filter), `pages/admin-stock` (the caution tag for a deactivated account), components/modal,
elements/text-input, elements/button, components/state-block, loading/skeletons, theming tokens. No new colours, type or radii.

## What the real app has

- `GET /api/verification/admin?status=PENDING|APPROVED|REFUSED` → requests with the account (name, email, role, joined,
  deactivated, listings and orders counts), `photoUrl`, and the decision (when, by whom, the reason). PENDING oldest first.
- `POST /api/verification/admin/:id/decide {approved:true}` or `{approved:false, reason 10..500}`: exactly once (409 after).
- `GET /api/verification/:id/photo`: the PRIVATE photo, owner or admin only, no-store. Not under /media. API-tested in
  qa/tests/api-audit/verification.spec.ts.

## What we take

- `pages/admin-refund-id` (gated; since the 2026-11-18 rebuild): the decision panel (raised card, `review-return` callout, the
  policy line, block Approve and outline Refuse, the decided block with who, when and the quoted note), `review-h2`, `review-meta`.
- `pages/admin-listing-id` (gated; since the 2026-11-18 rebuild): the big photo stage on paper-3 with its inset border, and the
  facts grid (label over value).
- `pages/admin-payment-proofs` (gated), almost whole: the head with what to check, the SegmentedControl status filter (To check /
  Approved / Refused), the raised rows with a plate at the left (here the student-ID photo, a link to it full size), the facts row
  (account and since when, listings and orders, sent), Approve as a ConfirmDialog that says what approving does and what to check,
  Refuse as a FormDialog with a required reason, the decided line with the reason.
- `pages/admin-stock`'s caution tag (`stock-state`) for "This account is deactivated."
- `components/modal`, `elements/text-input` (TextArea with a 500 counter), `elements/button`, `components/state-block` (empty and
  failed), `loading/skeletons`, `theming/palette`, `theming/typography`, `theming/spacing-radius-shadow`.

## What we deliberately do not take / do differently

- The stage is landscape (8:5) and shows the whole card (contain), where the listing photo is portrait: a student ID is a
  landscape card, and the admin must read all of it. A quarter turn scales it to 0.62 so a sideways card still fits whole.
- The photo cannot be an `<img src>` to the API (it needs the admin's token): it is fetched with the token and drawn from an object
  URL, revoked with the row. A photo the server no longer has shows "The photo is no longer stored" in the plate.
- No status pill on the row: the filter already says which list this is (proofs need one to tell top-ups from penalties).
- No OCR or automatic match against a student list: the admin decides.

## Our states to design

To check (the first open; the second, on a deactivated account, open), zoomed in, turned a quarter, approved, refused (with the
reason), empty, loading, failed, a photo no longer stored, the approve dialog, the refuse dialog with its error. Fixture photo: a synthetic card
(`client/admin/public/harness/verification/student-id.png`, made with pngjs), never a real ID.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

`qa/tests/works/admin/pages-verification.works.spec.ts` (real API and DB): a student's request is listed with the account and
its real photo, fetched privately and drawn (a blob URL, natural width read); refuse needs a reason, then the request is REFUSED
in the DB with it and the student's VERIFICATION_DECIDED notification carries it; the refused list shows the reason; the student
sends again; Approve sets users.isVerified and the row moves to Approved; a student gets 403 on the queue and on someone else's
photo. Since the rebuild also: the sidebar's Marketplace > Student IDs opens the page; clicking a name in the queue opens it
(aria-current, `?id=`); Zoom in / Fit the card and Rotate change the stage; Open full size links the same blob; after Approve the
student now at that place in the queue opens by itself and the other request is still PENDING.

## Reference comparison

Read 2026-11-10 (session 17): `review/current-{390x844,768x1024,1440x900}.png` (the live dev DB, Approved list: empty there, so
the template's empty StateBlock) and the 66 baselines (to check, approved, refused, empty, loading, error, photo gone, both dialogs,
at 390/768/1440 with reduced-motion twins) against pages/admin-payment-proofs. Matches its intent: the same head (title, then
what to check and why), the same SegmentedControl with the check mark on the active segment, the same raised rows with the plate
at the left and the facts row (label over value) under the name and email, Approve dark and Refuse ghost, the caution tag for a
deactivated account, the same StateBlock for empty and failed, the modal sheet from the bottom at 390. Deliberately differs: the
plate is a landscape 8:5 card shown whole (an ID card, read in full) where the receipt plate is portrait and cropped; no status
pill on the row (the filter says which list it is); no QR card (nothing to set up).

Read 2026-11-18 (the rebuild): the 72 baselines (12 states x 390/768/1440 x reduced-motion) against pages/admin-refund-id and
pages/admin-listing-id. Matches their intent: refund-id's head and its decision panel (the callout, the policy line between rules,
the dark block Approve over the outline Refuse, the decided block with the quoted note), listing-id's big photo on the paper-3
stage and its label-over-value facts, the same SegmentedControl. Deliberately differs: a queue column at the left (refund-id and
listing-id show one record; this page is a queue of them), the decision under the card rather than beside the whole page (the card
needs the width), the stage is landscape and contain, and photo tools (zoom, rotate) that the listing gallery does not need.
