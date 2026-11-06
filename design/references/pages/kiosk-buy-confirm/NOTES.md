# pages/kiosk-buy-confirm

/buy/confirm?itemId= (app/(rebuilt)/buy/confirm, `components/buy-confirm/`)

Status: built from the gated template and kiosk items in gate.json `reuses` (owner ruling 2026-11-04, one overall template); no
reference images of its own. The template items carry their own checked references (components/receipt-summary's rows that add
up, components/stepper, components/order-timeline, elements/price, elements/button).

## What the real app has

- Today (`review/before-1080x1920.png`, 2026-11-06): the mascot and a "Checkout" eyebrow over "Confirm Purchase", one card
  (thumbnail, locker slot, fee, a big Total rounded to the peso, the wallet after, a "held up to 24 hours" note), step chips,
  and Cancel / Confirm at the foot.
- Real data: `GET /api/items/:id` (title, condition, category, `slotId`, `displayPrice`), the signed-in buyer's
  `walletBalance`, `POST /api/orders {itemId}` (HELD order with `slotId` and `personalCode`; 4xx with a message when refused).

## What we take

- `components/screen-header` and `components/stepper`: the flow header, step 3 "Pay", Back to the item, Sign out.
- `components/receipt-summary` and `elements/price` (`formatPeso`, always the centavos): the wallet as a ledger that adds up
  (now, minus this item with the fee included, after), the after line tinted positive or caution and said in words.
- `components/order-timeline`: "what happens next" as three numbered lines (the code, Open locker only on a press, the 24-hour
  hold and refund).
- `elements/button`: one Pay button that names the amount, and a quiet Back; `sprites/icon-set` with `theming/iconography`
  (locker, error glyphs).
- `theming/palette`, `theming/typography`, `theming/spacing-radius-shadow`, `theming/imagery` (item frame, "no photo" plate);
  `motion/screen-transitions`: confirm arrives forward from the item, Sign out to /welcome is `reset`.

## What we deliberately do not take

- Today's mascot and eyebrow, the centred narrow card, the price rounded to the peso, Cancel / Confirm as twin buttons ("Confirm"
  never said what it did). No tip, promo or payment-method choice: money moves only from the wallet.

## Our states to design

- Signed out: nothing drawn, sent to /buy/login. Loading: header real, two bones.
- Populated: item row, ledger, what happens next, "Pay ₱X". Short wallet: Pay disabled, "Not enough in your wallet".
- Paying: "Paying…", disabled. Refused (409 and the like): the API's reason + "Nothing was taken from your wallet.", still here.
- Gone (sold or withdrawn) and error (Try again). Reduced motion: nothing moves beyond the screen transition.

## Works check (CLAUDE.md §1.2)

`qa/tests/works/kiosk/pages-buy-confirm.works.spec.ts` against the local API and DB (serial: it creates listings), 6/6:
1. Signed out goes to /buy/login.
2. The ledger: DB wallet now, the API's displayPrice, after = now - price; the locker is the item's.
3. Pay creates the real order: the wallet falls by exactly displayPrice, the order in the DB is HELD for this item, and the
   next screen carries a 6-character code and the slot.
4. A short wallet: Pay disabled, balance unchanged.
5. An item someone else bought: "This item is not available", balance unchanged.
6. The order POST answering 409: the reason and "Nothing was taken", still on /buy/confirm, balance unchanged.

## Rebuilt, not restyled (CLAUDE.md §1.2)

- Before: `review/before-1080x1920.png`.
- Layout change: from a centred card of rows under a mascot, with twin Cancel / Confirm buttons, to the flow's task header, the
  item in one row, a wallet ledger, a numbered "what happens next", and Pay (naming the amount) pinned at the foot over a quiet Back.
- New content: the wallet now / minus / after ledger in words, the "what happens next" steps, the refusal state that says nothing
  was taken, the step header with Sign out; Pay shows the exact amount.
- Evidence: `review/before-after-1080x1920.png` side by side, read, verdict below.

## Reference comparison

Verdict (2026-11-07, `review/before-after-1080x1920.png` and the populated and refused baselines read): the mascot card becomes a
task screen where the three lines that decide the purchase (what you have, what it costs, what you will have) sit together and
the button repeats the cost. It deliberately differs from a store checkout in having no payment-method, promo or tip rows.
