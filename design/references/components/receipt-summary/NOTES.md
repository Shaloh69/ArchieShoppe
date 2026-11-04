# components/receipt-summary

Order / refund receipt

Status: 2 references saved and checked.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-dribbble-transaction-receipt.png (2400x1455) | https://dribbble.com/shots/22300413-Receipts-Transaction-Details-Screen-Fintech-APP | Dribbble shot 22300413, Receipts (Transaction Details) Screen (Oluwatosin Olajide) | 2026-11-04 | yes, design only: the one shot's own image, two phones on a plain grey ground, both "Transaction Details": a check mark, "Transfer Completed!", the figure large, a promo strip, label/value rows (receiver, account, bank, method), a dashed rule, then date and ref number; a help line and "Share Receipt"; no site chrome |
| ref-02-dribbble-order-summary.png (2400x1800) | https://dribbble.com/shots/25146174-Order-Summary | Dribbble shot 25146174, Order Summary (Dmitry Sergushkin) | 2026-11-04 | yes, design only: the one shot's own image, one white "Order Summary · 3 items" card on a plain pale ground (two empty card edges above and below are part of the shot's composition): item rows with a photo tile, title, variant, qty and price; then a tinted block with Subtotal, Shipping, Tax, a rule and Total large; "Confirm Order"; no site chrome |

## What the real app needs (measured 2026-11-05: `server/src/services/orderService.ts`, `refundService.ts`, `routes/orders.ts`, `routes/refunds.ts`)

