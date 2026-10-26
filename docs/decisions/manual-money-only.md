# Decision: money moves only by admin action; PayMongo removed entirely

**Date:** 2026-10-26
**Decided by:** the owner. *"reset the server remove paymongo completely. Revise the admin to
show current money on hand etc current ballance returnee money money people owe etc etc. this
will now be purely admin approval and send money."*
**Status:** in effect on the `redesign/phase-5c-paymongo-gateway` branch (the name predates
this ruling and is kept rather than rewriting history).
**Supersedes:** `paymongo-shared-gateway.md` (2026-10-22) in full. Extends
`manual-payments.md` (2026-09-19), whose manual GCash flow is now the only flow.

## The rule

- **Money in:** a user asks to top up, sends GCash with a reference code, and an admin
  approves it in `/top-ups`. Approval is the only thing that credits a wallet.
- **Money out:** a user requests a cashout (taken from their wallet at once), and an admin
  sends the money and marks it paid in `/cashouts`.
- Everything in between (purchases, holds, releases, refunds, seller payouts, commission,
  locker fees) is the platform moving that money between wallets in the database.

There is no payment provider, no payment mode, and nothing to switch back on.

## What was removed

| Removed | Where it was |
|---|---|
| The shared-gateway client, its poller and confirm path (built 2026-10-22, never live) | `server/src/services/paymentGateway.ts`, `paymentPoller.ts`, `paymongoService.ts` |
| The PayMongo webhook route and its raw-body mount | `server/src/routes/webhooks.ts`, `index.ts` |
| QR Ph routes (`POST /api/wallet/qrph`, `GET /api/wallet/qrph/:id/status`): now 404 | `server/src/routes/wallet.ts` |
| `PAYMENT_MODE`, `PAYMONGO_SECRET_KEY`, `PAYMONGO_WEBHOOK_SECRET`, the gateway settings | `server/src/config/env.ts`, `server/.env.example` |
| The shop's QR Ph section, PayMongo checkout tab, and the `?topup=success` redirect handler (which told users "Balance has been credited" on return from a checkout, before anything was confirmed) | `client/shop/app/(main)/wallet/page.tsx` |
| `createQrPh` / `checkQrPhStatus` and the PayMongo response variant | `client/shop/lib/api-client.ts` |
| `payment-gateway.spec.ts`, its fake gateway, `webhooks.spec.ts` | `qa/tests/api-audit/` |

**Kept on purpose:** the `paymongo_payments` table keeps its name. Renaming it is a schema
change for no behavioural gain, and the manual flow already stores its requests there
(`paymentMethod = 'manual'`). `GET /api/wallet/payment-options` still returns `mode:
"MANUAL"` (now a constant), so clients that branch on it keep working. An old `.env` with
PayMongo lines still parses: unknown keys are ignored.

**Pinned by tests:** `manual-topup.spec.ts` now expects the QR Ph route and the old webhook
route to be **404**, the webhook one with the exact forged payload that the 2026-09-19 security
fix was about, so neither side door can quietly come back.

## The admin money page (`/money`)

Owner's list, mapped to what the data can honestly say. `GET /api/reports/money`,
admin-only, read-only, all-time.

| Owner asked for | Shown as | Computed from |
|---|---|---|
| Money on hand | **Cash on hand** | approved top-ups − cashouts marked paid (the only two places real money crosses the boundary) |
| Current balance | **Owed to users** | sum of wallet balances + cashouts requested but not yet sent (already taken from wallets) |
| Returnee money | **Refunds (returned money)** | approved refunds' buyer amounts; refund requests still to decide |
| Money people owe | **Expected in** | top-ups people asked for (and say they sent) that an admin hasn't confirmed yet |
| "etc" | **Held in escrow**, **Platform earned**, **Books check**, **Recent cash movements** | held/refund-requested orders; commission + locker slot fees; cash on hand − (owed + escrow + earned); last approved top-ups and paid cashouts |

**The books check** should read "Balanced". A negative difference means obligations with no
cash behind them: on the dev database it is −₱42k because the seed creates wallet balances
directly, without top-ups. A positive one means cash with no matching obligation (for example
a cashout sent but not marked paid). The page says which in plain words.

COMMISSION rows exist with both signs (older ones negative on the seller's ledger,
`completeOrder` writes them positive); the page sums their magnitudes, matching the overview's
existing "platform revenue" rule.

Verified: totals checked against direct SQL on the dev DB (received, sent, wallet sum all
matched exactly); non-admin gets 403; the API-audit matrix covers anonymous/non-admin/admin;
two visual baselines from a fixed response (balanced, and books off).
