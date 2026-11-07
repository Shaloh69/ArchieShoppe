# Locker subscriptions, reuse/replace, stock, recording while open, listing chat, and their admin (owner, 2026-11-08)

Owner: "also add when a seller can sell multiple items in one Locker but only one type of item. Like If i posted Resistors i can
add 5 resistors in stock etc. Sellers can also check stock and add stock open the locker if stock is correct and will report and
check the last user that stealed. Also adding to the kiosk when the locker is open A Live video Feed recording Everytime the Seller
and admin can check if how many items are really taken out"

Status: PLANNED (recorded 2026-11-08 during session 10; not started). Queued after the return process in docs/PROGRESS.md.

## What it asks for

1. **Stock**: a listing is one kind of item with a quantity (5 resistors) in one locker. A buyer buys N of them (N ≤ stock);
   the listing stays on sale until the stock reaches 0.
2. **Seller restock and stock check at the kiosk**: with the seller code, the seller opens the locker, adds units (stock +k) or
   counts what is there. If the count is lower than the system's stock, it becomes a **stock discrepancy report**.
3. **Who took it**: a report lists the locker openings since the last confirmed count (buyer pickups with the quantity each paid for,
   returns, seller visits, admin opens), each with its recording, so the seller and admin can see who took more than they paid for.
4. **Recording every time a locker is open**: the slot's camera records from unlock until the door is closed (or a fixed window,
   since the door pins have no pull-ups yet), stored and linked to that opening; shown on the kiosk while open ("Recording") and
   playable by the seller (their own locker only) and the admin.


## Added the same day: locker subscriptions a seller owns and reuses

Owner: "Also add that if a seller wants to sell a new kind of item and already has a locker subscribed they can use that instead
of buying a new subscription. Add also a subscriptions page to check and manage subscriptions. Every User can have multiple Locker
Subscriptions."

5. **A subscription is the seller's, not the listing's.** Today the plan is paid per item (`Item.subscriptionPlanId`, the slot
   assigned on activation, released when it sells or expires). New: a `LockerSubscription` (user, slot, plan, startsAt, endsAt,
   status ACTIVE/EXPIRED/CANCELLED). A user can hold several at once (one per locker).
6. **Reuse on a new listing.** The sell form offers "Use my locker S-03 (12 days left, empty)" next to "Rent a new locker". A
   locker holds one kind of item at a time (point 1), so only a subscription whose locker is empty, or holds stock of the same
   listing, can take it. Reusing charges nothing; a new rental charges the plan as today.
7. **Subscriptions page** (shop, new; references first): every locker the user rents, days left, what is in it (listing, stock),
   renew/extend (charges the plan again), end early (no refund unless the owner decides otherwise), the history of past rentals.
   Admin: the subscriptions per user and per locker (from the template, a new admin page).

Design questions for 5-7: today's listings keep working (existing items without a subscription row are migrated to one, additive:
a new table filled from current ACTIVE items, `Item.lockerSubscriptionId` nullable); the expiry cron moves from items to
subscriptions (an expired subscription with stock still inside: the seller is told to collect, as today); what renewal costs and
whether an early end refunds anything are owner decisions (money).


## Added the same day (3): replace a listing, live chat, admin for all of it

Owner: "Can reuse and can Replace and overwrite the old listing if the seller wishes. Add Live Chat to the Listings to the sellers
and buyers as well. Base on these new features update the admin accordingly to manage all of these."

8. **Replace a listing in a subscribed locker.** Choosing "Use my locker" on the sell form when that locker already holds a listing
   offers: add stock (same item), or **replace it**: the old listing is taken off sale (status ENDED, kept for history, its orders
   and payouts untouched; it can never be replaced while it has a HELD or REFUND_REQUESTED order), the seller collects the old
   units at the kiosk (an opening, recorded), and the new listing goes to admin approval in the same locker on the same
   subscription, no new charge. "Overwrite" means the locker and subscription move to the new listing; the old row is not
   deleted (orders, refunds and the money books point at it).
