# pages/admin-stock

NEW /stock: stock shortfall reports with the locker openings since the previous count, resolved with an optional penalty
(Phase 5E E5.4; docs/decisions/locker-stock.md).

Status: a NEW admin page built from the template (CLAUDE.md §1 rule 2a), gate.json `reuses`; no reference images of its own.

## What the real app has

- `GET /api/stock/reports?status=OPEN|RESOLVED` → reports with the item (title, locker, price, seller) and the openings between
  the previous count and this one (who, role, when, recording). `POST /api/stock/reports/:id/resolve {note, penaliseOpeningId?}`
  (once; the penalty = the missing units at the buyer's price + the shortfall fee, to that opening's user). API-tested in
  stock-counts.spec.ts.

## What we take

- `pages/admin-openings` (gated): head, filter, raised rows with a plate (the number missing, caution while open), the openings
  worded the same way (ROLE_WORD) with a link to the clip on /openings.
- `elements/checkbox-radio-switch` (the RadioGroup to choose whom to charge, "Nobody" first), `components/modal` (FormDialog with
  `elements/text-input`'s TextArea and its error), `elements/button`, `elements/price`, `components/state-block`,
  `loading/skeletons`, `theming/palette`, `theming/typography`, `theming/spacing-radius-shadow`.

## What we deliberately do not take

- Playing the clips here: the openings page already plays and reviews them; this page links there.

## Our states to design

- To resolve (with recorded and unrecorded openings, and with none), resolved (with the note and the penalty), empty, loading,
  failed, the resolve dialog with its error.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

`qa/tests/works/admin/pages-stock.works.spec.ts` (real API and DB): a real shortfall (stocked listing, a buyer's pickup opening, a
short count) is listed with the BUYER opening; resolve needs a note; charging the buyer issues STOCK_SHORTFALL in the DB and the
report moves to Resolved; non-admins never reach the page.

## Reference comparison

Read 2026-11-08 (baselines at 390/768/1440) against pages/admin-openings: the same head, filter and row rhythm, the plate showing
how many are missing (caution while open), the openings in a quiet paper-2 panel inside the row, the RadioGroup cards in the
resolve dialog. Admin's shell unchanged.
