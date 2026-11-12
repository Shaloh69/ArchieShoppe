# The order clock runs from the pickup; a rental that ends with the item inside

**Date:** 2026-11-11 (session 18), Phase 5E E11.15 + E11.22 (+ the parts of E11.21 that depend on them). **Owner:** the open
choices are "for your recommendation": 48 h to pick up, 24 h to report a problem after pickup, 7 days to collect after a rental.
Status: DECIDED, to build (API test first).

## What happens today (measured in the code)

- A purchase is HELD with `holdEndsAt = purchase + 24 h`. A pickup changes nothing on the order. Every 5 minutes the hold
  release completes every HELD order past `holdEndsAt` and pays the seller, collected or not; the pickup code then stops working.
- A refund is possible only while HELD and its policy is clocked from the PURCHASE (100 % < 12 h, 75 % < 24 h, else denied).
- When a listing's rental ends, the hourly job sets an unsold listing REMOVED and its locker EMPTY, with the item still inside.
- Nothing records "dropped off" or "picked up": the locker's status is only its door (LOCKED / UNLOCKED).

## How others do it (session 18 research, sources in the phase file Batch D)

The inspection clock starts at receipt and the seller is paid after it (Shopee PH, Mercari, Vinted); locker operators remind
before the pickup deadline and return + refund after it (InPost 3 days with a reminder 24 h before, USPS 5 days with two
reminders, Amazon Locker 3 days then auto-return and refund); consignment shops give 5 to 14 days to collect unsold items after
notice, then donate them.

## Decision

**Evidence the system will use** (no new hardware): *picked up* = the first BUYER locker opening for the order whose unlock
command was delivered (`locker_openings.delivered`); *dropped off* = a SELLER opening for the item that was delivered, or its
drop-off photo (`camera_captures`, DROPOFF).

**E11.15 the order clock**
1. Additive nullable `orders.pickedUpAt`, set by that first delivered BUYER opening (the kiosk pickup route).
2. `holdEndsAt` keeps its meaning, "when this hold ends": at purchase it is the **pickup deadline, purchase + 48 h**; at pickup
   it becomes **pickedUpAt + 24 h**, the inspection window. Clients that show it keep working; the shop's words change ("pick up
   by", then "report a problem by").
3. Reminders (in-app now, email with E11.24): 24 h and 2 h before the pickup deadline; one per order (deduplicated by an order
   event).
4. At the deadline:
   - **picked up** → the sale completes as today (seller paid, commission recorded), now 24 h after the pickup;
   - **not picked up** → like Amazon Locker: **the order is cancelled and everything the buyer paid goes back to the wallet**
     (the E11.19 cancel path, `ORDER_CANCELLED` event with `by: 'SYSTEM'`, reason "not collected"), the item goes back on sale in
     its locker, buyer and seller notified, and it counts toward REPEAT_NO_SHOW (E11.21: 3 in 30 days → restriction until review).
5. Refund policy from the pickup: 100 % within 12 h of pickedUpAt, 75 % until the inspection window ends (24 h); before a pickup
   the buyer cancels (free) instead.
6. Optional "All good" (buyer): completes the sale early, like Shopee's "Order Received".

**E11.22 a rental that ends with the item inside**
1. Reminders 3 days and 1 day before a listing's rental ends: renew, or collect it.
2. At the end, an unsold listing that was dropped off becomes `awaitingCollectionSince = now` (additive nullable on items): off
   sale, the locker is NOT emptied and is never offered to another seller; the seller's code still opens it for a COLLECT opening
   (an opening role, or SELLER with the item), which clears the flag and frees the locker. A listing never dropped off is removed
   and its locker freed as today.
3. While awaiting collection, UNCOLLECTED_ITEM accrues ₱10 a day up to ₱100 (config `penalty_uncollected_daily/_cap`, E11.21).
4. After **7 days**, admin /lockers shows "Clear this locker": an emergency opening with a reason, the item recorded as taken to
   the counter, the locker freed. What the counter does with it (hold, donate) is the owner's policy, written in the shop's help
   page (E11.8 /help).

**E11.21 NO_DROP_OFF**: an approved listing with no drop-off evidence 48 h after approval: ₱20, off sale, locker freed, seller
notified.

## Contract

