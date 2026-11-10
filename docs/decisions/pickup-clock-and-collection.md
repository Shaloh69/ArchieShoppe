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