- `GET /api/orders/:id` (auth, buyer or seller only, 403 to anyone else, 404 unknown) `{ order }`: `amount` (what the buyer
  paid, item price + service fee), `status` (HELD, COMPLETED, REFUND_REQUESTED, REFUNDED, PARTIAL_REFUND, CANCELLED), `slotId`,
  `personalCode` (**the buyer's response only**; the seller's has none), `holdEndsAt`, `createdAt`, `item` (title, imageUrl,
  category), `seller`, `buyer`, `refund`, `events[]`. The **ORDER_CREATED event's `metadata` holds `{ basePrice, serviceFee,
  totalAmount }`** as charged; an older order without it is split from the item's price, exactly as the server settles it
  (`orderService.saleSplit`: seller payout = min(item price, total), fee = the rest), so no figure is invented.
- `GET /api/refunds/:id` (auth, buyer, seller or admin) `{ refund }`: `amount` (the order total), `policy` (FULL under 12 h,
  PARTIAL 12-24 h, DENY after), `buyerRefundAmount` (100% / 75% / 0), `sellerFeeAmount` (0 / 25% / 100%, paid to the seller when
  approved), `status` (REQUESTED, PROCESSING, APPROVED, PARTIAL_APPROVED, DENIED), `requestedAt`, `processedAt`, `order` (item,
  slotId, personalCode for the buyer). The reason is not stored on the row, so the receipt does not show one.
- The money: the buyer's wallet was debited `amount` at purchase; an approved refund credits `buyerRefundAmount` back; a denied
  one settles the sale (the seller is paid). The receipt says "paid from your wallet", never a card or a provider.

## What we take

- ref-01 (Transaction Details): **the result first: a status mark, a one-line outcome and the figure large, then plain
  label/value rows split into two groups by a dashed rule (what it was, then when and the reference number), then one quiet
  help line and one action.** Ours: a head with the gated status pill, the outcome in words ("Paid from your wallet",
  "Refund approved") and the figure (total paid, or amount back); the rows Locker, Pickup code (the gated code-display ticket),
  Pick up before, Seller; a dashed rule; Ordered on, Order ID; "Print receipt" as the action and a line pointing to the
  refund rules.
- ref-02 (Order Summary): **the item row with its photo tile, and a tinted money block: lines, a rule, the total largest.**
  Ours: the item (gated item-photo thumb, title, category, seller), then a paper-tinted block with Item price, Service fee, a
  rule, "Total paid" large. For a refund, the same block reads Order total, Kept for the seller, a rule, "Back to your wallet".

## What we deliberately do not take

- ref-01: the dark theme and blue button, the phone frame, the promo strip ("free transfer coins"), "Transfer Completed!"
  wording (an order is "Paid", a refund "Requested" until an admin decides), "Share Receipt" (no share target; ours prints).
- ref-02: quantity pickers, variant dropdowns, remove (x) and wishlist hearts (one second-hand item per order, nothing to
  edit after paying), Shipping and Tax lines (there are none: the locker is the delivery and the only extra is the service
  fee), "Confirm Order" (the receipt comes after paying), "Powered by Supplier".
- Never: a fee figure not read from the API, "Verified", or a refund amount before it is decided being called "refunded".

## Our states to design

- **Order, buyer:** HELD (pickup code live, pick up before), HELD past its time (late), COMPLETED (code closed),
  REFUND_REQUESTED (return code), REFUNDED, PARTIAL_REFUND, CANCELLED; an old order with no recorded split (split from the
  item price as the server does). When the code ticket shows the locker and deadline, the rows do not repeat them; the
  status is the pill in the head only.
- **Order, seller view:** no pickup code (a line says only the buyer has it), "Awaiting pickup", the money block reads
  "You receive" the item price.
- **Refund:** REQUESTED FULL, REQUESTED PARTIAL (75% back, 25% kept for the seller), APPROVED, PARTIAL_APPROVED, DENIED (past the
  window: nothing back, the sale stands).
- **Loading** (skeleton rows), **failed** (gated state-block: 403 "not yours", 404 "no such order", offline, with Try again).
- Widths: 390 (one column), 768 and 1440 (the head and money block left, the detail rows right from 768).

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On the harness's live cell (`?live=order&id=<orderId>` and `?live=refund&id=<refundId>`), throwaway buyer and seller, a real
listing bought through `POST /api/orders`:
1. **The order receipt shows the real order:** total = `order.amount` and = the wallet debit; item price and service fee =
   the ORDER_CREATED metadata and add up to the total; the pickup code = the DB's `personalCode`; locker = `slotId`; the
   status pill reads HELD as "Ready for pickup".
2. **The seller's view never shows the pickup code** (no code in the DOM) and reads the item price as what they receive.
3. **Refusals:** a third account gets the API's 403 as the failed state; an unknown id the 404; offline the offline state;
   "Try again" re-reads and draws the receipt once the network is back.
4. **The refund receipt follows the real refund:** after `POST /api/refunds` (under 12 h, FULL) it shows Requested with ₱X back;
   after the admin approves through the real route it shows Approved, the wallet is back to its pre-purchase balance, and the
   order receipt reads Refunded with the code closed.
5. **Print receipt** calls `window.print` once (stubbed), and the print stylesheet hides everything but the receipt.

## Reference comparison (read 2026-11-05: review/side-by-side-ref-01-*.png, ref-02-*.png; the harness is one tall page, so read from per-frame crops at 390, 768 and 1440 of held, late, seller, refund-partial, refund-approved, refund-denied, loading)

- **ref-01 (Transaction Details): matches the intent.** The result comes first: the status pill, the outcome in words
  ("Paid from your wallet", "Refund approved", "Pickup time over") and the figure large; then label/value rows in two
  groups split by a dashed rule (who and the refund rule, then the dates and the IDs), one quiet help line, one action
  (Print receipt). Deliberately different: a paper card, not the dark theme; the gated code ticket sits above the rows
  (the one thing a buyer needs at the kiosk); no promo strip, no "Completed!" before anything has completed, print in
  place of share. The rows never repeat what the ticket shows (locker, deadline); the status is shown once, in the head.
- **ref-02 (Order Summary): matches the intent.** The item row with its photo tile (the gated item-photo plate when there is
  no photo) and the tinted money block: two lines, a rule, the total as the largest line. Deliberately different: one
  second-hand item, so no quantity, variants, remove or wishlist; the only extra is the service fee read from the order
  (no shipping or tax); the block is reread for a refund (Order total, Kept for the seller, Back to your wallet) and a seller
  (The buyer paid, Service fee kept by UniThrift, You receive).
- Fixed after reading the crops: the late frame first still said "Paid from your wallet" beside a ticket saying the pickup
  ended (now "Pickup time over"); IDs wrapped mid-word at 768 (now 13 px, one line); a denied refund said "Kept for the seller"
  for the whole total, which is not what the server does (the sale settles normally), now "The sale stands".
- At 390 the receipt is one column: head, item, money, print, then the ticket and rows. At 768 and 1440 it is two columns.

## Evidence (2026-11-05)

- Works: `qa/tests/works/shop/components-receipt-summary.works.spec.ts` 5/5 against the real API and DB (the total, price
  and fee equal the ORDER_CREATED record and the wallet debit, pickup code = DB, locker = slot; the seller's page has no code
  anywhere in the DOM and reads ₱200 received; stranger 403 "Access denied", unknown 404 "Order not found", offline, then Try
  again draws it; a real FULL refund shows Requested, after the admin route Approved, wallet back to ₱1,000, order Refunded with
  the code closed; Print calls print once and the print media hides the page and the actions).
- Visual: harness `/harness/components/receipt-summary`, 17 frames at 390, 768 and 1440 plus reduced motion.