9. **Live chat on listings.** A buyer can message the seller from the item page; one thread per (listing, buyer); both see it in a
   Messages page in the shop, with unread counts and the notifications feed. Real time over the existing WebSocket server (a new
   `/ws/chat` channel, authenticated with the user's token; messages stored in new `ChatThread` / `ChatMessage` tables, REST to
   load history). Rules: a warning before sending anything that looks like a 6-character pickup or seller code (a code shared in
   chat lets someone else open the locker), report a message, block a user, rate limit, text only at first (photos later).
10. **Admin for all of it** (new admin pages built from the template, admin's existing pages keep their look): Subscriptions
    (per user and per locker: extend, end, see history), Stock and counts (each multi-unit listing's stock, counts, discrepancy
    reports to resolve), Locker openings and recordings (who opened what, when, quantity expected, the clip), Replaced/ended
    listings (history), Chat moderation (reported messages, threads by listing or user, mute/block). Each with its endpoints
    (admin-only, API-tested), works spec and 390/768/1440 baselines and a gate.

Order of work, revised: (1) subscriptions + reuse/replace (schema first, money invariants), (2) stock + quantity orders, (3)
openings + recording (camera_server), (4) chat, (5) the admin pages for each as its backend lands, not at the end.

## The design questions to settle before code (points 1-4) (each changes money or schema)

- **Orders**: `Order` gains `quantity` (nullable column, default 1 meaning today's behaviour) and `amount` stays the total. The
  purchase transaction decrements `Item.stock` conditionally (`stock >= quantity`) instead of flipping ACTIVE → PENDING; the item
  is PENDING/SOLD only at 0. Payouts, commission and refunds (FULL/PARTIAL) scale with the order's own amount, so the settlement
  invariants stay per order. A refund returns its units to stock only when the item is back (kiosk return, see
  kiosk-return-process.md).
- **Item**: `stock Int?` (null = 1, today's listings unchanged). The locker plan is still per listing (one locker, one kind).
- **Openings**: a new `LockerOpening` table (slot, who: BUYER/SELLER/ADMIN/RETURN, order or item, quantity expected, openedAt,
  closedAt, recording path). Today UNLOCK_SLOT leaves only an audit row.
- **Stock counts**: a new `StockCount` table (item, counted by seller, expected, counted, at); a shortfall opens a report for the
  admin with the openings since the previous count.
- **Recording**: camera_server records a clip on a new `RECORD_SLOT {slotId, cameraIndex, seconds, openingId}` WS message (additive)
  and uploads it like a capture. Constraint already measured on the kiosk PC: only one USB camera streams at a time (DSHOW refuses
  a second while one runs), so a recording blocks the browser preview and other captures on that slot until it ends. The kiosk shows
  the live feed from the same stream, not a second one. Storage size and retention need a decision (e.g. 640x480 MJPEG, 30 s, keep
  30 days).
- **Privacy**: recordings show the people using the locker. The admin and the listing's own seller only; never the buyer list or
  other sellers; a retention limit; a notice on the kiosk while recording. Check with the owner before it goes live.

## Order of work (each through the normal rules)

1. Migration (`LockerSubscription` filled from current listings, nullable `Item.lockerSubscriptionId`, `Item.stock`,
   `Order.quantity`, `LockerOpening`, `StockCount`) on the local DB; API tests first for the
   purchase-with-quantity race, settlement and refund invariants.
2. Shop: subscriptions page (new), sell form "use my locker" or rent new, quantity, item page "N in stock" and a quantity picker, My Listings stock + restock + counts + reports.
3. Kiosk: seller restock/count flow (new pages, references first), buy with quantity, "Recording" while open.
4. camera_server RECORD_SLOT + upload; admin: openings and recordings per locker (a new admin page from the template), reports.
5. Hardware check on the kiosk PC: a real opening recorded and played back.
