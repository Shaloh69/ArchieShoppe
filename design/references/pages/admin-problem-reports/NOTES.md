# pages/admin-problem-reports

NEW /problem-reports: the one admin queue for "Report a problem" on an order (both sides), a listing or a user; decided by
dismissing or acting (refund the buyer, a penalty, take the listing down, deactivate) (Phase 5E E11.16/E11.18; API in
docs/decisions/problem-reports.md). `/reports` stays the existing analytics page, untouched.

Status: a NEW admin page built from the template (CLAUDE.md §1 rule 2a), gate.json `reuses`; no reference images of its own.

## What the real app has

- `GET /api/problem-reports?status=open|done&target=` (queue, oldest first; `open` count), `GET /api/problem-reports/:id` (the
  order or listing, the parties, the locker openings, photos, other reports, penalties on record; never the pickup code),
  `POST /api/problem-reports/:id/decide {outcome, note, actions[]}` (a refused action leaves the report open; money moves once;
  the reporter hears the outcome and the note, never what was done to the other person). API-tested in problem-reports.spec.ts.

## What we take

- `pages/admin-stock` and `pages/admin-openings` (gated): head, SegmentedControl filters, raised rows with a plate at the left (here the kind of report),
  the openings panel in the dialog, FormDialog.
- `elements/checkbox-radio-switch` (RadioGroup for the decision and for whom to charge, Checkbox for the actions),
  `components/modal`, `elements/text-input`, `elements/button`, `elements/price`, `components/state-block`, `loading/skeletons`,
  `theming/palette`, `theming/typography`, `theming/spacing-radius-shadow`.

## What we deliberately do not take

- Playing recordings here (the openings page does; this page links there) and a "waiting on you" tile on the overview (the
  overview baseline stays frozen; follow-up).

## Our states to design

- To decide (order, listing, with and without photos), decided, empty, loading, failed, the decide dialog (dismiss with its note
  error; acting with the penalty form).

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

`qa/tests/works/admin/pages-problem-reports.works.spec.ts` (real API and DB): a buyer's real report on a held order is listed and
read; deciding needs a note and, when acting, an action; refund + penalty moves the buyer's balance by the price, REFUNDED in the
DB, the penalty row; a listing report is dismissed (listing stays ACTIVE), another takes it down; non-admins never reach the page.

## Reference comparison

Read 2026-11-12 (baselines at 390/768/1440) against pages/admin-stock: the same head, SegmentedControl filters and raised rows, the plate naming the kind of report (caution while open), the decide dialog in the template FormDialog with RadioGroup and Checkbox rows, the penalty form in a quiet paper-2 panel. Deliberately different from stock: two filters (status and what it is about) and the dialog leads with what happened (text, order or listing, openings, photos). Admin shell unchanged.
