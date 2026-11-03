# components/wallet-balance

Balance card + top-up entry

Status: 3 references saved and checked; NOTES written; to build after state-block's gate.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-dribbble-wallet-balance-a.png (2400x1800) | https://dribbble.com/shots/25581871-Wallet-Balance | Dribbble shot 25581871, "Wallet Balance" | 2026-11-04 | yes, design only: the one shot's own image: a "Wallet balance" tile with a blue dot and the figure large, under stacked rows that each carry a status dot and a word (green "Paid", amber "Pending Payment") and an amount; a pale frame, no site chrome |
| ref-02-dribbble-financial-app.png (2400x1800) | https://dribbble.com/shots/24504531-Financial-mobile-app | Dribbble shot 24504531, "Financial mobile app" | 2026-11-04 | yes, design only: three phone screens on a plain ground; the left one a "Total balance" label over a very large figure with the cents lighter; the right one a currency balance with a row of four icon actions under it (Add, Send, Withdrawal, Other) each with a word under it, then a transactions list |
| ref-03-dribbble-banking-home.png (1600x1200) | https://dribbble.com/shots/6803518-Banking-App-Home-Insights | Dribbble shot 6803518, "Banking App Home / Insights" | 2026-11-04 | yes, design only: two phone screens on a plain ground; the left a coloured hero with "Your Balance" small over a very large figure, a list under it, and one round add action in the centre of the bottom bar |

