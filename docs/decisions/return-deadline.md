# The return deadline (Phase 5E E1.1, 2026-11-08)

Owner, 2026-11-08: "The Return Process" (phases/PHASE-5E-marketplace-features.md E1). Builds on
docs/decisions/kiosk-return-process.md, which made a kiosk return move the refund REQUESTED -> PROCESSING.

## The gap

A refund the buyer asked for but never followed by bringing the item back stayed REQUESTED forever: the order sat in
REFUND_REQUESTED, the seller was never paid, and nothing but an admin's manual deny ever settled it.

## The rule

- **Window:** `return_window_hours` in `platform_configs`, default **24**, clamped 1 to 168, counted from `refund.requestedAt`.
- **Expiry:** a refund still **REQUESTED** past the window becomes **DENIED** with `adminNotes = "Not returned in time"`, one
  `RETURN_EXPIRED` order event (actor SYSTEM, `{refundId, windowHours}`), and the sale settles exactly like an admin deny:
  `completeOrder(..., ['REFUND_REQUESTED'])`, so the item is SOLD, one SELLER_PAYOUT and one COMMISSION. The buyer gets nothing
  back. Audit row `REFUND_RETURN_EXPIRED`, a `REFUND_UPDATE` to admins, notifications: buyer `REFUND_DECIDED` ("closed: not
  returned in time"), seller `ORDER_COMPLETED` (existing kinds, no migration).
- **Never expired:** PROCESSING (the item came back; only the admin decides it, however long that takes); a refund whose buyer
  entered the code at the kiosk in the last **15 minutes** (the existing `BUYER_KIOSK_ACCESS` audit row for that order and
  slot): they are at the locker, so the deadline waits for them.
- **Where it runs:** the hold-release cron (every 5 minutes) calls `refundService.expireUnreturnedRefunds()` after the hold
  release; `POST /api/refunds/expire-overdue` (new, admin only) runs the same sweep now and answers `{windowHours, refundIds}`.

## Concurrency

The expiry claims with a conditional update `REQUESTED -> DENIED`; `markItemReturned` claims `REQUESTED -> PROCESSING`; the
admin decision claims `REQUESTED|PROCESSING -> decided`. Whichever lands first wins and the others change nothing.
`completeOrder` claims the order conditionally too, so two sweeps at once settle once. If the process dies between the deny
and the settlement, the next sweep finds the DENIED "Not returned in time" refund with its order still REFUND_REQUESTED and
settles it.

`POST /api/orders/kiosk-return` now answers **409** "The return window has closed" when the refund it found is no longer
PROCESSING after marking (the deadline won between the lookup and the mark), instead of a 200 that would have told the kiosk
the item counted as returned. A new endpoint from the same day; nothing outside the unreleased kiosk /return screen calls it.

## Tests

`qa/tests/api-audit/return-deadline.spec.ts` (5, real API and DB): admin only (401/403); an overdue refund expires once (DENIED,
order COMPLETED, item SOLD, one payout, one commission, one RETURN_EXPIRED, buyer balance unchanged, both notifications; a second
sweep changes nothing); a returned item and a kiosk visit under 15 minutes are not expired, the visit expires once it is older;
a fresh request is not expired and a 48 h config keeps a 25 h request open; the race: six rounds of kiosk-return (staggered 0 to
400 ms) against two concurrent sweeps, both winners observed (return 200 / deadline 409 or 404), and in every round exactly one
of PROCESSING/DENIED with the seller paid once only when DENIED.

## E1.4: the shop says where a return stands

- `GET /api/orders/my/purchases` and `/my/sales` now add `refund.returnDeadline` (requestedAt + the window) when the order has
  a refund: an optional field, nothing removed or renamed (API test in return-deadline.spec.ts).
- The shop history card (pages/shop-history) shows one line, for both sides, while it matters: waiting ("Bring it back to locker
  S-02 by Thu 5 Nov, 4:00 PM …" / "The buyer has until …"), back and being checked, or closed because it never came back. A
  decided refund says so in the status pill and the money line already, so it gets no line. Works test against the real API;
  two new visual states (purchases and sales returning); the existing baselines are unchanged (the frozen fixtures hold only
  decided refunds).
- Admin: the Return review page (/refunds/[id], E1.3) shows the same deadline and the history.

## Not done here

- The kiosk side is E10.
- A late return after expiry is not refunded automatically: the sale stood; an admin can still sort it out by hand.
