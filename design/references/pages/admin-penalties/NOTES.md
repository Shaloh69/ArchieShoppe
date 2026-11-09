# pages/admin-penalties

NEW /penalties: penalties owed, paid and waived; accounts on hold and the review that lifts them (Phase 5E E3.4;
docs/decisions/penalties-and-manual-payments.md).

Status: a NEW admin page built from the template (CLAUDE.md §1 rule 2a), gate.json `reuses`; no reference images of its own.
Admin's shell around it is its existing look, unchanged.

## What the real app has

- `GET /api/penalties/admin/all?status&userId&kind` → penalties with their user, and `onHold` (users with
  `restrictedUntilReviewAt`, and whether they asked for a review). `POST /api/penalties/admin` (issue), `/admin/:id/waive
  {note}`, `/admin/users/:id/lift`. API-tested in qa/tests/api-audit/penalties.spec.ts.

## What we take

- `pages/admin-subscriptions` (gated, itself from pages/shop-lockers): the head, the SegmentedControl filter, the raised rows with
  a square plate at the left (the amount, toned caution while owed, where a rental has its locker number), the user link that
  scopes the page (?userId=), "Show everyone".
- `elements/status-pill` (new `penalty` kind: Owed / Paid / Waived), `components/modal` (FormDialog to issue and to waive with a
  required note, ConfirmDialog to lift a hold), `elements/text-input` (TextField amount, TextArea reason/note with their
  errors), `elements/button`, `elements/price`, `components/state-block`, `loading/skeletons`, `theming/palette` (the caution
  band for accounts on hold), `theming/typography`, `theming/spacing-radius-shadow`.

## What we deliberately do not take

- Issuing from the unscoped page: a penalty needs its user, so Issue appears once the page is scoped to one (?userId=), the way
  a user's rows link to it. Wrong-item penalties are issued from the Return review's deny (E3 hook).

## Our states to design

- On hold (with/without a review request), owed, all statuses, scoped to a user (with Issue and what they owe), empty, loading,
  failed, the waive dialog with its error, the issue dialog with its errors, the lift dialog.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

`qa/tests/works/admin/pages-penalties.works.spec.ts` (real API and DB): issue (both fields checked first, nothing sent), the row
appears and the DB has it OPEN with the amount; waive needs a note, then WAIVED with nothing credited; two wrong-item penalties
put the user on hold, the page lists them, Lift clears `restrictedUntilReviewAt` in the DB; non-admins never reach the page.

## Reference comparison

Read 2026-11-08 (21 baselines at 390/768/1440) against pages/admin-subscriptions: the same head, filter and row rhythm; the
plate shows the amount and turns caution while owed; the accounts-on-hold band sits first in the palette's caution tint with
compact white rows and the Lift action at the right. Admin's shell unchanged around it.

## Phase 5E E11.6 (2026-11-10): what a penalty is about

Under the reason, "About: <item> · order <id> · locker <slot> opened <when>" with a link to that locker's openings (the recording)
or "(not recorded)". Data from the additive `evidence` the penalty list now carries. The frozen fixtures carry none, so no
baseline moved; the works spec proves it on a real left-open penalty.
