# components/order-timeline

Order and refund status timeline

Status: 2 references saved and checked.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-dribbble-dtail-tracking.png (1600x1200) | https://dribbble.com/shots/6549448-Notifications-Tracking-Screens | Dribbble shot 6549448, Notifications & Tracking Screens (Pedro Tribizon, Dtail Studio) | 2026-11-04 | yes, design only: the one shot's own image, two phones on a plain blue-grey ground; the right one ends in "Tracking History", a vertical dotted line with a check per step, each step a small grey date-time over a bold sentence ("Your package was picked up"), the next step faded; no site chrome |
| ref-02-moj-timeline.png (1480x1290) | https://design-patterns.service.justice.gov.uk/components/timeline/examples/default | MOJ Design System, Timeline component (default example) | 2026-11-04 | yes, design only: the component alone, cropped to `.moj-timeline`: a solid left rule with a tick per event, newest first, each a bold title with "by <who>", the date and time under it, then a sentence, a link or a details toggle; no page header, nav or docs text |

## What the real app has (measured 2026-11-05: `server/src/services/orderService.ts`, `refundService.ts`)

- `GET /api/orders/:id` gives `events[]` (oldest first) from `order_events`. Only three events are ever written:
  **ORDER_CREATED** (the buyer paid, actor = buyer), **ORDER_COMPLETED** (an admin completed it, or a denied refund settled
  the sale: actor = the admin or SYSTEM), **HOLD_EXPIRED_AUTO_COMPLETE** (the 24 h hold ran out and the cron settled it,
  actor SYSTEM). The order also has `holdEndsAt` (the step still to come while HELD) and, if any, `refund` with
  `requestedAt`, `processedAt`, `status`, `policy`.
- A kiosk pickup is **not** an order event (it is an audit-log row the shop cannot read), so the timeline never claims
  "Picked up": the sale completes when an admin completes it or the hold runs out (status-pill: COMPLETED is never
  "Picked up"). No new endpoint: everything the timeline says is in the order response.

## What we take

- ref-01 (Dtail Tracking History): **a vertical line with a mark per step, each step a small date-time over one plain
  sentence, the step still to come drawn faded.** Ours: newest last (ref-01's reading order, the way a buyer follows an
  order), each step a gated icon in a circle on the line, "Wed 4 Nov, 2:00 PM" small over "You paid ₱472.50 from your
  wallet"; while HELD, the next step faded: "Pick up before Thu 5 Nov, 2:00 PM".
- ref-02 (MOJ Timeline): **a solid rule, a bold title with who did it, the date, then a sentence of detail.** Ours: each step
  has a bold title ("Paid", "Refund asked", "Refund approved", "Sale complete") with "by you", "by an admin" or "automatically"
  in muted text, then the date, then one sentence (the amount, the refund rule, where the money went).

## What we deliberately do not take

- ref-01: the map, the courier card, the call and heart buttons, the red brand colour, "Est. delivery" (there is no
  delivery: the buyer collects from the locker).
- ref-02: newest-first order (a buyer reads an order forward), the "View application" links and details toggles inside
  steps (one sentence is all an order step needs), the government blue.
- Never: "Picked up", "Delivered" or "Verified" (nothing records them), a step the API did not record, or a time not from
  the API.

## Our states to design

- Order HELD (Paid, then the faded "Pick up before"), HELD past its time (the next step reads "Pickup time ended",
  caution), COMPLETED by an admin, COMPLETED automatically (hold ran out), REFUND_REQUESTED (Paid, Refund asked, faded
  "Waiting for an admin"), REFUNDED / PARTIAL_REFUND (Paid, Refund asked, Refund approved with the amount back), refund
  DENIED (Paid, Refund asked, Refund denied, Sale complete), CANCELLED.
- Seller view: the same steps from the other side ("The buyer paid", "Your share ₱450.00 reaches your wallet").
- Loading (three skeleton steps), failed (gated state-block).
- Widths: 390, 768, 1440 (the timeline is one column at every width, max 40rem).

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On the harness's live cell (`?live=order&id=<orderId>`), throwaway buyer and seller, a real listing bought through
`POST /api/orders`:
1. **A fresh order** shows exactly one recorded step (Paid, with the DB's ORDER_CREATED time and `order.amount`) and the
   faded next step with `holdEndsAt`.
2. **An admin completing it** through the real route adds "Sale complete, by an admin" on the next read; the faded step goes.
3. **A refund through approval:** after `POST /api/refunds` the timeline shows "Refund asked" with the policy; after the
   admin approves, "Refund approved" with `buyerRefundAmount`; the order of steps follows the times.
4. **A denied refund** (policy DENY set in the local DB, the window passed) shows "Refund denied" and "Sale complete".
5. **The seller's view** shows the seller's wording and never the pickup code; a stranger gets the failed state (403).

## Reference comparison (read 2026-11-05: review/side-by-side-ref-02-moj-timeline.png at 768, all 14 frames legible; ref-01 at 390 and frame crops at 390 and 1440)

- **ref-01 (Dtail Tracking History): matches the intent.** A vertical line with a mark per step, the small date-time over a
  plain sentence, oldest first, and the step still to come drawn faded (dashed ring, dashed line into it, muted text).
  Deliberately different: the gated icons in the marks instead of one tick for all, paper tones not red, no map or courier.
- **ref-02 (MOJ Timeline): matches the intent.** A bold title with who did it in muted text ("by you", "by an admin",
  "automatically"), then the date, then one sentence. Deliberately different: oldest first; no links or details toggles in
  a step; a mark per step instead of MOJ's tick on a solid bar.
- Caution (pickup time ended) and critical (refund denied) marks carry their colour and their own glyph, never colour alone.
- Fixed after reading: the Paid step first said "The item waits in locker A3", which stayed on completed and refunded orders;
  the locker now lives only in the step to come.

## Evidence (2026-11-05)

- Works: `qa/tests/works/shop/components-order-timeline.works.spec.ts` 4/4 against the real API and DB (fresh order: Paid at the
  DB's ORDER_CREATED time + the faded pickup step; admin complete adds "Sale complete by an admin", no "picked up" anywhere;
  a real FULL refund adds Refund asked, Waiting for an admin, then Refund approved with the amount, times in order; an order
  moved 25 h back in the local DB gets the real DENY: Refund denied automatically + Sale complete automatically; seller wording,
  no pickup code in the DOM; stranger 403 "Access denied").
- Visual: harness `/harness/components/order-timeline`, 14 frames at 390, 768 and 1440 plus reduced motion.
