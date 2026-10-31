# Phase 0 — API & WebSocket Audit

**Date:** 2026-08-29
**Branch:** `redesign/phase-0-audit`
**Suite:** `qa/tests/api-audit/` — **157 checks, all passing** (`npm run test:api`)
**Rate-limit checks:** 2 passing, run separately (`npm run test:api:ratelimit`)
**Target:** local MySQL + local API. Production was never touched (`CLAUDE.md` §2).

---

## 1. Headline

`Analyzation.md` §5 does not describe this API. Of the endpoints it documents, **28 do
not exist**. Of the endpoints that do exist, **30 are undocumented**. Four of the five
`/api/reports/*` endpoints that `ADMIN-METRICS.md` §1 explicitly told us "don't rebuild
these" are among the missing.

This is the single most consequential finding of Phase 0, because `ADMIN-METRICS.md` and
`phases/PHASE-2-page-templates.md` were both written on top of that documentation.

Two real bugs were found and fixed. One critical vulnerability was found and fixed. Two
correctness bugs were found and deliberately left for a decision, per §0.2's instruction
to file business-logic bugs rather than silently fix them.

---

## 2. Endpoint inventory — what actually exists

62 routes across 13 route files, read from `server/src/routes/*.ts` including multi-line
declarations. `auth` is what the middleware chain really enforces, not what the docs claim.

| Method | Path | Auth enforced | In `Analyzation.md` §5? |
|---|---|---|---|
| POST | `/api/auth/register` | public | yes |
| POST | `/api/auth/login` | public | yes |
| POST | `/api/auth/refresh` | public | yes |
| POST | `/api/auth/logout` | **public** | documented as Bearer |
| GET | `/api/auth/me` | user | yes |
| GET | `/api/items` | **public** | documented as Bearer |
| GET | `/api/items/plans` | public | no |
| POST | `/api/items/verify-seller-code` | **public** | no |
| GET | `/api/items/admin/all` | admin | no |
| GET | `/api/items/my/listings` | user | no (doc says `/seller/mine`) |
| GET | `/api/items/:id` | **public** | documented as Bearer |
| POST | `/api/items` | user + multipart | yes |
| PATCH | `/api/items/:id/activate` | user | no |
| DELETE | `/api/items/:id` | user | yes |
| GET | `/api/lockers` | **public** | documented as Bearer |
| GET | `/api/lockers/plans` | public | no |
| PATCH | `/api/lockers/plans/:id` | admin | no |
| GET | `/api/lockers/camera-assignments` | admin | no |
| PATCH | `/api/lockers/camera-assignments/:slotId` | admin | no |
| GET | `/api/lockers/:slotId` | **public** | documented as Bearer |
| GET | `/api/lockers/:slotId/events` | admin | no |
| PATCH | `/api/lockers/:slotId/status` | admin | no — **this is the admin locker control** |
| POST | `/api/lockers/:slotId/capture` | user + multipart | no |
| GET | `/api/lockers/:slotId/captures` | user | no |
| GET | `/api/orders/my/purchases` | user | no |
| GET | `/api/orders/my/sales` | user | no |
| GET | `/api/orders/admin/all` | admin | no |
| GET | `/api/orders/:id` | user | yes |
| POST | `/api/orders` | user | yes |
| POST | `/api/orders/:id/complete` | admin | no |
| GET | `/api/refunds/admin/all` | admin | no (doc says `/api/refunds`) |
| GET | `/api/refunds/:id` | user | yes |
| POST | `/api/refunds` | user | yes |
| POST | `/api/refunds/:id/process` | admin | no — replaces `/approve` + `/deny` |
| GET | `/api/users/admin/all` | admin | no |
| GET | `/api/users/admin/:id` | admin | no |
| PATCH | `/api/users/admin/:id` | admin | no |
| POST | `/api/users/me/avatar` | user + multipart | no |
| PATCH | `/api/users/me/role` | user | no |
| PATCH | `/api/users/me` | user | no |
| GET | `/api/wallet/balance` | user | no |
| GET | `/api/wallet/transactions` | user | no |
| POST | `/api/wallet/top-up` | user | no (doc says `/topup`) |
| POST | `/api/wallet/qrph` | user | no |
| GET | `/api/wallet/qrph/:sourceId/status` | user | no |
| GET | `/api/wallet/payments` | user | no |
| POST | `/api/wallet/cashout` | user | no |
| GET | `/api/wallet/cashouts` | user | no |
| GET | `/api/reports/overview` | admin | yes |
| GET | `/api/reports/transactions` | admin | no |
| GET | `/api/reports/audit-logs` | admin | no |
| GET | `/api/reports/daily` | admin | no |
| GET | `/api/config` | public | no |
| GET | `/api/config/platform-fee` | public | no |
| PATCH | `/api/config/platform-fee` | admin | no |
| GET | `/api/wishlist` | user | no |
| POST | `/api/wishlist/:itemId` | user | no |
| DELETE | `/api/wishlist/:itemId` | user | no |
| GET | `/api/reviews` | public (needs `?sellerId`) | no |
| POST | `/api/reviews` | user | no |
| GET | `/api/cashouts/admin/all` | admin | no |
| POST | `/api/cashouts/:id/approve` | admin | no |
| POST | `/api/cashouts/:id/deny` | admin | no |
| POST | `/api/webhooks/paymongo` | signature | yes |

