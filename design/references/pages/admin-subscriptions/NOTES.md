# pages/admin-subscriptions

NEW /subscriptions: every locker rental, by user and by locker; extend for free, end (Phase 5E E2.4;
docs/decisions/locker-subscriptions.md).

Status: a NEW admin page built from the template (owner 2026-11-04: admin's new pages use the shop's gated items; CLAUDE.md §1
rule 2a), gate.json `reuses`; no reference images of its own. Admin's shell around it is its existing look, unchanged.

## What the real app has

- `GET /api/subscriptions/admin/all?status&userId&slotId&limit`: rentals with the user, plan, dates, daysLeft and the listing
  still in the locker. `POST /api/subscriptions/admin/:id/extend {days 1..365}` (free), `POST /admin/:id/end` (refused 409
  while a listing is live in it). API-tested in qa/tests/api-audit/subscriptions.spec.ts.

## What we take

- `pages/shop-lockers` (the shop's My lockers): the row: the door-plate number at the left, "Locker S-03" with the status pill,
  time left and plan in one muted line, what is in the locker, the actions under it; the same "why it cannot end" sentence.
- `elements/status-pill` (the locker kind), `components/tabs-segmented` (the status filter, SegmentedControl), `components/modal`
  (FormDialog to extend, with `elements/text-input`'s TextField and its error; ConfirmDialog to end), `elements/button`,
  `elements/price` (the plan's price), `components/state-block` (empty, failed), `loading/skeletons`, `theming/palette`,
  `theming/typography`, `theming/spacing-radius-shadow`.
- The admin-only bit: the user's name links to the same page filtered to that user (?userId=), and ?slotId= filters a locker,
  so other admin pages (users, lockers) can link here; "Show everyone" clears it.

## What we deliberately do not take

- Renew-with-charge (a seller's action, from My lockers): admin extends for free instead.
- Admin's old HeroUI tables: the template rows, as in the shop.

## Our states to design

- Loading, failed, empty (no active rental), Active / Expired / Ended / All, scoped to a user or a locker, a row with a live
  listing (End disabled, the sentence), the extend dialog (with a validation error), the end dialog.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

`qa/tests/works/admin/pages-subscriptions.works.spec.ts` (serial, real API and DB): a seller's rental is listed with its locker
and user; the user link scopes the page to that user; Extend refuses 0 days, then adds the days to the DB row with no charge; End
is disabled while a listing is live; on an empty rental End sets it ENDED in the DB and it moves under Ended; non-admins never
reach the page.

## Reference comparison

Read 2026-11-08 (the 21 baselines at 390/768/1440 and `review/current-*.png`) against pages/shop-lockers, the gated page it
reuses: the same row (door plate, "Locker S-03" with the locker status pill, the muted time-and-plan line, what is in it, the
actions under it, the same "why it cannot end" sentence), the template SegmentedControl for the status filter and the
template dialogs. Admin-only: the user's name and email on each row (the name links to that user's rentals), "Show everyone",
Extend in place of Renew (free). Admin's shell (sidebar, top bar) is unchanged around it, on purpose.
