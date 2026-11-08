# pages/admin-openings

NEW /openings: every locker opening, who and why, its recording, and the review (closed properly / left open → penalty)
(Phase 5E E4.4; docs/decisions/locker-openings-and-recordings.md).

Status: a NEW admin page built from the template (CLAUDE.md §1 rule 2a), gate.json `reuses`; no reference images of its own.
Admin's shell around it is unchanged.

## What the real app has

- `GET /api/openings/admin?review=pending|done&slotId&role` → openings with the user, item/order, recording status and URL.
  `POST /api/openings/admin/:id/review {closed, note}` (once; left open issues LOCKER_LEFT_OPEN to the opener). The clips are
  WebM (VP8) from camera_server, served from /media/recordings/ (30-day retention). API-tested in openings.spec.ts.

## What we take

- `pages/admin-penalties` (gated; from admin-subscriptions and the shop's My lockers): the head, the SegmentedControl filters
  (review state, and a second one for the locker), raised rows with the locker number on the door plate, the actions under the
  row's text, the dialog for the action that needs a reason.
- `components/photo-compare` (gated): the recording sits in its capture print: a 4:3 frame on a paper mat with the raised
  shadow and a caption line ("Recording" and its length), the native video controls inside it.
- `elements/status-pill` (new `opening` kind: To review / Closed properly / Left open, icon + words), `components/modal`
  (FormDialog with `elements/text-input`'s TextArea and its error), `elements/button`, `components/state-block`,
  `loading/skeletons`, `theming/palette`, `theming/typography`, `theming/spacing-radius-shadow`, `theming/imagery`.

## What we deliberately do not take

- A custom video player: the browser's own controls are accessible and enough for a reviewer.
- Any "verified" wording: the reviewer decides from the clip (G5).

## Our states to design

- To review: a recorded opening (the clip), recording now, not recorded (with why), a failed recording; reviewed: closed
  properly, left open (with the note and the penalty); a locker filter; empty; loading; failed; the left-open dialog with its error.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

`qa/tests/works/admin/pages-openings.works.spec.ts` (real API and DB): two real seller-code openings; a real WebM uploaded for one
plays in the browser (videoWidth 640); Closed properly records the review with no penalty; Left open needs a note, then the
LOCKER_LEFT_OPEN penalty goes to the seller in the DB; both show under Reviewed with their outcome; non-admins never reach it.

## Reference comparison

Read 2026-11-08 (21 baselines at 390/768/1440) against pages/admin-penalties and components/photo-compare: the same head,
filters and row rhythm; the clip in photo-compare's capture print (paper mat, 4:3, caption with the length); the recording's other
states as the muted chip photo-compare uses for "Not returned yet". Admin's shell unchanged.