### 2.1 Public routes documented as authenticated

`GET /api/items`, `GET /api/items/:id`, `GET /api/lockers`, `GET /api/lockers/:slotId`
and `POST /api/auth/logout` are all reachable with no token, despite `Analyzation.md` §5
marking them `Bearer`.

**Assessment: acceptable, but write it down.** An anonymous browse page is a reasonable
product decision, and locker *status* (EMPTY / OCCUPIED) leaks nothing about who owns
what. It is not treated as a vulnerability here. It IS a fact Phase 2 depends on: the
shop's browse and item-detail pages can render for logged-out visitors, which changes
what the landing and browse designs have to account for.

`POST /api/items/verify-seller-code` being public is the one worth a second look: it takes
a 6-character code from a 32-character alphabet (≈1.07 × 10⁹ combinations) and is covered
only by the global 100-req/15-min limiter. Brute force is impractical at that rate. No
change made.

---

## 3. Documented in `Analyzation.md` §5 but absent from the code

All 28 asserted absent by `qa/tests/api-audit/documented-vs-actual.spec.ts`, so this table
fails loudly rather than rotting if one is later implemented.

| Documented | Reality |
|---|---|
| `PATCH /api/items/:id` | **No update-listing endpoint exists at all.** A seller cannot edit a listing after creating it. |
| `POST /api/items/:id/image` | Folded into `POST /api/items` (multipart); storage is Supabase, not local disk. |
| `GET /api/items/seller/mine` | Real path is `GET /api/items/my/listings`. |
| `GET /api/wallet` | Split into `/wallet/balance` + `/wallet/transactions`. |
| `POST /api/wallet/topup` | Real path is `/wallet/top-up`. |
| `GET /api/wallet/topup/status/:sessionId` | Real path is `/wallet/qrph/:sourceId/status`. |
| `GET /api/orders` | Split into `/orders/my/purchases` + `/orders/my/sales`. |
| `POST /api/orders/:id/validate-code` | **Not REST at all** — buyer pickup codes arrive as a `PERSONAL_CODE_ENTERED` WebSocket message from the ESP32 keypad. |
| `POST /api/orders/:id/cancel` | No cancel endpoint, though `OrderStatus` includes `CANCELLED`. |
| `GET /api/lockers/available` | Does not exist; clients must filter `GET /api/lockers`. |
| `POST /api/lockers/:slotId/unlock` | Superseded by `PATCH /api/lockers/:slotId/status` + `UNLOCK_SLOT` over `/ws/admin`. |
| `POST /api/lockers/:slotId/lock` | Same. |
| `POST /api/lockers/:slotId/out-of-service` | Same — a status PATCH, not its own route. |
| `POST /api/lockers/:slotId/in-service` | Same. |
| `POST /api/lockers/:slotId/reconcile` | **Does not exist in any form.** Relevant to the slot-leak bug in §6.1. |
| `POST /api/lockers/rent` | Rental happens via `PATCH /api/items/:id/activate`. |
| `GET /api/refunds` | Real path is `/refunds/admin/all`. |
| `POST /api/refunds/:id/approve` | Merged into `POST /refunds/:id/process`. |
| `POST /api/refunds/:id/deny` | Merged into `POST /refunds/:id/process`. |
| `GET /api/users` | Real path is `/users/admin/all`. |
| `GET /api/users/:id` | Real path is `/users/admin/:id`. |
| `PATCH /api/users/:id/role` | Folded into `PATCH /users/admin/:id`. |
| `PATCH /api/users/:id/verify` | Folded into `PATCH /users/admin/:id`. |
| `DELETE /api/users/:id` | **No delete-user endpoint exists.** Phase 2's `/admin/users` page cannot ship a delete action. |
| `GET /api/reports/sales` | **Does not exist.** |
| `GET /api/reports/commissions` | **Does not exist.** |
| `GET /api/reports/refunds` | **Does not exist.** |
| `GET /api/reports/payouts` | **Does not exist.** |

