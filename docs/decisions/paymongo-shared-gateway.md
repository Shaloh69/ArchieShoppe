# Decision: PayMongo top-ups go through EngiRent's shared payment gateway

> **SUPERSEDED 2026-10-26, never went live.** The owner reversed this four days later:
> *"remove paymongo completely … this will now be purely admin approval and send money."*
> Everything this document describes was removed; see `manual-money-only.md`. Kept as the
> record of what was built, tested and why it was dropped.

**Date:** 2026-10-22
**Decided by:** the owner. *"also for the money implementation or paymongo use the way we do
in engirent project please"*, then three choices answered the same day: **share EngiRent's
gateway and PayMongo account**, **live only, like EngiRent**, **build it now, before §5B.7**.
**Status:** being built, `phases/PHASE-5C-paymongo-gateway.md`. Until the owner says go live,
`PAYMENT_MODE=MANUAL` stays in effect and nothing below changes what users see.
**Supersedes:** the "Switching back to PayMongo" section of `manual-payments.md`. The manual
GCash flow in that decision stays, as the fallback.

## Why the old direct path could not work

UniThrift's API talked to PayMongo itself and confirmed a payment **only by webhook**. The
API's public address is a Cloudflare quick tunnel that changes on every restart, so a
PayMongo webhook could never stay registered. EngiRent hit the same wall and solved it on
2026-10-19 to 10-21 with a gateway on Render; that is "the EngiRent way" the owner means.

## The design

```
 Shop /wallet ──► UniThrift API (server PC, DB = source of truth)
                     │  /health, POST /checkouts, GET /checkouts/:id  (Bearer token)
                     ▼
            engirent-pay-live (Render, stateless, holds the ONLY PayMongo key)
                     │
                     ▼
                  PayMongo ──webhook──► engirent-pay-live ──forward──► EngiRent API
                                                                       (404 for a UniThrift
                                                                        checkout: ignored)
```

1. **Top-up request.** The API checks the gateway's `/health`: reachable, `mode: live`,
   `keyMode: live`. If so, it creates a checkout (amount in pesos, UniThrift's own success
   and cancel URLs, `metadata.app = "unithrift"`), stores a `pending` row
   (`paymentMethod = 'gateway'`), and returns `checkoutUrl`.
2. **Waking.** A free Render service sleeps after 15 minutes idle and takes about a minute to
   wake. While the gateway is asleep, the request gets **503 `PAYMENT_SERVICE_WAKING`** with
   EngiRent's wording, and no row is created. The clock starts at the first sleeping
   `/health`; after **90 s** still asleep, the request falls back to the manual GCash
   request instead. EngiRent's API pings the gateway every 10 minutes, so in practice it is
   usually awake.
3. **Confirmation by polling.** A poller asks `GET /checkouts/:id` for every pending gateway
   row: every 5 s for the first 2 h, then every 5 min, then gives up after 24 h. That leaves
   the row pending for an admin, never auto-failed. It credits **only** when the state is
   `paid`, **the amount equals the row's**, and `livemode` is true. The claim (`pending` →
   `paid`) and the wallet credit run in **one database transaction**, so a payment is
   credited exactly once however many polls race. `expired` → `failed`.
4. **Fallback.** An unreachable gateway, a mode mismatch, or a PayMongo refusal also falls
   back to the manual request. The user always has a way to pay, which is EngiRent's
   go-live rule.

## Why share EngiRent's gateway (the owner's choice) works without touching EngiRent

EngiRent's gateway forwards webhooks to EngiRent's API only. Checked in EngiRent's code, not
assumed: `paymentController.gatewayEvent` answers **404 "No transaction for this checkout"**
for an unknown checkout id, before any write, and the gateway's forwarder does not retry a
4xx. So a UniThrift top-up's webhook is refused there with no effect. Polling is EngiRent's
own primary path anyway (its webhook only makes confirmation faster), so UniThrift loses
only a few seconds of speed. **No change to EngiRent's live gateway or API.**

## Consequences, stated plainly

- PayMongo's checkout page shows **EngiRent** as the merchant, and the gateway pre-fills the
  billing name "EngiRent Hub Student". UniThrift's top-up money lands in EngiRent's PayMongo
  balance. These follow from sharing one account, and the owner chose it.
- **The shared token is not scoped.** UniThrift's API holds the same `GATEWAY_TOKEN` as
  EngiRent's, which also allows refunds and transfers on EngiRent's account. UniThrift's code
  calls only `/health` and the checkout routes. Scoping it would need a change to EngiRent's
  gateway (a second, checkout-only token); proposed, not done. The token goes only into the
  server's gitignored `.env`.
- **Live only.** Every real end-to-end test moves real money, so amounts stay small. The
  no-money check is creating a ₱1 live checkout and expiring it unpaid (EngiRent's P7).
- **QR Ph** is offered inside the checkout page (the gateway requests `qrph`), so the
  separate `/api/wallet/qrph` flow stays refused.
- **No direct PayMongo path remains** in UniThrift's API: no key, and the webhook route
  refuses every call. That removes the whole forged-webhook class fixed on 2026-09-19 rather
  than guarding it.
- **API contract** (`CLAUDE.md` §2 carve-out, owner-directed): additive only. `POST
  /api/wallet/top-up` keeps its request and response shapes, and can now also return 503
  `PAYMENT_SERVICE_WAKING` or a manual response with `fallback: true`. `GET
  /api/wallet/payment-options` gains read-only gateway status fields. No DB schema change, no
  WebSocket change.

## Not changed

Cashouts stay manual (admin pays out by hand), as in EngiRent's MANUAL payout mode.
Purchases, holds, refunds and seller payouts remain wallet-to-wallet in the DB.
