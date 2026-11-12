# Contest a penalty (E11.17) and the seller answers a refund request (E11.23) — decision record, 2026-11-12

Owner 2026-11-11 (Batch D, "be concrete, follow how a user might do it and how the admin or the other users respond").

## E11.17 Dispute a penalty

Before: a penalised user could only "ask for a review" of the account hold, once, with no words. Now each OPEN penalty can be
disputed once by the person charged, with their side (10 to 500 characters): `POST /api/penalties/:id/dispute`. Additive nullable
columns on `penalties`: `disputeText`, `disputedAt`, `disputeDecision` (UPHELD|WAIVED), `disputeNote`, `disputeDecidedAt`. The
admin sees them on `/penalties` (the list already returns the row's scalars and its evidence) and answers with
`POST /api/penalties/admin/:id/uphold {note}` (the penalty stands, still payable) or the existing `.../waive` (which now also
records the dispute decision when there was a dispute). The person gets PENALTY_DECIDED either way. Once: a conditional update, so a
double tap records one dispute; a PAID or WAIVED penalty cannot be disputed. A person on hold can dispute (the route does not
check the hold).

## E11.23 The seller answers a refund request

Shopee: two days to accept, contest or offer a partial refund; silence approves. UniThrift: **the admin stays the final decision**
(CLAUDE.md section 2: money moves only by admin action), so nothing auto-approves. `POST /api/refunds/:id/seller-response
{response: ACCEPT|CONTEST, note}`: the seller of the order, once, within 48 h of the request (`SELLER_RESPONSE_HOURS`), while the
refund is REQUESTED or PROCESSING; CONTEST needs a note of 10 to 500 characters. Additive nullable columns on `refunds`:
`sellerResponse`, `sellerNote`, `sellerRespondedAt`. `POST /api/refunds/:id/seller-evidence` (multipart `files`, up to 3 of the
seller's own photos or videos, stored as `refund_evidence` rows with the seller as `uploadedById`; the buyer's cap of 3 now counts
only the buyer's own rows). The evidence lists add `uploadedById` so the admin can tell the two sides apart. The buyer gets the new
`REFUND_ANSWERED` notification (the outcome, never the seller's note); the admin review carries `sellerResponse`, `sellerNote`,
`sellerRespondedAt`. No answer within 48 h changes nothing: the admin decides as before.

Migration `20261112210000_disputes_seller_answers` (columns and the enum value). Tests:
`qa/tests/api-audit/disputes-and-seller-answers.spec.ts` (4).