### 3.1 Consequences for `ADMIN-METRICS.md`

`ADMIN-METRICS.md` §1 says the five existing report endpoints "stay as-is and anchor the
`/admin` overview page… Everything below is what's genuinely missing." Only **one** of
those five exists (`/overview`). Corrections:

- **`/reports/sales`, `/commissions`, `/refunds`, `/payouts` must be built, not assumed.**
  Phase 2 §2.1b's endpoint list grows by four.
- **`ADMIN-METRICS.md` §2.7's `/api/reports/activity` is NOT needed** —
  `GET /api/reports/audit-logs` already exists, and `/admin/audit` already renders it.
  This closes the last item on `ADMIN-METRICS.md` §5's verification checklist.
- **`/reports/overview` already returns `totalSlots` and `occupiedSlots`**, so §3's
  "fleet occupancy right now" KPI card has a data source today.
- **The hardware-error-rate metric in §2.1 has no data source whatsoever.** `LOCKER_ERROR`
  appears nowhere in `server/src` — it is not "broadcast but not persisted", it is not
  implemented. §2.1's "verify whether these are persisted" item is resolved: no.
- Four models the doc never saw (`CashoutRequest`, `PlatformConfig`, `Wishlist`, `Review`)
  carry metrics worth surfacing that `ADMIN-METRICS.md` does not mention at all.

---

## 4. Security findings

### 4.1 CRITICAL — privilege escalation on `/ws/admin`. **Fixed** (`c89c9ff`)

`handleAdminConnection` in `server/src/ws/wsServer.ts` called `verifyAccessToken(token)`
and discarded the decoded payload without checking the role. `adminHandler.ts` performs no
authorisation of its own — grepping it for `role` returns nothing.

Any authenticated account, including an ordinary `BUYER`, could therefore open
`/ws/admin?token=<their own valid token>` and send `UNLOCK_SLOT`, `LOCK_SLOT`,
`REBOOT_ESP`, `TEST_SOLENOID_UNLOCK` or `CAPTURE_SLOT`.

This is a physical-world escalation, not a data one: it opens real lockers holding other
students' property — the exact risk UniThrift exists to remove. The REST surface was never
exposed this way (`adminOnly` middleware); the WebSocket path had no equivalent.

**Fix:** non-`ADMIN` roles are closed with 4003. Pinned by a test that logs in as the demo
buyer and asserts the socket is refused.

**Residual risk:** the fix is on this branch and **not deployed**. See §7 — the production
API is currently down for unrelated reasons, so the live exposure is presently moot, but
it returns the moment that service comes back up on old code.

### 4.2 OPEN, scheduled into Phase 6 — `/ws/esp` has no authentication

`handleEspConnection` accepts any connection and takes `deviceId` from the query string,
defaulting to `Kiosk-1`. Two consequences:

1. Anyone who can reach the port can impersonate the hardware and send
   `PERSONAL_CODE_ENTERED`, which drives pickup-code validation — a brute-force channel
   that bypasses the HTTP rate limiter entirely.
