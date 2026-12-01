# Owner revisions, 2026-12-01: returned items, locker auto-renew, admin overview/reports, timed deactivation

Owner's list, verbatim in the session of 2026-12-01 ("User UI Revision" 1-4, "Admin UI Revision" 1-4). This records what was built,
the choices made where the list left room, and the contract changes (all additive).

## Shop / sellers

### 1. An approved refund's returned item comes off sale; the seller is told

- Until now an approved refund whose item came back to the locker put it straight back on sale (`ACTIVE`). Now (refundService
  `processRefund`): a single item goes off sale as `DRAFT` with `items.returnedDamagedAt` set, still in its locker. A stocked listing
  does not get the unit back into its stock; if that was its last unit and no other order is open, it goes off sale the same way,
  otherwise the other units stay on sale.
- The seller is notified (`REFUND_DECIDED`, "A returned item was reported damaged") with the three ways out the owner listed:
  replace it (open the locker at the kiosk with the seller code, then **Make live**: `activateItem` clears the mark), collect it at
  the kiosk, or remove the listing (**Unlist**). Removing keeps the locker until the item is collected (it is physically inside), so
  it is never offered to another seller with the item in it.
- The seller code opens such a locker (`verifySellerCode` accepts `DRAFT` + `returnedDamagedAt` + a slot).
- A denied refund is unchanged (the sale stands).
- UI: My listings shows the item as a draft with a "Returned and reported damaged" note. The admin refund page's approve dialog now
  says the item stays off sale (it used to say it goes back on sale).

### 2-4. Automatic locker renewal, low-balance notice, cancel

- `locker_subscriptions.autoRenew` (default **false** in the table, so every rental that existed before is unchanged: nobody is
  charged without having opted in) and `lowBalanceNoticeFor`. A **new** rental starts with `autoRenew = true` unless the seller
  unticks "Renew automatically" in the rent dialog (`POST /api/subscriptions {planId, autoRenew?}`, omitted = true).
- Hourly cron, before expiry (`autoRenewDue`): every ACTIVE rental with `autoRenew` ending within the hour is charged its plan
  price from the wallet (`SLOT_RENTAL`, referenced to the subscription) and extended by exactly one period from its current end.
  A conditional claim on `(id, endsAt)` makes it once per period, also against a manual renewal at the same moment.
- Not charged, and told why (once per period), when: the wallet is short of the price, or the account is not in good standing
  (unpaid penalty, unverified ID, on hold: the 2026-11-15 rule). The rental then expires at its end as before.
- A day ahead (`lowBalanceNotices`), a seller whose wallet is short of the next renewal gets "Top up to keep your locker"; My
  lockers also shows the warning on the row with a link to the wallet.
- Cancel = turn it off: `PATCH /api/subscriptions/:id/auto-renew {autoRenew:false}`; no further charges, the locker stays the
  seller's until the end of the period already paid. Turning it back on is refused while not in good standing.
- `POST /api/subscriptions/admin/run-renewals` runs what the cron runs (for tests and for an admin). It is deliberately separate from
  `expire-overdue`, whose callers expect an overdue rental to expire.

## Admin

5. Overview: the "Locker fleet" KPI tile is removed (the fleet stays on /lockers); the other tiles keep their colours.
6. Reports: the Financial Health and Users & Growth tabs are removed (their endpoints stay; nothing else calls them from the page).
7. Reports Period filter: next to 7d/30d/90d, "Custom date & time" opens From/To date-time inputs (validated: both, start before
   end, at most 366 days). `GET /api/reports/daily?from=&to=` (additive; `?days=` unchanged) returns only transactions in the
   range, by the hour for two days or less (`date` = `YYYY-MM-DDTHH:00`, `bucket: "hour"`), otherwise by day.
8. Temporary deactivation: the Deactivate dialog asks "For how long?" (until reactivated, 24 hours, 7 days, 30 days, 1 year).
   `POST /api/users/admin/:id/deactivate {reason, durationHours?}` (24 | 168 | 720 | 8760; anything else 400) sets
   `users.deactivatedUntil`. While it lasts the account is refused exactly as a deactivated one. When it ends the account is
   reactivated by itself (no admin): at its next request or sign-in (`isDeactivated` lifts it) and by a sweep every 5 minutes
   (`liftExpiredBans`), with a REACTIVATE row in its history ("reactivated automatically") and an audit entry. Reactivating by hand
   clears the end too. The user panel shows "Temporary: reactivated automatically <date>".

## Contract and data

Additive only: migration `20261201100000_auto_renew_timed_ban_returned_damaged` (two nullable columns, one boolean with a default,
one nullable column); new optional request fields; new response fields (`autoRenew`, `deactivatedUntil`, `returnedDamagedAt`,
`change.until`, `bucket/from/to`); two new routes. No field changed meaning, except the deliberate, owner-directed behaviour change
in 1 (an approved refund no longer puts the item back on sale).

## Tests

API (server dev DB): `auto-renew.spec.ts` (6), `timed-ban.spec.ts` (4), `reports-period.spec.ts` (2), `returned-damaged.spec.ts`
(3); `stock.spec.ts` and `money-returns.spec.ts` updated to the new rule in 1. Works: `works/shop/revisions-2026-12.works.spec.ts`
(rent with auto-renew on, turn it off, short-wallet warning; the returned item's note and Make live), `works/admin/
revisions-2026-12.works.spec.ts` (overview, reports tabs and custom range, 7-day deactivation). Admin baselines that these
owner-directed changes move (overview, reports, users dialog, refund approve dialog) are updated and read, not loosened.