All additive: two nullable columns (`orders.pickedUpAt`, `items.awaitingCollectionSince`), new order events, new notification
kinds already added (`ORDER_CANCELLED`, `PENALTY_ISSUED`, …). `holdEndsAt` keeps its name, type and meaning ("when the hold
ends"); only its value changes (48 h before pickup, 24 h after). No field removed or renamed.

## Tests to write first (qa/tests/api-audit/pickup-clock.spec.ts, collection.spec.ts)

Pickup sets pickedUpAt and moves holdEndsAt; no pickup by the deadline cancels and refunds in full (books unchanged), the code
stops, the item is back on sale, REPEAT_NO_SHOW counted; a picked-up order completes 24 h after pickup and pays the seller once
(race with "All good" and an admin "complete"); refund policy from pickedUpAt; reminders once each; a rental ending with the item
inside keeps the locker, the seller's code opens it to collect, UNCOLLECTED_ITEM accrues to the cap, never-dropped-off frees the
locker and charges NO_DROP_OFF.

## Built (session 19, 2026-11-11)

**E11.15** API `5fda4db` (session 18); shop /history `21ecc6b`: "Pick up by", then a "Picked up" pill, "Report a problem by" and All
good; the seller sees the day the payout lands.

**E11.22** `server/src/services/collectionService.ts`:
- *Dropped off* = a delivered SELLER opening for the listing, or a PLACEMENT capture (`droppedOff`).
- At the end of a rental (`expireOverdue`, and the legacy sweep `expireLegacyListings` for listings without a subscription, which
  the hourly cron used to run inline): a dropped-off ACTIVE listing goes REMOVED with `awaitingCollectionSince = now` and **keeps
  `items.slotId`**, so `freeSlot` (which skips any locker holding a listing) never offers it; the seller is told (RENTAL_ENDING). A
  listing never dropped off leaves as before. `releaseStrandedSlots` and `end()` skip a listing awaiting collection.
- The seller's code (`POST /api/items/verify-seller-code`) also matches a listing awaiting collection; the response gains
  `collect` and `collected` (additive). Only a DELIVERED opening collects: the listing leaves the locker, which goes EMPTY unless
  the seller still rents it (audit COLLECTED_BY_SELLER). Never while an order still needs the locker.
- A renewal (or an admin extension) puts a listing awaiting collection under that subscription back on sale in the same locker.
- **Also found and fixed in the same pass:** a seller removing a dropped-off listing (`DELETE /api/items/:id`) freed the locker
  with the item inside, the same physical bug; it now keeps the locker awaiting collection. Not dropped off: unchanged.
- Reminders 3 days and 1 day before an ACTIVE rental ends, once each (deduplicated by a RENTAL_REMINDER_3D / _1D audit row on
  the subscription); RENTAL_ENDING, href /lockers.
- Admin: `GET /api/subscriptions/admin/awaiting-collection` (oldest first, `clearableAt`, `clearable`, `collectDays`) and
  `POST /api/subscriptions/admin/collection/:itemId/clear` `{ reason }` (5-500 chars): 409 before 7 days or while an order needs
  the locker, 404 when not awaiting; unlocks the door (an ADMIN opening for the listing, filmed like every opening), frees the
  locker, audits COLLECTION_CLEARED with the reason, tells the seller. `POST /admin/expire-overdue` also runs the legacy sweep
  and returns `awaitingItemIds` and `legacy` (additive).
- No migration: `items.awaitingCollectionSince` and RENTAL_ENDING came with 20261111030000.
- UNCOLLECTED_ITEM accrual (₱10/day, cap ₱100) is E11.21, built on `awaitingCollectionSince`.

Tests: `qa/tests/api-audit/collection.spec.ts` (runs the hourly jobs through `server/tests/rentalExpiry.once.ts`).

## Built (session 20, 2026-11-12)

**E11.14** `penaltyService.issue` tells the person charged (PENALTY_ISSUED: the amount, the reason, a hold if there is one; a
zero-fee kind recorded as waived with no hold tells nobody), `waive` tells them (PENALTY_DECIDED), `stockService.resolve` tells the
seller who reported (STOCK_REPORT_DECIDED: "charged to the person who opened the locker" or "nobody was charged", never who). A
person paying their own penalty from the wallet is not told (their own action); a GCash proof accepted already told them
(PAYMENT_DECIDED). Test: `qa/tests/api-audit/penalty-notifications.spec.ts`.

**E11.21** `server/src/services/systemPenaltyService.ts`, run by the hourly cron and by `POST /api/subscriptions/admin/expire-overdue`
(additive `penalties` in the response):
- *NO_DROP_OFF*: an ACTIVE listing, approved 48 h or more ago, with no order and no drop-off evidence, goes REMOVED (with the reason
  the seller reads), leaves the locker (it frees unless the seller still rents it) and the seller gets ₱20 (`penalty_no_drop_off_fee`).
  The approval time is the new nullable `items.activatedAt` (migration `20261112100000_item_activated_at`, set by `activateItem`);
  listings approved before it existed have none and are **never charged**, so deploying this cannot penalise live listings.
- *UNCOLLECTED_ITEM*: ₱10 per full day since `awaitingCollectionSince`, capped at ₱100 in all, one penalty row per day (each can be
  waived alone, and the rows already written are what stops a day being charged twice). The seller is told on the first day and at
  the cap, not daily. Stops when the item is collected or cleared.
- *REPEAT_NO_SHOW*: 3 (`penalty_no_show_limit`) orders cancelled "not collected" (order event reason NOT_COLLECTED) in 30 days put the
  buyer on hold (no fee). Only no-shows after the buyer's last REPEAT_NO_SHOW count, so a lifted hold starts over.
Test: `qa/tests/api-audit/system-penalties.spec.ts` (4/4).