2. `espConnections.set(deviceId, ws)` **overwrites**, so connecting as `Kiosk-1` evicts the
   real board. That is a denial of service against the locker hardware on its own.

`Analyzation.md` §6 documents this as by design ("no JWT, identified by deviceId"), so it
is a known posture rather than an oversight — but it is a real exposure, and on the Render
deployment `/ws/esp` was publicly reachable.

**Not fixed here** because closing it requires the board to present a shared secret, which
means a coordinated firmware change. Phase 6 already reflashes the ESP32 (§6.5) and already
routes hardware traffic over Tailscale only, never the public tunnel (§6.1) — that routing
change is the structural mitigation, and the shared secret belongs in the same pass.
`websocket.spec.ts` asserts the current exposure so it stays visible in test output.

### 4.3 Timing-unsafe secret comparisons. **Fixed**

- `verifyPaymongoSignature` compared HMACs with `!==` (`paymongoService.ts`).
- `handleCameraConnection` compared `CAMERA_WS_SECRET` with `!==` (`cameraHandler.ts`).

Both leak, through response timing, how many leading characters of a guess are correct —
enough to forge a value one character at a time. The webhook is the single public endpoint
that credits real wallet balance. Both now use `crypto.timingSafeEqual` behind a length
pre-check.

**Considered and declined:** adding a timestamp-freshness check to the webhook. The
signature carries `t=<unix_ts>` which is never validated, so a captured payload can be
replayed forever. `handleCheckoutPaid` already guards with an atomic
`updateMany({ where: { status: { not: 'paid' } } })`, so a replay cannot double-credit.
Adding a freshness window risks rejecting legitimate delayed PayMongo retries for no
practical gain. Recorded as a deliberate decision rather than an oversight.

### 4.4 Dependency vulnerabilities. **Fixed**

| Package | Severity | Where | Action |
|---|---|---|---|
| `ws` 8.20.0 | HIGH | server | → 8.21.3. Uninitialized memory disclosure + fragment DoS. **This is the library carrying `/ws/esp` and `/ws/admin`.** |
| `axios` 1.7.x | HIGH | server | → 1.20.0. Prototype-pollution gadgets enabling credential injection and request hijacking. |
| `form-data` | HIGH | server | → 4.0.6. CRLF injection in multipart bodies. |
| `node-cron` 3.0.3 | moderate | server | → 4.6.0 (transitive `uuid`). Semver-major, but all three call sites use the plain `cron.schedule(expr, fn)` form v4 keeps. |
| `next` 15.5.9 | HIGH (transitive) | 3 clients | → 15.5.24. |
| `nanoid`, `sharp` | HIGH | 3 clients | fixed via `npm audit fix`. |

**Server: 0 vulnerabilities.** Clients: 4 HIGH → 1 HIGH + 1 moderate each.

**Accepted risk, revisit after Phase 7:** the remaining `postcss` HIGH and `next` moderate
are only fixable by upgrading to Next 16, a semver-major framework jump. Taking that
mid-redesign would churn all three apps for advisories that do not apply here: the postcss
issues are build-time, in CSS stringification and `sourceMappingURL` handling, and every
stylesheet in this project is first-party. There is no attacker-controlled CSS path.

---

## 5. Reliability bug found and fixed

### Concurrent logins returned 409. **Fixed**

`signRefreshToken` signed `{userId, email, role}` with a second-precision `iat`, so two
logins by the same user inside one second produced a **byte-identical JWT**, collided on
`refresh_tokens.token @unique`, and surfaced to the user as
`"A record with that value already exists"`.

Measured before the fix: **5 of 6** simultaneous logins for one account failed. After
adding a unique `jti`: **8 of 8** succeed.

This also fixes a subtler problem the unique column already assumed away — two same-second
sessions previously *shared one row*, so logging out of one silently invalidated the other.

Pinned by a regression test in `auth.spec.ts`.

---

## 6. Correctness bugs found, deliberately NOT fixed

§0.2 says to file business-logic bugs rather than silently fix them. These are filed.

### 6.1 Locker slots leak on every completed sale — **highest-impact bug in the system**