Ruled out while choosing (2026-11-04): "Digital Wallet App - Top Up" (a phone-number airtime top-up
with contacts: no balance card; its amount chips belong to `top-up-form`), "Personal wallet details
page" (an investment app: funds and managers around a small balance), "N-Bank" (a tilted mock-up
that cannot be read at its angle), the Dribbble tag pages (galleries, never saved), and the
design-system pages searched (Dubai's credit-card component draws a card; no add-money pattern).

## What the real app needs (measured 2026-11-04: `app/(main)/wallet/page.tsx`, `lib/api-client.ts`, the API)

- Today the wallet's balance is one card: "Available balance" over `peso(balance)` from
  `user.walletBalance`, with the top-up and cashout tabs in a separate card below it, and a burst
  animation after a top-up lands.
- The real money picture has **three parts**, all served: the **available balance**
  (`GET /api/wallet/balance`, `{ balance }`), **top-ups waiting for an admin** (`GET /api/wallet/payments`,
  rows with `status: "pending"`; top-ups are approved by an admin, not instantly: manual-money-only)
  and **money on hold** (purchases in `GET /api/orders/my/purchases` with status `HELD`: paid, the item
  not yet picked up). None of the last two is shown to the buyer today.
- Entry points the card must offer: **Top up** (to the top-up form) and **Cash out** (to the cashout
  form); cash out is only useful with a balance, so it is disabled at ₱0 and says why.
- The shop rule on money copy: show the fee and the amounts the API gives, never a promise ("held
  until you pick up", not "protected").

## What we take

- ref-02 (Financial mobile app): **the balance is the biggest thing on the card, its cents lighter, and
  the actions sit directly under it as a row of labelled actions.** Ours: the figure in the display
  size with the centavos in `paper-11`, a label above ("Available to spend"), then a row of two actions
  (Top up as the primary button, Cash out as the outline one) with a word each, not glyph-only.
- ref-03 (Banking home): **the label small above, the figure very large, nothing else competing.** Ours:
  the label-over-figure order and the card's generous padding; the figure is the first thing read on
  the wallet page at every width. On a phone the actions are full width under the figure (a row of
  two halves), from 768 they sit to the right of the figure on the same line.
- ref-01 (Wallet Balance widget): **what is not yet spendable sits beside the balance as small status
  rows: a dot, a word and an amount.** Ours: two rows under the figure, only when they apply:
  "Waiting for approval ₱500 (1 top-up)" (amber dot, the shop's status-pill language) and "On hold for
  pickup ₱162 (1 order)" (hourglass glyph, paper tone). Each row links to where it is explained
  (the top-ups list, the order).

## What we deliberately do not take

- ref-02: the currency flag, the four-action row with a mystery "Other", and glyph-only labels; the
  transactions list under it (the ledger is its own section).
- ref-03: the blue hero, the pattern behind it, the decorative blobs, the chart; its bottom-bar add
  button (the shop's nav is its own item).
- ref-01: the gradient outline, the stack-of-cards depth and Pending shown beside "Paid" (our rows
  are not a statement); dollars with a dot as the thousands mark (ours is `₱1,250.00`).
- Never: a balance that looks spendable when it is on hold. The big figure is only what can be spent.

## Our states to design

- **Balance only** (nothing waiting, nothing held), a **balance of ₱0** (Cash out disabled with its
  reason, Top up the only action), a **large balance** (₱1,250,000.00 stays on one line at 390).
- **With a waiting top-up**, **with money on hold**, **with both**; plural and singular ("1 top-up",
  "2 top-ups").
- **Loading** (the figure's place held, not a ₱0 that later changes), **failed** (the balance did
  not load: the state block's error variant inside the card, never ₱0).
- **A top-up just landed**: the figure ticks to its new value over 400 ms, once, no confetti (the old
  burst is dropped); none under `prefers-reduced-motion`.
- Widths: 390 (figure over stacked full-width actions), 768 and 1440 (figure left, actions right).

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On the harness's live cell (`/harness/components/wallet-balance?live=wallet`), the signed-in account's
real wallet, as throwaway accounts funded through the real admin path:
1. **The figure is the API's number**: a new account shows ₱0.00 with Cash out disabled and its reason;
   after an admin approves a real top-up (`POST /api/wallet/top-up` then the admin approve route) the
   card, after its refresh, shows exactly `GET /api/wallet/balance` and the users row.
2. **Waiting top-up is told apart from balance**: a top-up requested but not yet approved adds a
   "Waiting for approval" row with its amount from `GET /api/wallet/payments`, and the big figure
   does not change; approving it removes the row and raises the figure by that amount.
3. **Money on hold is read from orders**: after the account buys an item (`POST /api/orders`) the
   figure drops by the price, and an "On hold for pickup" row shows that price and "1 order".
4. **The actions go where they say**: Top up is a link to the top-up form's route and Cash out to the
   cashout route (real hrefs, pressing navigates); at ₱0 Cash out is `aria-disabled` and not a link.
5. **A failed read is never ₱0**: with `GET /api/wallet/balance` forced to 500 the card shows the
   state block's error variant with the API's reason and a Retry that, with the route removed, shows
   the real figure; the figure is never drawn as ₱0.00 while it failed.

## Reference comparison (read 2026-11-04; review/side-by-side-ref-0*.png)

- **ref-02 (Financial app), matches:** the figure is the largest thing, its centavos lighter and a
  small label above; the actions sit with it as labelled buttons (a full-width pair at 390, to the
  right of the figure from 768). Differs on purpose: two actions, not four plus a mystery "Other";
  no flag, no transactions list; Cash out is off at ₱0 with its reason in words.
- **ref-03 (Banking home), matches:** label small over a very large figure with nothing competing,
  generous padding. Differs on purpose: no blue hero, pattern, blobs or chart; one paper surface.
- **ref-01 (Wallet Balance widget), matches:** not-yet-spendable money as small rows of a mark, a
  word and an amount under the figure (amber dot for a waiting top-up, hourglass for a hold).
  Differs on purpose: no gradient outline or card stack; rows appear only when they apply and link
  to where they are explained; pesos with a decimal point.
- Beyond the references: loading holds the figure's place (never ₱0) and a failed read is the state
  block's error or offline variant inside the card, with Try again.
- Works: 5/5 (`qa/tests/works/shop/components-wallet-balance.works.spec.ts`). Visual: 6 baselines
  (390/768/1440 plus reduced-motion twins) read.
