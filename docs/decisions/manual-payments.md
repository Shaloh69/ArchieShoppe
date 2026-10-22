# Decision: wallet top-ups are approved by hand, not paid through PayMongo

**Date:** 2026-09-19
**Decided by:** the owner — *"Change paymongo to a manual approve as of now check engirents
flow for that"*
**Status:** in effect. PayMongo is dormant, not deleted.

## Context

UniThrift only ever touched PayMongo in one place: **wallet top-ups** (a checkout session,
or a QR Ph code). Purchases, holds, refunds and seller payouts all move money between
wallets inside the database, and cashouts were already manual. So "PayMongo" in this system
means "how money gets *into* a wallet".

That path could not work. There is no PayMongo key (the owner confirmed this at kickoff), so
checkout could not complete, and Phase 6 had two items blocked on that key. Worse,
`PAYMONGO_WEBHOOK_SECRET` defaulted to the public string `whsec_placeholder` (see Security
below).

EngiRent, on the same server, hit the same wall and made the same call on 2026-09-06
(its `docs/PROGRESS.md` → PAYMENTS RULING). This follows its flow, adapted to what
UniThrift actually is.

## What happens now

1. **The user asks to top up** an amount (₱100–₱10,000) on `/wallet`. The server records a
   `pending` request with a short reference code (`UT-7KQ4MX`) and returns instructions:
   the amount, where to send it, the code to put in the GCash message, and how long
   confirmation takes. Nothing is credited.
2. **The user sends the money by GCash**, out of band, quoting the code.
3. **An admin opens `/top-ups`**, finds the transfer in the GCash inbox, checks the amount
   and code match, and approves. **Approval alone credits the wallet.** Rejecting credits
   nothing.
4. The user's wallet page shows the request go from "Waiting for confirmation" to "Added to
   wallet", and the ledger row carries the reference code.

## What was built

| Piece | Where |
|---|---|
| `PAYMENT_MODE` (`MANUAL` default, or `PAYMONGO`) plus the channel / account / confirm-window copy | `server/src/config/env.ts`, `server/.env.example` |
| Request, approve, reject, list | `server/src/services/manualTopUpService.ts` |
| `GET /api/wallet/payment-options`, `POST /api/wallet/top-up` (manual branch), `GET /api/wallet/admin/top-ups`, `POST /api/wallet/admin/top-ups/:id/approve` and `/reject` | `server/src/routes/wallet.ts` |
| Webhook refuses every call in MANUAL mode | `server/src/routes/webhooks.ts`, `paymongoService.handleWebhook` |
| Admin queue | `client/admin/app/(workspace)/top-ups/page.tsx` |
| Shop top-up flow | `client/shop/components/unithrift/manual-top-up.tsx`, `/wallet` |
| Tests (9, all on throwaway accounts) | `qa/tests/api-audit/manual-topup.spec.ts` |

### Choices, and why

- **No schema change.** Requests live in the existing `paymongo_payments` table with
  `paymentMethod = 'manual'` and the reference code in `checkoutSessionId`. That column
  already means "the id that identifies this payment on its rail", and its `@unique`
  constraint is exactly what a reference code needs. EngiRent also found its "schema
  addition" unnecessary once it read the schema.
- **Approval is exactly-once by construction.** The status flip only claims a row still
  `pending`, and the wallet credit runs in the same database transaction. Five simultaneous
  approvals produce one 200 and four 409s, and one credit. That is tested, not assumed.
- **`rejected`, not `failed`.** A person decided it. `/reports/financial-health` groups by
  status and method, so manual rows show up as their own method with their own outcome.
- **Three open requests per user.** Each one waits in an admin's queue. Without a cap, one
  account could bury everyone else's real payments.
- **The top-up route refuses (503) if no account number is configured.** A request the user
  cannot pay is only noise in the queue.
- **`checkoutUrl` is explicitly `null`, not absent.** EngiRent's phone app bare-returned on a
  null checkout URL and made "Pay Now" silently do nothing (their D-23). A client must be
  able to tell "no checkout, by design" from "the field is missing".
- **The repo's own admin-queue pattern won over EngiRent's.** EngiRent uses one
  `decide-payment` endpoint with a `decision` field. UniThrift already had
  `/api/cashouts/:id/approve` and `/deny`, so top-ups mirror that. Two money queues that
  behave differently would be a trap.
- **The account details live only in `.env`.** They are shown to signed-in users (they have
  to be, to pay), but never committed.

### What changed for API clients (`CLAUDE.md` §2)

`CLAUDE.md` §2 forbids contract changes during the redesign. The owner's ruling overrides it
for this one path, and the change is kept as small as it can be:

- `POST /api/wallet/top-up` keeps its request shape (`successUrl`/`cancelUrl` are now
  optional and ignored under MANUAL). The response keeps `checkoutSessionId` and `amount`,
  sets `checkoutUrl: null`, and adds `paymentMode`, `status`, `id` and `instructions`.
- `POST /api/wallet/qrph` and `GET /api/wallet/qrph/:id/status` return **409** under MANUAL.
- `POST /api/webhooks/paymongo` returns **503** under MANUAL.
- New: `GET /api/wallet/payment-options` and the three admin top-up routes.
- No DB schema change, and no WebSocket change: the shop polls every 30 s while a request is
  waiting.

## Security fixed along the way (`CLAUDE.md` §7.3)

1. **Forgeable webhook.** `PAYMONGO_WEBHOOK_SECRET` defaulted to the literal
   `whsec_placeholder`. On any deployment that never set it, anyone could HMAC-sign a
   `payment.paid` event with that public string and credit a wallet. The defaults are gone,
   `PAYMENT_MODE=PAYMONGO` now refuses to start without real (non-sample) secrets, and in
   MANUAL mode the route refuses before any signature code runs. A test sends exactly that
   forgery and expects 503.
2. **Cashout double payment.** `approveCashout` and `denyCashout` checked `PENDING` and then
   wrote in a separate query. Two concurrent decisions could both pass: deny+deny refunded
   the wallet twice, and approve+deny marked the cashout paid *and* refunded it. Both now
   claim the row with a conditional update inside the same transaction as any refund.

## Known limits

- **The rejection note goes to the audit log, not to the user.** `paymongo_payments` has no
  notes column and this change adds no schema. The user sees "Not received" and is told to
  contact an admin with their GCash receipt.
- **Nothing expires a stale request.** An admin rejects it. The three-request cap bounds how
  many a user can have open.
- **The user does not submit their GCash transaction number.** The admin matches on amount
  and the `UT-` code in the GCash message, as EngiRent does.
- **Rejecting after money really arrived needs a manual refund.** The dialog says so.

## Switching back to PayMongo

> **Superseded 2026-10-22.** The owner directed that PayMongo follow EngiRent's design: a
> shared, stateless gateway on Render, confirmation by polling, and this manual flow kept as
> the fallback. See `paymongo-shared-gateway.md`. The steps below describe the old direct
> path, which no longer exists once that work lands.


1. Set `PAYMENT_MODE=PAYMONGO`, `PAYMONGO_SECRET_KEY` and `PAYMONGO_WEBHOOK_SECRET` in the
   server's `.env`. The server refuses to start without real values.
2. Register the webhook. Under Quick Tunnels this is Phase 6 §6.4's dormant item: re-register
   the URL on every tunnel restart.
3. The shop's wallet page switches to the checkout and QR Ph tabs on its own, because it reads
   `/api/wallet/payment-options`. `webhooks.spec.ts` re-arms itself the same way.
4. Manual rows already in `paymongo_payments` stay as history.
