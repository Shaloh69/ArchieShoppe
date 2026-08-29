# ADMIN-METRICS.md — Metrics & Views Derived From the Actual Schema

**Read this alongside `Analyzation.md` §4 (Database Schema) and §5 (API Endpoints).**
Everything below is derived from the 13 tables documented there. Nothing here requires a
schema change — every metric is a read-only aggregate query over existing columns.

**Important caveat before implementing any of this:** `Analyzation.md` §4 is a summary
table, not the literal `server/prisma/schema.prisma`. It doesn't list `createdAt`/
`updatedAt` timestamp columns explicitly, though every table almost certainly has them
(standard Prisma convention, and several existing endpoints like `/api/reports/sales`
already imply date-bucketed queries exist somewhere in the codebase). Before building any
metric below that depends on a timestamp or a specific JSON field name inside
`extractedFeatures` / `classificationResult` / `metadata`, **open the real
`server/prisma/schema.prisma` and the real `classificationService`/`hybrid.py` output
shape and confirm the field exists under the name assumed here.** Where this doc guesses
at a field name, it says so — treat those as "verify, don't assume" flags, not settled
fact. This verification is folded into Phase 2's admin work (§2.1) as an explicit step,
not an afterthought.

**Scope note per `CLAUDE.md` §2:** every endpoint proposed below is a new read-only `GET`
under `/api/reports/*`, admin-only, following the exact auth/response pattern the five
existing report endpoints already use. None of them write data, none of them touch
schema. This whole document IS the explicit proposal `CLAUDE.md` §2 requires before
adding an endpoint — these are pre-approved, not a "stop and ask" case.

---

## 1. What the existing 5 report endpoints already cover (don't rebuild these)

`Analyzation.md` §5: `/api/reports/overview` (KPIs), `/sales` (by date), `/commissions`,
`/refunds` (summary), `/payouts`. These stay as-is and anchor the `/admin` overview page.
Everything below is what's genuinely missing.

## 2. New metric groups, by source table

### 2.1 Locker fleet — utilization & hardware health (`locker_slots`, `locker_events`)
This is the single biggest gap. UniThrift has exactly **6 physical slots** — that's a
hard capacity ceiling no report currently measures against.

- **Slot utilization %** — of the time window queried, what fraction was each slot
  `OCCUPIED`/`LOCKED` vs. `EMPTY`. Requires `locker_events` timestamped state-change rows
  per slot (verify the timestamp column name) — compute duration between consecutive
  events per `slotId`.
- **Fleet-wide occupancy right now** — simple live count of slots not `EMPTY`, as a
  percentage of 6. Cheap, high-value, belongs on the `/admin` overview page as a KPI card
  next to the existing ones, not buried in a sub-page.
- **Average item dwell time per slot** — average duration between a slot going
  `OCCUPIED` and returning to `EMPTY`, i.e. how long items actually sit before pickup —
  directly informs whether 6 slots is enough capacity or a bottleneck.
- **Turnover count per slot** — how many times each slot cycled `EMPTY→OCCUPIED→EMPTY` in
  the period — identifies whether the fleet is being used evenly or if some slots are
  effectively idle (e.g., a slot always picked last, or an unreliable one people avoid).
- **Out-of-service incidents & duration per slot** — `locker_events` rows where
  `eventType` reflects `OUT_OF_SERVICE`/`IN_SERVICE` (per the state machine in
  `Analyzation.md` §9) — count and total downtime per slot, surfaces a physically
  failing lock before it becomes a recurring complaint.
- **Hardware error rate** — the WebSocket protocol has a `LOCKER_ERROR` message type
  (`Analyzation.md` §6, e.g. `actuator_timeout`) broadcast to the admin browser live.
  **Verify whether these are currently persisted to `locker_events` at all** — if the
  admin WS handler only broadcasts them live and never writes a row, that's a small,
  explicitly-scoped backend addition proposed here: persist `LOCKER_ERROR` events to
  `locker_events` with `source: ESP32` so they're queryable historically, not just visible
  if an admin happened to be watching the live feed when it happened.
- **New endpoint:** `GET /api/reports/lockers` — returns per-slot utilization, dwell
  time, turnover count, and error/downtime stats for a given date range.

### 2.2 Order funnel & velocity (`orders`, `order_events`)
- **Order status distribution** — count by `status` (HELD/COMPLETED/CANCELLED) — the
  cancellation rate specifically is a real health signal the current reports don't
  surface directly (commissions/payouts only count completed orders).
