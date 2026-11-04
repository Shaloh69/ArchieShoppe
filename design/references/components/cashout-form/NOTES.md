# components/cashout-form

Cashout request form and the request-received panel

Status: 2 references saved and checked.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-dribbble-outpay-withdraw.png (1504x1128) | https://dribbble.com/shots/15012464-Outpay-Withdraw-Money-Screens | Dribbble shot 15012464, Outpay Withdraw Money Screens (Christian Ilchev) | 2026-11-04 | yes, design only: the one shot's own image, three phones on a plain blue ground (Withdraw Money with a large "Amount $0.00", "$458.78 AVAILABLE BALANCE", a "Withdraw Money To" list with one selectable account card and a disabled Confirm Withdraw; the same with $70.00 and the card chosen, the action live; a success screen); no site chrome |
| ref-02-dribbble-funds-received.png (1600x1200) | https://dribbble.com/shots/5789187-Payment-App-Funds-Received | Dribbble shot 5789187, Payment App Funds Received (Nico Bryan) | 2026-11-04 | yes, design only: the one shot's own image, one phone on a plain green ground: a coloured head with the title, "From ..." and the figure large, then label/value rows (deposited, location, account type, account number, source name and id); no site chrome |

## What the real app needs (measured 2026-11-04: `server/src/services/cashoutService.ts`, `routes/wallet.ts`, `lib/api-client.ts`)

- `POST /api/wallet/cashout` (auth) `{ amount (pesos, number 100..50000), method: GCASH | MAYA | BANK,
  accountNumber (5..50 chars), accountName (2..100 chars) }`; **201 `{ request }`** (`id`, `amount`, `method`,
  `accountNumber`, `accountName`, `status: "PENDING"`, `requestedAt`). 400 `{ message: "Validation error", errors }`;
  **400 "Insufficient wallet balance"** (the check and the debit are one conditional write).
- **The wallet is debited at once**, the money is held, and a person sends it later: an admin approves in `/cashouts`
  (status PAID, sent by hand) or denies it (the amount returns to the wallet). So the form never says "sent",
  "paid" or "withdrawn", and it says plainly that the amount has left the balance and returns if it is denied.
- `GET /api/wallet/balance` gives the available balance; there is no separate "limits" route, so the limits (100, 50,000)
  live in the component, as in the server's schema.

## What we take

- ref-01 (Outpay Withdraw Money): **the amount is the hero of the screen, the available balance sits right under it, the
  destination is a choice of cards, and one action stays off until the form can be sent.** Ours: a large amount field
  (`₱` prefix) with "Available ₱X" and the limits in its hint, a "Send it to" group of three cards (GCash, Maya, Bank) as
  the gated radio cards, then the account number and the name on the account, then one primary action "Request cash-out".
  A "Cash out all" chip fills the field with the most that is allowed (the lesser of the balance and 50,000).
- ref-02 (Funds Received): **a head with the title and the figure large, then plain label/value rows.** Ours, after the 201: a
  panel headed "Cash-out requested" with the figure, then rows (Method, Account number, Name on the account, Status
  "Waiting for an admin to send it", Request ID) and what happens next in two sentences.

## What we deliberately do not take

- ref-01: the saved-beneficiary list and "Add Beneficiary" (the API has none; the account is typed each time), the
  statement e-mail/download step, the blue brand colour, the phone frame, the "Withdraw Successful!" wording (nothing
  has been sent).
- ref-02: the green wave head, the "+" sign and "Funds Received" wording (nothing has been received or sent yet), the kebab
  menu and the back arrow furniture.
- Never: "sent", "paid", "withdrawn", "successful" before an admin acts; no payment provider; no fee shown (there is none).

## Our states to design

- **Entry:** empty; method chosen; typed amount; "Cash out all"; refused before sending (amount empty, not a number, more
  than two decimals, below ₱100, above ₱50,000, above the balance, no method, account number under 5 characters, name under
  2) as the form-layout error summary with each field's own message; **sending** (fields off, action busy); refused by the
  API (400 Insufficient wallet balance, 400 validation, offline) in the summary with the form kept; **nothing to cash out**
  (balance under ₱100: the form stays, the action off, a sentence says why).
- **Received (after 201):** head with the figure, rows, new balance, the next steps, links back to the wallet and
  "Request another".
- Widths: 390 (one column, action full width), 768 and 1440 (form left, the summary card right: the amount, the balance after, the note).

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On the harness's live cell (`?live=cashout`), a throwaway buyer funded through the real admin approve route:
1. **A valid request creates a real row and debits at once:** submitting ₱300 by GCash sends `{ amount: 300, method:
   "GCASH", accountNumber, accountName }`; `GET /api/wallet/cashouts` has it `PENDING` with those values, the balance fell by
   exactly 300, and the panel shows the request id and the new balance.
2. **Method cards and "Cash out all":** each method is selectable, the chosen method is what is sent (a BANK request exists
   with method BANK); "Cash out all" fills the field with the balance (or 50,000) and the request empties the wallet to 0.
3. **Validation before sending:** every refusal in the list above is shown in the page with no request made (route counted).
4. **The API's refusals are shown as written and change nothing:** a stale balance (the page's balance forced high) lets
   the real API answer 400 "Insufficient wallet balance", shown verbatim, no row, balance unchanged; offline shows "offline",
   nothing created.
5. **Admin outcomes:** approving through the real admin route marks it PAID and the balance stays down; denying a second
   request returns its amount, and only then.

## Reference comparison (read 2026-11-05: review/side-by-side-ref-01-*.png, ref-02-*.png, read from crops of review/current-390x844.png and current-1440x900.png because the harness is one tall page)

- **ref-01 (Outpay Withdraw Money): matches the intent.** The amount is the first and largest thing (the `₱` field with
  "Available ₱2,500.00" and the limits directly under its label), the destination is a choice of cards with the chosen one
  drawn dark-bordered and checked, and one primary action closes the form. "Cash out all" is the quick amount. The balance
  after is the summary card beside the form from 768 (stacked under it at 390). Deliberately different: no saved
  beneficiary list or "Add Beneficiary" (the API has none, the account is typed), the action stays enabled until
  submit so the error summary can say what is missing (the reference greys it), only the nothing-to-cash-out state greys it;
  paper tones, not the blue; never "successful".
- **ref-02 (Funds Received): matches the intent.** A head with the title and the figure large, then plain label/value rows
  (method, number, name, status, balance now, request ID) and two sentences on what happens. Deliberately different: a
  bordered paper panel instead of the green wave head; "Cash-out requested", not "received"; the status row says "Waiting for
  an admin to send it"; no "+", no kebab menu.
- Seen in the captures: refusals (insufficient balance, offline) show the API's wording in the summary with the form kept;
  field errors appear on the field and in the summary; the received frame shows the balance after the debit (a first
  capture showed the pre-debit figure in that frame, fixed in the harness, not the component).

## Evidence (2026-11-05)

- Works: `qa/tests/works/shop/components-cashout-form.works.spec.ts` 6/6 against the real API and DB (PENDING row with the
  typed values and the debit at once; each method card sends its own method and "Cash out all" empties the wallet; bad
  entries refused with 0 requests; the real API's 400 "Insufficient wallet balance" shown verbatim and offline, nothing
  created; under ₱100 the form is off; admin approve keeps the debit, deny returns the amount).
- Visual: harness `/harness/components/cashout-form`, 13 frames at 390, 768 and 1440 plus reduced motion.
