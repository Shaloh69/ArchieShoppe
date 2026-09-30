# Decision: `POST /api/orders/verify-personal-code` and `POST /api/lockers/:slotId/kiosk-capture`

**Date:** 2026-09-25
**Phase:** 2 §2.1 (`client/kiosk` buyer pickup/return flow)
**Status:** Decided and built. `CLAUDE.md` §2's carve-out for a redesign need that
genuinely requires a new endpoint — proposed here, built here, not added silently.

## The gap

Building the kiosk `/buy` and `/return` flows surfaced a real hole: there was no way for
a buyer standing at the physical kiosk to unlock their locker with their pickup code.

`Analyzation.md` §6 documents a `PERSONAL_CODE_ENTERED` WebSocket message from the ESP32,
matched by a handler in `server/src/ws/espHandler.ts` (`personalCode` + `slotId` + status
`HELD` → sends `UNLOCK_SLOT` back down the same socket). Reading the actual ESP32 firmware
(`esp32/unithrift_kiosk/src/main.cpp`) shows that message is marked `// future: keypad` —
there is no physical keypad on the ESP32 yet, so nothing can ever emit it. The seller side
of the exact same problem was already solved: `POST /api/items/verify-seller-code`
(unauthenticated, "the code IS the credential at the kiosk") looks up the item by
`sellerCode` and calls `sendCommandToEsp('Kiosk-1', { type: 'UNLOCK_SLOT', ... })`
directly, no ESP round-trip needed. There was no buyer-side equivalent.

## Decision

Add `POST /api/orders/verify-personal-code`, mirroring `verify-seller-code` exactly:

- No auth required — same reasoning: the buyer is physically at the kiosk, the code is
  the credential, same trust boundary already accepted for sellers.
- Matches an `Order` by `personalCode`, but in **either** `HELD` (first pickup — the
  buyer's normal case) or `REFUND_REQUESTED` (bringing the item back for a return — same
  locker, same code, buyer's refund is now pending admin review). One endpoint serves both
  the kiosk `/buy` pickup screen and the kiosk `/return` screen rather than two
  near-identical ones.
- Sends the real `UNLOCK_SLOT` command via the existing `sendCommandToEsp`, and — new,
  also applied to `verify-seller-code` while touching this exact pattern — returns the
  real boolean that function already produced but the seller route was silently
  discarding. `sendCommandToEsp` returns `false` when nothing is connected (e.g. this
  dev machine, with no ESP32 attached); the old seller route always told the client
  "unlocked" regardless. Kiosk copy must say honestly whether the door actually opened,
  per `CLAUDE.md` §2's "never overstate to buyers" rule — so both routes now report it.
- Never mutates `Order.status`. Unlocking is a side effect only, same as
  `verify-seller-code` never touches `Item.status` — completion/refund-processing stays
  admin- or cron-driven, unchanged.

## Second gap, same root cause: camera capture at the kiosk has no auth to send

Phase 4 §4.3 asks for real camera capture UI in the kiosk `/sell/place` and `/return`
screens — `hooks/use-camera.ts` (browser `getUserMedia`, picks the slot's own USB camera
by device index) already existed but nothing called it. The existing capture upload
route, `POST /api/lockers/:slotId/capture`, requires `authenticate` — any logged-in
user's Bearer token. But the kiosk seller/buyer at this exact screen has no token by
design (same as above): they typed a code, they never logged in.

Added `POST /api/lockers/:slotId/kiosk-capture` — same upload + classification logic as
the existing route (`classificationService.recordCapture` / `verifyItem`), but
authorization is re-derived from the code instead of a session: the body's `code` must
match `Item.sellerCode` for this slot (`status: ACTIVE`, `captureType: PLACEMENT`) or
`Order.personalCode` for this slot (`status: HELD | REFUND_REQUESTED`,
`captureType: RETURN`). The existing authenticated route is untouched and still used by
admin's `/monitor` `CAPTURE_SLOT` path — this is an additional, narrower route, not a
loosening of the existing one's auth requirement.

## Not built

A physical ESP32 keypad — `PERSONAL_CODE_ENTERED` stays reserved and unused. When that
hardware exists, the kiosk's on-screen code entry and the physical keypad become two
paths to the same unlock, not a replacement of one by the other.

## Verified

`qa/tests/api-audit/orders-verify-personal-code.spec.ts` — a real throwaway seller lists
and an admin activates an item, a real throwaway buyer funds their wallet and buys it,
the returned `personalCode` unlocks with `unlocked: false` (no ESP attached locally) and
`order.status` still `HELD`, the same code works again after a real refund request moves
the order to `REFUND_REQUESTED`, and a bogus code / missing code are rejected 404/400.
Self-cleaning: the refund is approved in the same test so the item returns to `ACTIVE`
and is deleted in `afterEach`. Full `api-audit` suite re-run clean afterward: 241 real
passes, 5 skipped by design, one pre-existing flaky race-condition spec (unrelated,
confirmed passing in isolation — same transient-under-parallel-load class already
recorded in `docs/PROGRESS.md`).
