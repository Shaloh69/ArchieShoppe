# pages/admin-orders

NEW /orders: every order, found by buyer, seller, item or order number, by status and by the day it was bought (Phase 5E
E11.7a; phases/PHASE-5E-marketplace-features.md E11.7).

Status: a NEW admin page built from the template (CLAUDE.md §1 rule 2a), gate.json `reuses`; no reference images of its own.
Admin's shell around it is its existing look, unchanged; the sidebar's Marketplace group gains "Orders" last.

## What the real app has

- `GET /api/orders/admin/all?page&limit&status&q&from&to` → `{ total, page, limit, orders, counts }`. `q`, `from`, `to` and
  `counts` (every status under the same search and dates) are additive in E11.7a; an unknown status is now a 400 (it reached
  Prisma and failed with a 500); limit at most 100. API-tested in qa/tests/api-audit/orders-admin-list.spec.ts.
- Each row carries the buyer's `personalCode` (an existing contract, CLAUDE.md §2: no field removed). **This page never renders
  it**; the works spec asserts neither real order's code is anywhere in the page's HTML.

## What we take

- `pages/admin-subscriptions` and `pages/admin-penalties` (gated): the head, the raised rows with a square plate at the left
  (here the locker the order waits in, the same "Locker / n" plate), the muted meta line, "Clear" in the scope line.
- `components/filter-bar` + `elements/chip-badge`: the status row is the template's chip group (scrolls sideways on a phone) with
  the count after each label, from the API's `counts`; "All" totals them.
- `elements/text-input` (SearchField with its clear button, two date TextFields with the error on the first), `elements/button`
  (Find, Newer / Older), `elements/status-pill` (order kind), `elements/price`, `components/state-block` (empty, no match,
  failed), `loading/skeletons`, `theming/palette`, `theming/typography`, `theming/spacing-radius-shadow`.

## What we deliberately do not take

- No table: the admin's other NEW pages are rows, and a six-column table does not fit 390.
- No live search on every keystroke: Find (or Enter) runs it, so a half-typed email does not fire six requests.
- No link to an order page yet: /orders/[id] is E11.7b; the buyer and seller names open them on /users.

## Our states to design

- All orders (status chips with counts), a status picked with a search (scope line + Clear), no orders yet, nothing matches,
  dates the wrong way round (refused on the page, nothing sent), loading, failed; paging "1–20 of N" with Newer / Older.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

`qa/tests/works/admin/pages-orders.works.spec.ts` (real API and DB): two real orders found by the item, the buyer's email and the
order number; the HELD chip shows the API's count; completing one (real endpoint) moves it from Ready for pickup to Completed on
the page and in the DB; the date range (today finds them, tomorrow does not, the wrong way round is refused before anything is
sent); Clear; the pickup codes are nowhere in the HTML; without an admin session the page sends you to log in.

## Reference comparison

Read 2026-11-11 (review/current-* on the dev DB, 291 real orders, and the 42 frozen baselines) against pages/admin-subscriptions
and pages/admin-penalties: the same head, the same raised rows with the square "Locker / n" plate at the left and the muted meta
line; the status row is the template chip group with each count from the API (scrolls sideways at 390); search, two dates and
Find share one row from 768 and stack at 390; paging "1–20 of 291" with Newer / Older. Deliberately different: no amount plate
(the amount leads the meta line, an order's locker matters more than a rental's price), and the date error is a line under the
row rather than the field's own error (the field's error lifted its label out of line at 768). Admin's shell unchanged; the
Marketplace group (Orders last) sits below the fold of the sidebar's scrolling middle, as for every E8 page.

Found by the works spec and fixed before the gate: the template's TextField is required unless `optional`, so an empty date
blocked Find; Find rebuilt the URL from the render's params and undid an "All" click made just before it.
