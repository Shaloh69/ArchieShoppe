# Report a problem: orders (both sides), listings, users (Phase 5E E11.16 / E11.18) — decision record, 2026-11-12

Owner, 2026-11-11 (Batch D): "how does a seller report the buyer for problems such as he took multiple items ... be concrete,
follow how a user might do it and how the admin or the other users respond". Gap measured in session 18: a seller's only tool was
the stock COUNT (stocked listings only) and chat reports covered messages only; nobody could report an order, a listing or a person.

## What is built (additive: two tables, one enum value, one router)

- `problem_reports` (target ORDER|LISTING|USER, reporter, side BUYER|SELLER for orders, order/item/target ids, reason, text ≤1000,
  status OPEN|ACTIONED|DISMISSED, `openKey`, decision note, `actions` JSON, decider, times) and `problem_report_media` (≤3 photos
  or videos per report, same types and limits as refund evidence). `NotificationKind.PROBLEM_REPORT_DECIDED`.
  Migration `20261112200000_problem_reports`.
- **One open report per order per side** (and per reporter per listing / user) is the unique index on `openKey`
  (`ORDER:<orderId>:<BUYER|SELLER>`), cleared when the report is decided: race-safe, two taps at once give 201 + 409.
- Reasons by kind: ORDER took more than paid / wrong or damaged item / locker left open / did not show / other; LISTING prohibited /
  fake / never dropped off / other; USER abuse / fake listing / other.
- API `/api/problem-reports`: `POST /` (reporter must be a party to the order; not your own listing; not yourself, not an admin),
  `POST /:id/media` (reporter only, while OPEN), `GET /mine[?orderId]`, admin `GET /[?status=open|done&target=]`, `GET /:id` (the
  order, both parties, the locker openings and recordings for the order/item, the timeline, other reports on the same order/person,
  the person's penalties) and `POST /:id/decide`.
- **Decide** is DISMISS, or ACTION with one to four actions: `PENALTY` (any existing kind; only to someone the report is about),
  `REFUND_BUYER` (only while the order is still HELD: the held money goes back in full, the seller is not paid, one ledger row, an
  order event, audit), `HIDE_LISTING` (the existing reject path, the seller is told), `DEACTIVATE_USER` (the existing E8.3 path;
  never the reporter, never an admin). Everything is validated BEFORE the report is claimed, so a refused action leaves it open; the
  claim is a conditional update, so two admins at once give one winner.

## Who is told what

The reporter: "Your report was acted on" or "reviewed" plus the admin's note, **never what was done to the other person**
(`mine` does not return `actions`). The person charged gets the existing PENALTY_ISSUED; the refunded buyer and the unpaid seller
get REFUND_DECIDED; a taken-down listing's seller gets LISTING_REVIEWED. The pickup code is never in any admin payload of this router.

## Not in this step

The admin and shop pages (queue, report buttons) follow, then E11.17/E11.23/E11.25. The stock shortfall report linking to an order
report is left for the admin page. Refunding an order that is already settled stays with the existing refund queue.

Tests: `qa/tests/api-audit/problem-reports.spec.ts` (6).