`releaseExpiredHolds()` (`server/src/services/orderService.ts`) performs 5 of the 7 steps
`Analyzation.md` §9 documents. It never returns the slot to `EMPTY`.

Nothing else does either. `subscriptionExpiry.ts` is the **only** code path in the entire
repository that sets a slot to `EMPTY` (verified by grepping `'EMPTY'` across `server/src`
— four hits: that cron, the seed, a read-only filter in `reports.ts`, and a
find-first-empty query in `itemService.ts`).

**Consequence:** with six physical slots, every auto-completed order permanently consumes
one until the seller's locker subscription lapses — up to 90 days on the `MONTHLY_3` plan.
Six completed sales and the entire fleet is unavailable. There is also no reconcile
endpoint to recover manually (§3), so the only remedy is a direct database edit or waiting
out the subscription.

Confirmed by measurement, not by reading code:
`server/tests/holdRelease.integration.ts` creates an expired hold, runs the real service
function, and reports the slot still `OCCUPIED`.

### 6.2 No `AuditLog` row on auto-completion

Step 6 of §9's chain. Also absent. Same test reports it.

**Closed 2026-10-31:** the hold-release cron now settles through `completeOrder`, which writes
the AuditLog row (and the COMMISSION row the cron never wrote); the integration script checks it
as a hard step. `docs/decisions/sale-payout-at-purchase-price.md`.

### 6.3 `PATCH /api/users/me` field-whitelists instead of validating

Sending `{"email": "not-an-email"}` returns **200** with the field silently ignored, rather
than a 400. Safe, but surprising — and inconsistent with the Zod validation used elsewhere.
Pinned as current behaviour in `users.spec.ts`.

### 6.4 The payout formula does not match the documentation

`Analyzation.md` §8 documents a 10% platform commission with the seller receiving
`amount × 0.90`. The code computes `amount / (1 + feeRate)` with `feeRate` read from
`PlatformConfig.platform_fee_rate` (seeded at 8%).

Measured: a **₱500** order pays the seller **₱462.96**, not ₱450.

This is a *buyer-pays-fee* model, not a *seller-pays-commission* model — a different
business arrangement, not a rounding difference. The documentation is wrong; whether the
intended model is the documented one is a product question for the owner.

**Changed 2026-10-31:** the payout is no longer `amount / (1 + feeRate)` with the rate read at
settlement: the seller is paid the item's price as recorded at purchase, and the platform keeps
the rest of what the buyer paid (the same buyer-pays-fee model, now independent of later fee
changes). The ₱500 fixture above has no fee in its amount, so it now pays ₱500.
`docs/decisions/sale-payout-at-purchase-price.md`.

---

## 7. Rate limiting

| | Documented (`Analyzation.md` §7) | Actual (`server/src/index.ts`) |
|---|---|---|
| `/api/*` | not documented | 100 req / 15 min / IP |
| `/api/auth/*` | 5 req / 15 min | **20 req / 15 min** |

Both verified working (`npm run test:api:ratelimit`, 2 passing): a 429 is returned within
the window and carries standard `RateLimit-*` headers.

20/15min is a real limit and was left as-is; only the documentation is wrong. For
comparison, the sibling EcoCharge project settled on 10/15min for `/login` after a
brute-force review.

**`RATE_LIMIT_DISABLED`** was added to `index.ts` so the audit's 150+ requests do not spend
the run fighting the limiter. It requires **both** the env var **and** a non-production
`NODE_ENV`, so setting it on a production server does nothing. The limits themselves are
verified by a separate Playwright project against a server started without it.

---

## 8. WebSocket protocol — documented vs. actual

`Analyzation.md` §6 documents two paths. There are **three**.

| Path | Auth | Documented? |
|---|---|---|
| `/ws/esp` | **none** | yes |
| `/ws/admin` | JWT + (now) `role === ADMIN` | yes |
| `/ws/camera` | shared secret `?key=` | **no** — exists for the undocumented `camera_server` |

The message vocabulary is wrong in both directions.

