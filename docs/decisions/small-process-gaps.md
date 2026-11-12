# Small process gaps (E11.25) — decision record, 2026-11-12

Additive routes, tested in `qa/tests/api-audit/small-gaps.spec.ts` (3):
- `POST /api/wallet/top-up/:id/cancel`: the payer withdraws their own pending manual top-up (status `cancelled`, any GCash proof
  waiting on it rejected "withdrawn"); a conditional claim, so an admin approving at the same moment wins cleanly (409 for the loser).
- `POST /api/wallet/cashout/:id/cancel`: the requester withdraws a PENDING cashout; recorded as DENIED "Withdrawn by you" (no new enum
  value, so existing clients keep working), the debit returns in the same transaction as a CASHOUT_RETURN row. A decided one cannot be withdrawn.
- `POST /api/reviews/:id/reply`: the reviewed seller replies once (2 to 500 chars; `reviews.sellerReply/sellerRepliedAt`, migration
  `20261112220000_review_reply`); the reviewer is told; `GET /api/reviews` carries it.
Not built: expiry of stale requests, and a buyer's reply to the seller's reply (left owner-optional).
