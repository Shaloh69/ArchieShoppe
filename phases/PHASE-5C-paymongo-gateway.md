# PHASE 5C — PayMongo through EngiRent's shared payment gateway (owner-directed, 2026-10-22)

**Not part of the original plan. Inserted before §5B.7 by the owner.** Owner's words: *"also
for the money implementation or paymongo use the way we do in engirent project please"*.
Then, answering the three open choices on 2026-10-22: **share EngiRent's gateway and
PayMongo account**, **live only, like EngiRent**, and **build it now, before §5B.7**.

Full reasoning and the design: `docs/decisions/paymongo-shared-gateway.md`. It supersedes
the PayMongo half of `docs/decisions/manual-payments.md`; the manual GCash flow stays, now
as the fallback, exactly as EngiRent runs it ("GO LIVE, use the manual for a fallback").

## What "the EngiRent way" is (re-derived from its repo, 2026-10-22, not recalled)

EngiRent (`D:\Projects-Shem\Thesis\2026\EngiRent`, commit `d921f3f`):
`docs/redesign/SPEC-PAYMENT-GATEWAY.md`, `server/payment_gateway/`, and its
`docs/PROGRESS.md` entries 2026-10-19 to 2026-10-21. In short:

- **Only a stateless gateway on Render holds the PayMongo key** (`engirent-pay-live`). It
  has a permanent URL, so PayMongo's webhook can reach it even though the server PC sits
  behind a rotating quick tunnel. The main API calls it with a bearer token.
- **The main API polls the gateway** for every pending checkout. That is the main path;
  the webhook only makes it faster. A forwarded event is never trusted alone: it is
  re-checked with `GET /checkouts/:id`, and a payment counts only if PayMongo says `paid`
  **for the same amount**. Confirmation is idempotent.
- **Sleeping service handling**: pre-wake when a payment is coming, "Connecting… up to a
  minute" while it wakes, and the **manual GCash fallback** after 90 s asleep or when the
  gateway is unreachable, in the wrong mode, or refuses.
- **Fail closed on mode**: the API checks the gateway's `/health` mode before every
  checkout and refuses on a mismatch. Live only (EngiRent ruling D5).

## How UniThrift differs, and what that changes

- UniThrift uses PayMongo for **one thing: wallet top-ups**. Purchases, holds, refunds and
  seller payouts move money between wallets in the DB, and cashouts are already manual. So
  this needs only `/health`, `POST /checkouts` and `GET /checkouts/:id`. No refunds and no
  transfers.
- **Shared gateway, so UniThrift confirms by polling only.** EngiRent's gateway forwards
  webhooks to EngiRent's API, and nowhere else. Checked in EngiRent's code: its
  `gatewayEvent` answers **404 "No transaction for this checkout"** for an unknown
  checkout, with no side effect, and the gateway does not retry a 4xx. So a UniThrift
  top-up's webhook is harmlessly refused there, and **EngiRent's live gateway and API need
  no change at all**. EngiRent's API already pings the gateway every 10 min, which keeps it
  awake for UniThrift too.
- **QR Ph moves inside the checkout.** The gateway's checkout already offers `qrph`
  (commit `4c7ad5a`), and the gateway has no payment-intent endpoint, so UniThrift's
  separate `/api/wallet/qrph` flow stays refused (409), as it is under MANUAL.
- **No schema change.** Gateway top-ups use the existing `paymongo_payments` table
  (`paymentMethod = 'gateway'`, the checkout id in `checkoutSessionId`).

## Things the owner should know (told in chat 2026-10-22)

- **Shared account side effects**: the PayMongo checkout page will show EngiRent as the
  merchant, and EngiRent's gateway pre-fills the billing name "EngiRent Hub Student". The
  money for UniThrift top-ups lands in EngiRent's PayMongo balance. EngiRent's gateway log
  will show one "NOT delivered (404)" line per UniThrift payment (harmless).
- **Security, the shared token**: UniThrift's API needs the same `GATEWAY_TOKEN` as
  EngiRent's API. That token can also request refunds and transfers on EngiRent's account.
  UniThrift's code calls only `/health` and the two checkout routes, but the token itself is
  not scoped. A checkout-only token would need a change to EngiRent's gateway (proposed,
  not done). It lives only in UniThrift's server `.env` (gitignored), never in the repo.
- **Live only = real money.** Every end-to-end test of the real path moves real money, so
  amounts stay small. The one no-money check is EngiRent's own P7: create a ₱1 live checkout
  and expire it unpaid. UniThrift stays `PAYMENT_MODE=MANUAL` until the owner says go live.

## Step table (one row at a time, each verified before the next)