**Documented but absent:** `IDENTIFY`, `COMMAND_ACK`, `SENSOR_DUMP`, `DOOR_OPENED` /
`DOOR_CLOSED` (as separate types), `UNLOCK` / `LOCK` / `PING` (server→ESP), `NEW_ORDER`,
`REFUND_REQUEST`, `LOCKER_ERROR`, `ESP_CONNECTED`, `ESP_DISCONNECTED`, `HOLD_EXPIRING`,
`ORDER_COMPLETED`.

**Real but undocumented:**

| Direction | Types |
|---|---|
| ESP → server | `DOOR_STATE`, `HEARTBEAT`, `STATUS_REPORT`, `PERSONAL_CODE_ENTERED` |
| server → ESP | `UNLOCK_SLOT`, `CODE_ACCEPTED`, `CODE_REJECTED`, `HEARTBEAT_ACK`, `ESP_STATUS` |
| admin → server | `UNLOCK_SLOT`, `LOCK_SLOT`, `CAPTURE_SLOT`, `REBOOT_ESP`, `TEST_SOLENOID_LOCK`, `TEST_SOLENOID_UNLOCK`, `PING` |
| server → admin | `ACK`, `ERROR`, `PONG`, `ESP_HEALTH`, `CAMERA_SERVER_STATUS`, `CAPTURE_RESULT`, `LOCKER_UPDATE`, `ORDER_UPDATE` |
| camera → server | `CAMERA_CONNECTED`, `CAPTURE_RESULT`, `CAPTURE_ERROR`, `HEARTBEAT` |

**`PERSONAL_CODE_ENTERED` matters for the redesign.** Buyer pickup codes are entered on a
physical ESP32 keypad and validated over the WebSocket — not (only) typed on the kiosk
touchscreen, as `phases/PHASE-2-page-templates.md` and `PHASE-4` both assume. Phase 4 must
design for whichever input path is real on the hardware, and `/kiosk/buy` cannot be
specified as a code-entry screen without confirming that against the physical build.

**Liveness:** the server pings every 30s and terminates sockets that miss a pong. The
firmware heartbeats every **15s** (`HEARTBEAT_INTERVAL_MS`), not the 25s documented in §11.
15s sits comfortably inside the 30s window — the margin Phase 7 §7.1 asks about is fine.

**Reconnect backoff:** §11 documents 5s→10s→20s→60s exponential backoff. The firmware uses
a **fixed 10s retry** (`WS_RECONNECT_DELAY_MS`). There is no backoff state machine.

---

## 9. What Phase 2 must do differently because of this audit

1. Build **four** more report endpoints than planned — `/reports/sales`, `/commissions`,
   `/refunds`, `/payouts` do not exist (§3.1).
2. **Do not** build `/api/reports/activity` — `/reports/audit-logs` and `/admin/audit`
   already exist. Redesign that page instead.
3. The hardware-error metric (`ADMIN-METRICS.md` §2.1) needs `LOCKER_ERROR` **persistence
   built first**, since nothing emits or stores it today.
4. `/admin/users` cannot ship a delete action — no endpoint exists.
5. `/app/sell` cannot ship an edit-listing flow — no update endpoint exists.
6. Add metrics for `CashoutRequest`, `Review` and `Wishlist`, which `ADMIN-METRICS.md`
   never saw.
7. `OrderStatus` has six values (`HELD`, `COMPLETED`, `REFUND_REQUESTED`, `REFUNDED`,
   `PARTIAL_REFUND`, `CANCELLED`), not the three §2.2 assumes.
8. `refunds` timestamps are `requestedAt` / `processedAt`, **not** `createdAt` —
   `ADMIN-METRICS.md` §5's first verification item, now resolved.

---

## 10. Running the suite

```bash
npm run test:api              # 157 checks — auth, roles, validation, webhook, WS, cron
npm run test:api:ratelimit    # 2 checks — needs a server WITHOUT RATE_LIMIT_DISABLED=1
```

Both boot what they need via Playwright's `webServer`. The hold-release integration test
shells out to `server/tests/holdRelease.integration.ts`, which needs the generated Prisma
client and so lives under `server/`. Set `EXPECT_KNOWN_GAPS=0` once §6.1 and §6.2 are
fixed and the two known gaps become hard failures.
