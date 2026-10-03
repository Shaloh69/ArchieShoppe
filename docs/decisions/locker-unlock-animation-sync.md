# Decision: real locker-unlock state via REST polling, not a new WebSocket channel

**Date:** 2026-10-03
**Phase:** 3 §3.4 (`client/kiosk` locker-unlock sequence)
**Status:** Decided and built. No API/WS contract change — `CLAUDE.md` §2's bar for
"propose, don't add silently" never came up because nothing new was added to the surface.

## The gap

Phase 3 §3.4 asks for "a real-time animated visual of 'your locker is opening' that is
synced to the actual WebSocket `LOCKER_UPDATE` message, not a fixed-duration fake
animation." Every kiosk unlock screen (`/sell/slot`, `/buy/success`, `/return`'s code
entry) previously rendered a static, empty placeholder box and flipped straight to
"unlocked" copy the instant `verify-seller-code` / `verify-personal-code` returned —
which only proves the ESP32's WebSocket connection was open (`sendCommandToEsp` in
`server/src/ws/espHandler.ts` returns `true` purely from `ws.readyState === 1`), not that
the solenoid fired or the door opened.

Reading the actual protocol: there is no per-command ack. `relayUnlock()`
(`esp32/unithrift_kiosk/include/relay_control.h`) energises the relay for
`RELAY_UNLOCK_MS` (500ms) and returns — nothing is sent back to the server for that
specific action. The only real confirmation is the door sensor's own event, which the
firmware reports as `DOOR_STATE`, and which `espHandler.ts` turns into
`broadcastToAdmins({ type: 'LOCKER_UPDATE', slotId, status, source: 'ESP32' })`.

That broadcast only reaches **authenticated admin WebSocket connections**
(`broadcastToAdmins` — confirmed by grep, `LOCKER_UPDATE` is referenced nowhere else).
The kiosk's sell/buy/return flows are deliberately unauthenticated — "the code is the
credential," no session, no Bearer token, no admin JWT to open that channel with.

## Options considered

1. **Widen `broadcastToAdmins` (or add a second, unauthenticated WS channel) so the kiosk
   can subscribe to `LOCKER_UPDATE` directly.** This is a real WebSocket contract change:
   a new channel, a new auth model for it (every slot's live status becomes visible to
   any anonymous client, not just the one mid-transaction), and new client-side connection
   lifecycle code in an app that has never held a WS connection before. Exactly the kind
   of thing `CLAUDE.md` §2 says to propose in a phase file rather than add silently — and
   the actual benefit over option 2 below is marginal.
2. **Poll the slot's real status on an existing, already-public endpoint.**
   `GET /api/lockers/:slotId` (`server/src/routes/lockers.ts`) already exists, requires no
   auth, and already returns the same `status` field `DOOR_STATE` writes
   (`lockerService.getSlot`). `client/kiosk/lib/api-client.ts` already wraps it as
   `lockersApi.getSlot` — defined, exported, just never called by anything. Zero contract
   change, zero new auth surface, zero new server code.

## Decision: option 2

Built `client/kiosk/hooks/use-locker-unlock.ts`: once a command dispatch succeeds
(`unlocked: true` from verify-seller-code / verify-personal-code), it polls
`lockersApi.getSlot(slotId)` every 1.5s, watching for a **transition** into `UNLOCKED`
(not a snapshot read — a slot already sitting at `UNLOCKED` from an unrelated earlier
session would otherwise read as an instant false "confirmed"). Three real states reach
the UI:

- `opening` — dispatched, no confirmation yet. Indeterminate animation (radiating rings)
  — deliberately indeterminate, since we genuinely don't know how long a human takes to
  open a physical door, and a determinate bar would just be a different fake duration.
- `confirmed` — the door sensor itself reported open. This is the real, strong signal.
- `unconfirmed` — 20s timeout reached with no sensor confirmation. The relay is a local,
  near-instant MCU action (500ms), so it almost certainly fired; shown with the lock in
  its open position but a neutral colour and no "confirmed" claim — honest about what is
  and isn't actually known.

`<LockerUnlockAnimation />` (`packages/design-system/react/locker-unlock-animation.tsx`) is
the shared, presentational half — it owns no timer and no fetch, just renders whichever
state the hook derived. Wired into `/sell/slot`, `/buy/success`, and (new) `/return`'s
unlock step.

## Bug fixed while here

`/return`'s direct code-entry path went straight to the camera-capture stage even when
`verifyPersonalCode` returned `unlocked: false` — sending the buyer to "place the item
back in the slot" with a locker that was never actually opened. Now routes through the
same unlock-confirmation stage the other two flows use, with the same retry affordance.

## Not built

A literal WebSocket subscription for the kiosk. If a future phase genuinely needs
push-based real-time state in the kiosk for some other reason (not just this one
animation), that's the point to revisit option 1 — not before.
