# components/top-up-form

GCash top-up form and receipt

Status: 2 references saved and checked.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-dribbble-simple-top-up.jpg (2400x1721) | https://dribbble.com/shots/9877930-Simple-Top-Up-E-wallet | Dribbble shot 9877930, Simple Top Up E-wallet (yahya Amirudin) | 2026-11-03 | yes, design only: the one shot's own image, three phones on a plain grey ground (My Wallet with a balance card and a history list; Top Up with an amount line "Rp 0" under "Enter Nominal (Min Rp 10,000)", the active balance under it and two rows of quick-amount chips; Checkout with total, fee and total rows over one primary button); no site chrome |
| ref-02-govuk-confirmation-page.png (1920x1220) | https://design-system.service.gov.uk/patterns/confirmation-pages/default/index.html | GOV.UK Design System, Confirmation pages pattern (cropped by selector `main`) | 2026-11-04 | yes, design only: a full-width coloured panel with a short title and "Your reference number" over the code in large bold, then one line, a "What happens next" heading and two plain sentences; no header or footer |

## What the real app needs (measured 2026-11-04: `server/src/routes/wallet.ts`, `manualTopUp` service, `lib/api-client.ts`)

- `GET /api/wallet/payment-options` (auth): `{ mode: "MANUAL", channel, accountName, accountNumber, confirmWindow, minAmount: 100, maxAmount: 10000 }` in pesos.
- `POST /api/wallet/top-up` `{ amount }` **in centavos**, an integer 10000..1000000 (₱100 to ₱10,000); 201 with
  `{ id, checkoutSessionId (the reference, "UT-" + 6 chars), amount (pesos), status: "AWAITING_CONFIRMATION",
  instructions: { amount, channel, accountName, accountNumber, confirmWindow, reference... } }`. Refusals: 400 validation
  (`errors.amount`), 409 when 3 requests already wait, 503 when no payment account is configured.
- Only an admin's approval credits the wallet; the form never says "paid" or "added". The user sends the money by GCash
  with the reference in the note, then waits.
- Today's page: tabs with an amount field and a result block, drawn by hand.

## What we take

- ref-01 (Simple Top Up): **one amount line with the currency in front and the limits under it, then quick-amount
  chips, then one primary action.** Ours: a large amount field (`₱` prefix, `inputMode=decimal`), the hint "₱100 to
  ₱10,000" read from `payment-options`, chips for the whole-peso presets inside those limits (100, 200, 500, 1,000,
  2,000, 5,000) that fill the field, and one primary action "Get payment steps". Its checkout screen's rows (amount, fee,
  total) become the summary under the figure: the amount, "Service fee ₱0.00" is NOT shown (there is none on top-ups).
- ref-02 (GOV.UK confirmation): **the reference is the headline of the result.** Ours: after the request, a panel with
  "Send ₱500.00 by GCash" and "Put this reference in the note" over the code in the locker-code type (`code-display`),
  a Copy action; then "What happens next": the account name and number to pay, the confirm window from the API, and
  "Your balance changes when an admin approves it" in plain words.

## What we deliberately do not take

- ref-01: the card carousel, the promo-code row, the history list on the form (the ledger is its own section), the
  orange brand colour and the phone mock-up.
- ref-02: the full-bleed green panel and the page furniture around it ("What did you think of this service").
- Never: the words "paid", "added" or "credited" before an admin approves; never a button that implies a payment
  provider (there is none, `docs/decisions/manual-money-only.md`).

## Our states to design

- **Entry:** empty, a chip chosen, a typed amount, below the minimum, above the maximum, a decimal that is not whole
  centavos, **sending** (action busy, field off), refused by the API (409 three waiting, 503 not configured, 400, offline)
  as the form-layout error summary with the API's own reason.
- **Receipt (after 201):** reference, amount, account, confirm window, Copy (copied state announced), a link back to
  the wallet whose "Waiting for approval" row now shows it.
- Widths: 390 (chips wrap, action full width), 768 and 1440 (field and chips left, summary right).

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On the harness's live cell (`?live=topup`), a throwaway buyer against the real API and DB:
1. **A valid amount creates a real request:** submitting ₱500 sends centavos 50000 and the row exists
   (`GET /api/wallet/payments` has it, `pending`, amount 500, the receipt's reference equals its `checkoutSessionId`);
   the balance has not changed.
2. **Chips fill the field** and the field's value is what is sent; the limits come from `payment-options`.
3. **Validation before sending:** below ₱100, above ₱10,000 and a non-numeric entry are refused in the page with the
   error summary and no request is made (route counted).
4. **The API's refusals are shown as written:** a fourth request while three wait shows the 409 message and creates no
   row; a forced 503 shows its message; offline shows "offline", nothing was created.
5. **Receipt:** Copy puts the reference on the clipboard and announces it; approving through the real admin route
   raises the balance by exactly the amount, and only then.

## Reference comparison (read 2026-11-04: review/side-by-side-ref-01-*.png, ref-02-*.png)

- **ref-01 (Simple Top Up): matches the intent.** One amount line with the peso sign attached in front and the limits
  (read from `payment-options`) under the label, a row of quick-amount chips that fill the field (the chip shows pressed
  only while the field equals it), and one primary action. The checkout screen's rows became the summary beside the
  form (stacked under it at 390): the figure to send, the account, the approval note. Deliberately different: no card
  carousel, promo row, history list or orange brand; the figure is only shown once the amount is valid, otherwise "₱ —".
- **ref-02 (GOV.UK confirmation): matches the intent.** The reference is the headline of the result: a panel with the
  title ("Send ₱500.00 by GCash"), "Put this reference in the note", the reference in the locker-code type, Copy, then
  "What happens next" in plain rows and sentences. Deliberately different: a paper-toned panel with a border, not the
  full-bleed green; no feedback link; and it never says "paid" or "added" (only an admin's approval changes the balance).
- Seen in the captures: errors read as the form-layout summary plus the field's own message; refusals (409, 503, offline)
  show the API's wording in the summary with the form kept, so the user can retry; the sending state turns the field and
  chips off and the action busy.

## Evidence (2026-11-04)

- Works: `qa/tests/works/shop/components-top-up-form.works.spec.ts` 5/5 against the real API and DB (centavos sent and the
  pending row exists with the receipt's reference; chips; five refused entries with zero requests; 409 text equals the
  API's, forced 503, offline, nothing created; Copy reads back from the clipboard, approve raises the balance by exactly
  ₱200).
- Visual: harness `/harness/components/top-up-form`, 12 frames at 390, 768 and 1440 plus reduced motion; baselines read.
