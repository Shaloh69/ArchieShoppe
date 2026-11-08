# GCash QR and payment proofs (Phase 5E E6)

Date: 2026-11-08. Owner direction: Phase 5E E6, "Manual payments with a GCash QR and proof submission (EngiRent's flow)".
Builds on `manual-money-only.md` (money moves only by an admin's action) and `penalties-and-manual-payments.md`.

## What changes

Before E6 a payer asked for a top-up, sent GCash out of band with a `UT-XXXXXX` code in the note, and an admin matched it in
the GCash inbox. E6 keeps that path and adds what the payer can show:

1. **The platform's GCash QR.** An admin uploads it (and may set the account name and number) in admin settings.
   `GET /api/payments/options` (signed in) returns `qrUrl`, `accountName`, `accountNumber` and the limits. The legacy
   `GET /api/wallet/payment-options` returns the same object (`qrUrl` is an added field).
2. **A proof**: the GCash reference number from the receipt and a screenshot, for a pending top-up
   (`POST /api/payments/top-ups/:id/proof`) or an OPEN penalty (`POST /api/payments/penalties/:id/proof`).
3. **An admin decision on the proof** (`/api/payments/proofs`, accept / reject with a reason).
   - **Accept** credits the top-up, or marks the penalty `PAID` with `paidVia: 'GCASH'`, exactly once.
   - **Reject** rejects the proof only. The top-up stays pending (the penalty stays open), and the payer is told why and can
     submit again.

## Storage

A new table `payment_proofs`. Additive migration; no existing column changes.

| Column | Meaning |
|---|---|
| `kind` | `TOPUP` or `PENALTY` |
| `topUpId` / `penaltyId` | Plain ids, as `penalties.orderId` is. |
| `amount` | Snapshot of what it pays. |
| `gcashReference` | Normalized: spaces and dashes removed, upper case; 6 to 30 letters or digits. |
| `proofUrl` | `/media/proofs/...` |
| `status` | `SUBMITTED`, `ACCEPTED` or `REJECTED` |
| `rejectReason` | Why the admin rejected it. |
| `duplicateOfId` | Set when another payment's proof already carries this reference. |
| `reviewedById` / `reviewedAt` | Who decided, and when. |

The QR url, account name and number are `platform_configs` rows named `payment_gcash_*`. **The public `GET /api/config`
returns every config row, so it now leaves out keys starting `payment_`**: the account details are for signed-in payers, as the
existing `/wallet/payment-options` comment already required. Values in `platform_configs` override the `.env` account.
`createManualTopUp` refuses (503) only when neither has a number.

`NotificationKind` gains `PAYMENT_DECIDED`, used for decisions on penalty proofs. Top-up proofs keep `TOPUP_DECIDED`.

## Invariants (API-tested in `qa/tests/api-audit/payment-proofs.spec.ts`)

- **Credited once.**
  - Accepting claims the proof (`SUBMITTED → ACCEPTED`) and the top-up (`pending → paid`, through the same
    `creditTopUpInTx` the `/top-ups` approve uses) in ONE transaction.
  - Two accepts at once: one 200, one 409, one `TOP_UP` wallet row.
  - A top-up already approved in `/top-ups` makes the accept a 409 with nothing changed.
- **The two queues agree.**
  - `/top-ups` approve marks a waiting proof `ACCEPTED`, in the same transaction.
  - `/top-ups` reject marks it `REJECTED`, with the admin's note as the reason.
- **One proof waiting per payment.** A second proof while one is `SUBMITTED` gets a 409. After a rejection, a new proof is
  accepted.
- **Duplicates are flagged, not blocked.**
  - A reference already used on a different top-up or penalty sets `duplicateOfId`, and the admin decides.
  - Resubmitting the same reference for the same payment is not a duplicate.
- **No double payment of a penalty.**
  - While a proof waits, `POST /api/penalties/:id/pay` (wallet) answers 409.
  - Accepting needs the penalty still `OPEN` (a conditional claim).
- **Money report.** A penalty paid by GCash is real cash in and platform earnings. `/money` adds it to both
  `cash.receivedTotal` and `earned.penalties`, so the books check stays balanced.

## Not done, deliberately

- No OCR or automatic reading of the reference from the screenshot. The admin compares it with the GCash inbox.
- If a penalty proof is accepted after the penalty was waived, the accept is refused (409). Any GCash money already sent is
  returned out of band by the admin, the same as any other mistaken payment.
