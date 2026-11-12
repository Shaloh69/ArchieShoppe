# pages/admin-order-id

NEW /orders/[id]: everything an admin reads about one order on one screen (Phase 5E E11.7b). The orders list links each order here.

Status: a NEW admin page built from the template (CLAUDE.md §1 rule 2a), gate.json `reuses`; no reference images of its own.

## What the real app has

- `GET /api/orders/admin/:id/detail` (new, additive, admin only; 404 unknown): the order with both people, the item, the locker, the
  money and the clock, the order's audit events, its refund, its problem reports and the number of locker openings. It never carries
  the pickup or the seller code (asserted in qa/tests/api-audit/orders-admin-detail.spec.ts).

## What we take

- `pages/admin-refund-id` (gated) and `pages/admin-stock` (gated): the head with the status pill, the raised blocks, the quiet facts.
- `components/event-timeline` (the order's events as the history), `elements/status-pill`, `elements/button`, `elements/price`,
  `components/state-block`, `loading/skeletons`, `theming/palette`, `theming/typography`, `theming/spacing-radius-shadow`.

## What we deliberately do not take

- Actions (complete, refund, penalise): those stay on their own pages (the return review, penalties, problem reports); this page links to them.
- The pickup and seller codes: never shown to an admin here.

## Our states to design

- Ready (with and without a refund, with problem reports), loading, failed, not found.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

`qa/tests/works/admin/pages-order-id.works.spec.ts` (real API and DB): an order opens from the list; the page shows the item, the
amount paid, both people, the real events, the refund (and its link to the return review) and the problem report; neither code is
anywhere on the page; an unknown order says so; non-admins never reach it.

## Reference comparison

Read 2026-11-13 (baselines at 390/768/1440) against pages/admin-refund-id and pages/admin-stock: the same head with the status pill, raised blocks, the order's history in the refund review's own timeline. Deliberately different: a facts grid (paid, locker, placed, pick-up clock, openings) leads, since an order has no photos to compare. Admin's shell unchanged.