- **Hold-to-completion time** — distribution of `holdEndsAt - createdAt` actually
  observed vs. the fixed 24h policy — mostly useful to confirm the auto-release cron
  (`Analyzation.md` §9) is firing on schedule and not silently lagging.
- **Time-to-sale per item** — from item listing to order completion (needs `items`
  timestamp + the `order_events` row for the completion event, or the order's own
  `createdAt`) — median and distribution, split by category, tells sellers/admins which
  categories move fast vs. sit.
- **Order volume by hour-of-day / day-of-week** — a heatmap of when orders actually get
  placed and when kiosk pickups happen — directly useful for the physical side of this
  business (when foot traffic peaks, whether kiosk maintenance windows are safe to
  schedule).
- **New endpoint:** `GET /api/reports/orders-funnel` — status distribution, hold timing
  stats, time-to-sale by category, hour/day volume heatmap data.

### 2.3 Trust & verification pipeline (`refunds`, `camera_captures`)
This is UniThrift's actual differentiator (the hybrid CV verification pipeline,
`Analyzation.md` §10) — surfacing how well it performs is both an operational metric and
a genuine selling point to show stakeholders, not just internal ops data.
- **Placement quality-gate rejection rate** — from `camera_captures` where
  `captureType = PLACEMENT`, what fraction fail the blur/brightness quality gate before
  even reaching classification (verify this outcome is stored in `classificationResult`
  or a separate status — check the actual shape).
- **Refund classification score distribution** — from `refunds.classificationResult`,
  bucket by the three documented thresholds (`Analyzation.md` §10: ≥85% auto-approve,
  60–84% pending review, <60% auto-deny) — shows what fraction of refund decisions are
  fully automated vs. need a human, which is exactly the kind of thing an admin dashboard
  for this system should lead with.
- **Admin override rate** — of refunds that landed in the 60–84% "pending" bucket, what
  fraction did an admin actually approve vs. deny (`refunds.status` vs. the
  `classificationResult` score) — measures whether the model's uncertainty band is
  well-calibrated over time.
- **New endpoint:** `GET /api/reports/verification` — quality-gate rejection rate,
  classification score histogram, admin-override rate on the pending band.

### 2.4 Inventory & catalog health (`items`, `locker_subscription_plans`)
- **Category/condition breakdown** — straightforward `GROUP BY category`, `GROUP BY
  condition` counts and average price — useful for both admin insight and could later
  feed a "trending categories" widget on the buyer-facing landing page.
- **Aging inventory** — items still `ACTIVE`/unsold past some threshold (e.g. 14 days) —
  surfaces stale listings, which for a *physical locker* business also means a slot is
  being tied up by something not moving.
- **Subscription plan mix** — which of the 5 documented plans (`WEEKLY_1`, `WEEKLY_2`,
  `MONTHLY_1`, `MONTHLY_2`, `MONTHLY_3`) sellers actually pick, and plan revenue —
  currently invisible in any of the 5 existing reports.
- **Items nearing `subscriptionEndsAt`** — an operational worklist, not just a metric:
  which listings are about to expire their locker rental, so admin/seller can be notified
  before the slot needs reclaiming.
- **New endpoint:** `GET /api/reports/inventory` — category/condition breakdown, aging
  inventory list, subscription plan mix, expiring-soon list.

### 2.5 Financial health beyond sales/commissions (`users.walletBalance`, `wallet_transactions`, `paymongo_payments`)
- **Total platform float** — `SUM(users.walletBalance)` across all users — this is money
  the platform currently owes back to users sitting in wallets; existing `/commissions`
  and `/payouts` reports don't surface this liability at all, and it's the kind of number
  that matters a lot more once real money is flowing on a self-hosted system with no
  payment-provider dashboard fallback.
- **Top-up volume trend** — `wallet_transactions` filtered to `TOP_UP` type, by date.
- **PayMongo payment success/failure rate** — from `paymongo_payments.status` — a stuck
  or frequently-failing checkout flow is exactly the kind of thing that should be visible
  on a dashboard, not discovered from a support complaint.
- **New endpoint:** `GET /api/reports/financial-health` — platform float, top-up trend,
  payment success rate. (Deliberately separate from `/commissions` and `/payouts`, which
  are about revenue the platform earns — this is about liabilities and payment
  reliability, a different question.)

