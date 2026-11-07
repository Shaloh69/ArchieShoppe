# Penalties (Phase 5E E3) and manual payments with a GCash QR (E6) — decision record, 2026-11-08

Owner, 2026-11-08: "adopt Engirent's Penalties Add new ones also. And for money Payment Adopt Engirent's Current Manual money and
QR code Submission to admin". Written before code (phase file E3.1). **Every amount below is a platform-config default the owner
should confirm**; until then the defaults apply and admin can change them in settings without a deploy.

## What EngiRent does (read 2026-11-08, `EngiRent/server/node_server`)

- A wrong-item case (`Dispute`) exists only because an **admin rejected a return**; the AI never opens one (it scored a red
  lookalike 77.87 against a yellow listing). `offense` counts per user: 1 first, 2+ repeat; a repeat gets a shorter deadline.
- Fees are **snapshotted per case** (`feeBase` per day, `feeCap`), so a later price edit cannot change an open case; fees
  **freeze while a payment is submitted** and resume if the payment is rejected.
- `User.restrictedUntilReviewAt`: a repeat offender stays restricted until an admin reviews them, even after the case closes.
- Late fees per day overdue, damage fees decided by an admin (capped by what is held), everything settled by admin action.

## UniThrift's penalties (resale lockers, not rentals)

Table `penalties` (new): `id, userId, kind, amount, status OPEN|PAID|WAIVED, reason, orderId?, itemId?, openingId?, issuedById
(null = SYSTEM), dueAt, paidAt, paidVia WALLET|GCASH, waivedById, waivedAt, waiveNote, createdAt`. Nullable `users.
restrictedUntilReviewAt`. Amounts are snapshotted on the row when issued.

| Kind | When | Default (config key) | Who issues |
|---|---|---|---|
| `WRONG_ITEM_RETURN` | an admin denies a return because a different or damaged item came back (Return review, E1.3) | ₱50 first; ₱100 for a 2nd within 90 days **and** restriction until review (`penalty_wrong_item_fee`, `penalty_wrong_item_repeat_fee`) | admin, from the deny dialog |
| `LATE_RETURN` | the return deadline passed (E1.1) | ₱0 = off (`penalty_late_return_fee`): the sale already stood, a fee would punish twice | system, only if the owner turns it on |
| `LOCKER_LEFT_OPEN` | an opening is marked "left open" (E4 recording or door state) | ₱30 (`penalty_left_open_fee`) | admin, from Openings |
| `STOCK_SHORTFALL` | a stock count is short and an opening is found responsible (E5) | the missing units' price + ₱50 (`penalty_shortfall_fee`) | admin, from Stock reports |
| `NO_DROP_OFF` | an approved listing was never dropped off within 48 h | ₱20 (`penalty_no_drop_off_fee`), the listing comes off sale | system (hourly) |
| `UNCOLLECTED_ITEM` | a seller's item is still in a locker whose rental ended/expired | ₱10 a day, capped ₱100 (`penalty_uncollected_daily`, `penalty_uncollected_cap`) | system (daily) |
| `REPEAT_NO_SHOW` | a buyer's pickup window ran out 3 times in 30 days | ₱0, restriction until review (`penalty_no_show_limit`) | system |
| `ADMIN_ISSUED` | anything else, with a written reason | admin's amount, ≤ ₱1,000 | admin |

## Rules

- **Owed until paid.** An OPEN penalty shows in the shop (My penalties) and the admin. Pay from the wallet
  (`POST /api/penalties/:id/pay`, a conditional claim OPEN→PAID with the debit in the same transaction: paid once, even under a
  double tap) or by GCash proof (E6: reference number + screenshot; fees freeze while it waits, as in EngiRent).
- **Waive.** An admin waives with a note; nothing is credited (a waived penalty was never paid).
- **Restriction.** A user with `restrictedUntilReviewAt` set (and in the future, or set at all with no end) cannot buy, list,
  or open a locker: the API answers 403 "Your account is on hold until an admin reviews it" on those actions, and the shop says
  so on every page (a banner). The user can ask for a review (`POST /api/penalties/review-request`); an admin lifts it.
- **Who sees what.** The user sees their own penalties and reasons; admins see all. Nothing is public.
- **Snapshots.** The amount on a penalty never changes after it is issued, even if the config changes.

## Manual payments with a GCash QR (E6, EngiRent's flow)

- The admin uploads the platform's GCash QR and account name/number in settings (`platform_configs`: `gcash_qr_url`,
  `gcash_name`, `gcash_number`); `GET /api/payments/options` serves them (no secrets: these are what payers need to see).
- A top-up (and a penalty payment) carries the payer's **GCash reference number** and a **proof screenshot**: new nullable
  columns on the top-up request (or a `payment_proofs` table shared by both). The admin queue shows them; **reject needs a
  reason** and the payer can resubmit; a **duplicate reference number** is flagged to the admin. One approval credits once
  (the existing conditional approve).

## Not decided here (owner)

- The amounts (defaults above), whether `LATE_RETURN` is ever turned on, and whether a waived penalty should also lift a
  restriction automatically (default: no, restriction is lifted only by an explicit review).
