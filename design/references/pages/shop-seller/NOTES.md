# pages/shop-seller

NEW /seller: the Seller dashboard (2026-11-14, owner: "add to the seller the whole view of the admin but only about their items
and locker"). The admin's views, scoped by the API to the signed-in seller: overview (earned per month, items by status, sales
so far), their rented lockers with days left and what is inside plus recent openings, their sales, and returns and issues
(return requests, penalties, reports about them or their items).

Status: a NEW shop page built from the gated template (CLAUDE.md §1 rule 2a), gate.json `reuses`; no reference images of its own.
It is drawn like My lockers (pages/shop-lockers) with My listings' tabs.

## What the real app has

- `GET /api/seller/dashboard` (new, additive, authenticated): everything filtered by the caller's id. Totals, six months of
  SELLER_PAYOUT earnings, the caller's locker rentals (plan, days left, live items), the 20 latest openings on those lockers or
  items, their 20 latest sales (buyer first name only; the amount is the item price the seller gets, not the buyer's fee-inclusive
  total), return requests on their sales, penalties, and open reports about them or their items.
- Never returned: pickup codes, seller codes, emails, wallet balances.

## What we take

- `pages/shop-lockers` (gated): head, stat strip, raised rows with a plate at the left (the locker number), past blocks under headings.
- `pages/shop-listings` and `pages/shop-penalties` (gated): the same page frame; penalties' dated rows with an amount and a pill at the end.
- `components/tabs-segmented` (gated): the tab row with counts. `components/nav` (the dashboard lives under Listings).
- `elements/status-pill` (order seller view, refund, penalty, locker), `elements/button` (the secondary List an item), `elements/price`,
  `components/state-block`, `loading/skeletons`.
- `theming/palette` (the earnings bar uses the accent, the rest paper tones), `theming/typography`, `theming/spacing-radius-shadow`,
  `theming/iconography`.
- A plain bar row for the earnings (no chart library in the shop; the admin's Recharts is for admin only).

## What we deliberately do not take

- Admin actions (refund decisions, waive, hide): the seller sees and answers, never decides. Answering a return stays on My sales.
- Other people's data: a buyer is a first name; a report shows only that it exists and its status, not who made it or what it said.

## Our states to design

- Signed out, loading, failed, no locker, no sales, populated (each tab), returns and issues (empty / with rows).

## Works check (CLAUDE.md §1.2)

`qa/tests/works/shop/pages-seller.works.spec.ts` (real API and DB): a seller with a sale sees the sale, the payout waiting
(= the item price in the DB, not the buyer's total) and their locker; a different user's dashboard shows none of it; signed out shows
the log-in block. API: `qa/tests/api-audit/seller-dashboard.spec.ts` (401, scoping, no codes).

## Reference comparison

Read 2026-11-14 (baselines at 390/768/1440, overview and returns opened at 1440 and 390) against pages/shop-lockers and
pages/shop-listings (the gated siblings it reuses): the same page frame (nav, head with a one-line purpose and one secondary
button, stat strip of raised cards, then a hugging tab row with count badges), the same raised cards and rows, the same
status pills and peso formatting. What deliberately differs: the stat strip has four numbers (2 per row on a phone), the
overview has a six-month bar row drawn in the accent on paper tones (no chart library in the shop), and the facts cards use a
definition grid instead of rows. On a phone the tab row scrolls inside itself and the selected tab is kept in view.

## Rebuilt, not restyled

Not applicable: /seller is a NEW page (no earlier layout to replace). My listings gained a Dashboard button beside Sell an item
(its 390 baselines were updated and read: the header wraps to two buttons; 768 and 1440 are unchanged).