### 2.6 Users & growth (`users`)
- **Signups over time**, split by role (BUYER/SELLER/ADMIN).
- **Verified vs. unverified split** — `isVerified` — an unverified-heavy user base is a
  trust/fraud signal worth watching on a campus marketplace specifically.
- **Top sellers by completed sales / top buyers by spend** — a simple leaderboard, useful
  both for admin insight and as a possible future "top sellers" trust signal on the
  public site.
- **Repeat-usage rate** — fraction of buyers/sellers with more than one completed order —
  distinguishes one-off users from people actually adopting the platform.
- **New endpoint:** `GET /api/reports/users` — signup trend by role, verification split,
  top sellers/buyers, repeat-usage rate.

### 2.7 Admin activity feed (`audit_logs`)
- Not a metric — a live, filterable feed of recent `audit_logs` rows (`type`, `actor`,
  `entity`, `action`), most-recent-first. Every admin action already gets logged per
  `Analyzation.md` §4 — none of it is currently visible anywhere in the admin UI per the
  route list in `Analyzation.md` §16/`PHASE-2-page-templates.md`. This is pure upside:
  the data already exists, it's just not surfaced.
- **Reuses `GET /api/audit-logs` if it already exists** (check first — `Analyzation.md`
  §5 doesn't list one explicitly, so this may itself be a small new endpoint:
  `GET /api/reports/activity` with pagination and `type`/`actor` filters).

---

## 3. New/expanded admin routes (feeds into `PHASE-2-page-templates.md` §2.1)

- **`/admin` (overview) — expand, don't replace.** Add fleet-occupancy-right-now and
  platform-float KPI cards alongside the existing overview KPIs from
  `/api/reports/overview`. This page should answer "is everything OK right now" at a
  glance — physical capacity and financial liability both belong in that glance.
- **`/admin/lockers` — expand.** The 6-slot status grid from the original plan gets
  utilization %, dwell time, and error-history data per slot (§2.1), not just live status.
- **`/admin/analytics/orders`** *(new)* — funnel, hold-timing, time-to-sale, hour/day
  heatmap (§2.2).
- **`/admin/analytics/verification`** *(new)* — the CV pipeline dashboard (§2.3). Worth
  building well — this is the page you'd actually show someone evaluating the system.
- **`/admin/analytics/inventory`** *(new)* — category/condition breakdown, aging
  inventory, subscription plan mix (§2.4).
- **`/admin/reports` — expand.** Add the financial-health view (§2.5) as a tab alongside
  the existing sales/commissions/refunds/payouts tabs, and the users/growth view (§2.6)
  as another tab — consolidate rather than proliferating more top-level nav items than
  necessary.
- **`/admin/activity`** *(new)* — the audit log feed (§2.7).

## 4. Chart type per metric (feeds into `TEMPLATE-LINKS.md` and Phase 1 tokens)
- Time-series (signups, top-ups, order volume, sales) → line/area chart
- Category/condition/status breakdowns → horizontal bar chart (reads better than pie for
  more than ~4 categories, and this project has several 5–6-category breakdowns)
- Slot utilization → a 6-cell grid with a fill-percentage bar per cell, not a generic
  chart — this should visually echo the physical 6-locker layout, same as the live
  status grid, so utilization data and live state read as one coherent object rather than
  two disconnected widgets
- Order volume by hour/day → a calendar-style heatmap
- Classification score distribution → histogram (bar chart with score buckets on the
  x-axis, colored by the three decision-threshold bands from `Analyzation.md` §10 — this
  is a good place to actually use the `--color-success`/`--color-warning`/`--color-danger`
  tokens from `CLAUDE.md` §3 meaningfully, not decoratively)
- Audit log feed → simple reverse-chronological list, no chart

## 5. Verification checklist (do this before implementing anything above)
- [ ] Open the real `server/prisma/schema.prisma` — confirm actual column names,
      especially timestamps, on `locker_events`, `order_events`, `orders`, `items`,
      `refunds`, `wallet_transactions`
- [ ] Inspect a real `classificationResult` JSON payload (from `refunds` or
      `camera_captures`, or from `python_server/app/models/schemas.py`) — confirm the
      actual key holding the numeric score used for the 85%/60% thresholds
- [ ] Confirm whether `LOCKER_ERROR` WS events are currently persisted anywhere — if not,
      scope the small persistence addition described in §2.1 explicitly before building
      the hardware-health metric on top of data that doesn't exist yet
- [ ] Confirm whether an audit-log-listing endpoint already exists before assuming
      `GET /api/reports/activity` needs to be built from scratch (§2.7)
