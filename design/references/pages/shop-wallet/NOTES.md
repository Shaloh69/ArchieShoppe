# pages/shop-wallet

/wallet

Status: built from references already on disk (owner, 2026-11-05: "use whatever Reference we already have"): `pages/shop-home/`
(ref-01 Carousell: a plain account area with one balance figure and simple lists; ref-02 Depop: a balance card with a clear
primary action) plus the gated template items in gate.json `reuses` (wallet-balance, top-up-form, cashout-form, tabs-segmented,
status-pill, state-block, topup-success). No separate references.

## What the real app has

- Today (`review/before-*.png`): a gradient balance card, a top-up block, a cash-out form with a history table, a ledger table with
  unsigned amounts and coloured chips.
- API: `GET /api/wallet/balance`, `/transactions`, `/payments` (top-up requests), `/cashouts`, `/payment-options`, `POST /api/wallet/top-up`
  and `/cashout`; held purchases from `GET /api/orders/my/purchases`.

## What we take

- Carousell: the balance first, lists under it. Depop: the card's primary actions.
  admin's action.
- `pages/shop-home`: the page frame (the new shop nav, the paper background, the section rhythm).
- `components/wallet-balance`: the balance card.
- `components/top-up-form`: the Top up tab.
- `components/cashout-form`: the Cash out tab.
- `components/tabs-segmented`: the tabs with their counts.
- `elements/status-pill`: the status of each row.
- `components/state-block`: the empty, error and not-found states.
- `motion/topup-success`: the credited-balance moment when a top-up is approved.

## What we deliberately do not take

- card/saved-payment management, rewards (nothing in the product); the money rule stays visible: money moves only by an

## Our states to design
Loading (skeletons); signed out (log-in gate); balance failed (Try again); Activity empty / populated / failed; Top up tab (form, the
requests with their status, waiting then approved moment); Cash out tab (form, requests with status).

## Works check (CLAUDE.md §1.2)

`qa/tests/works/shop/pages-wallet.works.spec.ts` 5/5 against the real API and DB: the log-in gate; the balance and a "+" top-up row
are the API's; a top-up request is a pending row that leaves the balance alone and, once an admin approves it, the page says so
and the balance rises; a cash-out request is a row in the DB and lowers the balance; the tab is the URL.

## Rebuilt, not restyled (CLAUDE.md §1.2)

- Before: `review/before-390x844.png`, `before-768x1024.png`, `before-1440x900.png`.
- Layout change: from stacked cards and two tables to the balance card, then three tabs (Activity, Top up, Cash out) on one page,
  each with its form or ledger and the requests it made; `/wallet/top-up` and `/wallet/cashout` redirect to the tabs.
- New content: signed ledger amounts in plain words ("Top-up approved +", "Locker rental -"); the balance card's "waiting" and
  "on hold" rows from real top-up requests and held purchases; the live "waiting for an admin" then "credited" moment; the
  top-up request history with each request's status.
- Evidence: `review/before-after-<viewport>.png` side by side, read, verdict below.

## Reference comparison

Verdict (2026-11-06, `review/before-after-*.png`, `current-*.png` and the signed-in baselines in
`design/baselines/redesign/shop/pages-wallet.visual.spec.ts/` read at 390 / 768 / 1440, frozen from the seeded history
account): follows the shop-home refs' intent. compare runs signed out, so its "after" is the log-in gate; the old page drew
₱0.00 and "Couldn't load top-up options" to anyone, i.e. a balance that never loaded shown as zero. Signed in: the gated
balance card (Top up / Cash out on it), then Activity / Top up / Cash out tabs; Activity is the signed ledger, Top up is the
GCash form with the steps and "Your top-up requests", Cash out the same for cash-outs. Building it found and fixed three bugs:
debits drawn with two minus signs, the balance card's figure running under its buttons in a narrow column (and overflowing
its own harness at 768), and an approval landing between two polls never showing its moment. Route switched 2026-11-06
(`app/(rebuilt)/wallet`; `/wallet/top-up` and `/wallet/cashout` redirect to the tabs); old entry re-baselined.

## Phase 5E E11.2 (2026-11-10): the reason on a refused request

A rejected top-up (with no rejected proof, which explains itself) and a denied cash-out show "Reason: ..." with the admin's note
under the row, wrapping like the proof line. Proven by the works spec; the frozen fixtures carry no refused rows with notes, so
no baseline moved.
