# pages/shop-lockers

NEW /lockers: My lockers, every locker the user rents (Phase 5E E2.3; docs/decisions/locker-subscriptions.md).

Status: a NEW shop page built from the gated template (owner 2026-11-04 one overall template; CLAUDE.md §1 rule 2a), gate.json
`reuses`; no reference images of its own. It is the sibling of My listings (pages/shop-listings) and is drawn the same way.

## What the real app has

- `GET /api/subscriptions/mine`: each rental with its slot, plan, startsAt/endsAt, status (ACTIVE/EXPIRED/ENDED), daysLeft and
  the listing still in the locker. `POST /api/subscriptions {planId}` rents one (the plan charged from the wallet),
  `POST /:id/renew` (charged again), `POST /:id/end` (no refund; refused while a listing is live in it).
- `GET /api/lockers/plans`: the plans and prices (the sell form's).
- The sell form takes `lockerSubscriptionId` (and `replaceItemId`) to list in a rented locker at no charge (E2.3 sell form).

## What we take

- `pages/shop-listings` (gated): the page's structure: the head with its title, one-line purpose and the main action at the right
  (Rent a locker where My listings has Sell an item), the three-number stat strip, raised rows with a square at the left
  (the locker's number on a door plate where a listing has its photo), the actions under the row's text, the empty state with
  the main action.
- `elements/status-pill` (new `locker` kind: Rented / Expired / Ended, icon + words), `elements/button` (primary, secondary,
  ghost, the ButtonLink), `elements/price` (formatPeso for every amount, from the API's plan price),
  `elements/checkbox-radio-switch` (the plan cards, the same RadioGroup the sell form uses), `components/modal` (ConfirmDialog
  for renew and end, FormDialog for renting), `components/toast`, `components/state-block` (signed out, empty, failed),
  `loading/skeletons` (ListSkeleton), `elements/code-display` (formatDeadline for dates), `components/nav`,
  `theming/palette`, `theming/typography`, `theming/spacing-radius-shadow`, `theming/iconography`.

## What we deliberately do not take

- My listings' tabs and search: a user rents a handful of lockers at most; active ones first, then "Past rentals".
- Any refund wording on ending: ending refunds nothing (the API's rule); the dialog says so.

## Our states to design

- Signed out, loading, failed, empty (no locker rented), rented lockers (empty / holding a draft, a listing for sale, a sold
  one awaiting pickup), past rentals (expired, ended), the rent dialog (plans, a missing choice), the renew and end dialogs.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

`qa/tests/works/shop/pages-lockers.works.spec.ts` (serial, real API and DB): rent a locker from the dialog → the row appears,
the wallet is down by the plan price once, the DB has one ACTIVE subscription; renew → charged once more, the end date moves by
the plan's days; "List an item here" opens the sell form on that locker; end → refused while a listing is live (button disabled),
allowed when empty → moves to Past rentals, nothing charged; signed out shows the log-in block.

## Reference comparison

Read 2026-11-08 (the baselines at 390/768/1440 and `review/current-*.png`) against pages/shop-listings, the gated sibling it
reuses: the same head (title, one-line purpose, the main action at the right, stacked on a phone), the same three-number stat
strip (one column under 480 px), the same raised rows with a square at the left (the locker's number on a door plate where a
listing has its photo), actions under the text, the same state blocks and skeleton. New, from the template: the `locker` status
pill (Rented / Expired / Ended), the plan cards inside the template FormDialog (the sell form's RadioGroup), ConfirmDialogs for
renew and end with the money said in words. The nav's wallet shows the seeded sales account's real balance (stable: nothing in
the suites changes that account's money).
