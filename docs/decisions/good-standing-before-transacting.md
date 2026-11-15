# Good standing before transacting (owner ruling, 2026-11-15)

Owner: "if a user has an active penalty they should pay it first before they can list or buy or do anything; also the same
with needs a verified ID first also".

## The rule

A non-admin account may buy, list, make a listing live, rent or renew a locker, or ask for a cash-out only when all three hold,
checked in this order (the first that fails is the answer):

1. not on hold (`users.restrictedUntilReviewAt` null): 403 "Your account is on hold until an admin reviews it";
2. no unpaid penalty (no `penalties` row OPEN with amount above zero): 403, `code: "UNPAID_PENALTY"`, with the amount owed;
3. the student ID approved (`users.isVerified`): 403, `code: "UNVERIFIED"`.

One function enforces it, `assertNotOnHold` in `server/src/services/penaltyService.ts` (the existing hold check, widened), called
from `createOrder`, `createItem`, `activateItem` (the seller, not an admin), `rentLocker`, `renew`, and `requestCashout`. The kiosk's
"Shop right here" buys through `createOrder`, so the kiosk is covered too.

## What is deliberately NOT blocked

How an account gets back in good standing, and what it already paid for: topping up the wallet, paying a penalty (wallet or GCash
proof), disputing it, sending the student-ID photo, picking up an order already paid for, a return and its refund, a seller's
answer to a return, chat, reading anything. Blocking these would trap the user.

## Contract

Additive: the same 403 status every blocked route already returned for a hold, plus a machine-readable `code` (the error handler
already passes `code` through since 2026-11-10). No schema change.

## Effect on live users

Every live account with `isVerified = false` can no longer buy or list until an admin approves a student-ID photo in
`/verification` (or sets it in `/users`). Every account owing a penalty must pay it first.

## UI

The shop's banner under the nav (`components/hold-banner`) already shows "You owe ₱X in penalties"; its line now says it must be
paid before buying, listing or renting. A new variant, shown when nothing is owed and the ID is not approved, says "Verify your
student ID to buy or sell" and links to the profile's verification section. Kiosk and shop show the API's sentence on a refused
action ("... Nothing was taken from your wallet." on the kiosk).

## Tests

`qa/tests/api-audit/good-standing.spec.ts` (each blocked action refused with nothing written; paying the penalty / approving the
ID lets the same action through; top-up and sending the ID still work). Test accounts are created verified (`_works.ts`
`register`, `api-audit/_helpers.ts` via the admin route) and the specs about verification reset that themselves.
`penalties.spec.ts` and `system-penalties.spec.ts` now prove that lifting a hold is not enough while a penalty is unpaid.