| # | Step | Where | Done when | State |
|---|---|---|---|---|
| G0 | Ruling recorded, decision doc, `CLAUDE.md` §2 carve-out updated | docs | files re-read | [x] ruling in `CLAUDE.md` §2 + file map, `docs/decisions/paymongo-shared-gateway.md`, supersede note in `manual-payments.md` |
| G1 | Gateway client + config: `PAYMENT_GATEWAY_URL` (https), `PAYMENT_GATEWAY_TOKEN` (≥32), expected mode `live`; `/health` mode check (fail closed); `wake()`; the "asleep since" clock for the 90 s fallback. `PAYMENT_MODE=PAYMONGO` requires the gateway settings instead of a PayMongo key | `server/src/services/paymentGateway.ts`, `config/env.ts` | typecheck; behaviour checked by G5's spec | [x] `paymentGateway.ts` mirrors EngiRent's client (8 s health; no answer or 5xx = waking; mode assert; 90 s clock; `wake()`); env refuses PAYMONGO without URL + 32-char token; https only (localhost http outside production) |
| G2 | Top-up through the gateway: awake and right mode → checkout, row stamped; asleep under 90 s → 503 `PAYMENT_SERVICE_WAKING`, no row; asleep ≥ 90 s, unreachable, wrong mode or refused → the manual request (fallback), flagged as such | `paymongoService.createTopUpSession`, `routes/wallet.ts` | G5 | [x] `startGatewayTopUp`: health + mode before any row; 503 waking; fallback = the manual request with `fallback: true`; success/cancel must be the shop's own origin (CLIENT_URL); 5 checkouts/user/hour |
| G3 | Poller: pending gateway rows every 5 s (slow poll after 2 h, stop after 24 h); credit ONLY on `paid` + same amount; claim-and-credit in ONE DB transaction (exactly once); `expired` → `failed`. Runs whenever a gateway is configured, even under MANUAL (stopping new money must not strand money taken) | new `server/src/services/paymentPoller.ts`, `index.ts` | G5 | [x] `paymentPoller.ts` + `confirmGatewayTopUp` (one transaction; amount mismatch → `review`, never credited). Added an admin re-check route: the poller gives up after 24 h, so a person needs a way to ask again |
| G4 | No direct PayMongo path left: the webhook route refuses (UniThrift never receives PayMongo events); `/qrph` refused outside MANUAL too; the direct-key client removed | `routes/webhooks.ts`, `routes/wallet.ts`, `paymongoService.ts` | grep: no `api.paymongo.com` / `PAYMONGO_SECRET_KEY` in `server/src` | [x] webhook route refuses everything (503) in every mode; `/qrph` 409 in every mode; grep clean (only the comment saying the direct path is gone) |
| G5 | API spec against a **local fake gateway** speaking the exact contract (read from EngiRent's `app.ts`/`paymongo.ts`): checkout created; wrong mode → manual; asleep → 503 then manual after 90 s; paid → credited once; paid with a different amount → NOT credited; expired → failed; concurrent polls credit once | `qa/tests/api-audit/payment-gateway.spec.ts` + a fake gateway | suite green; each guard shown to fail when broken | [x] `payment-gateway.spec.ts` 12/12 + full API audit 269 passed (1 = the documented slot contention, passes alone). **5/5 guard mutations killed**: amount check, claim condition, mode check, origin check, waking 503. The claim mutation first SURVIVED (one poller never races itself); the admin re-check route + a 5-way race test then killed it (`credited ×5` without the guard) |
| G6 | Shop: the wallet page's PAYMONGO branch: "Connecting to the payment service…" while waking, redirect to checkout, "Confirming…" on return, "Still confirming…" after 3 min, manual fallback rendered when the API falls back. Admin: a "Payment service" card on `/top-ups`. Templates first, visual baselines | `client/shop`, `client/admin` | screenshots looked at; visual suite | [ ] |
| G7 | Deploy to `desktop-gklhcri` (Phase 6 coordination, by task name only, G9); token copied into UniThrift's `.env` without printing; still MANUAL. **No-money check**: a ₱1 live checkout created through the shared gateway, read back `open` / ₱1 / livemode true, expired, read back `expired` | server | each read-back recorded | [ ] |
| G8 | Go live: `PAYMENT_MODE=PAYMONGO`, **only after the owner's explicit yes**; one small real top-up confirmed by the poller | server `.env` | confirmation time measured | [!] owner |

## Definition of done

- [ ] G0-G7 done and verified as written above
- [ ] G8 done with the owner's explicit yes, or left `[!]` honestly
- [ ] `docs/PROGRESS.md` updated; this branch merged into `redesign/integration` per §5
