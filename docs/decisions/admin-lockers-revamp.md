# Admin Lockers and Users: lifted out of "kept as it is" by the owner (Phase 5E E8.2, E8.3)

Date: 2026-11-10 (session 15).

**Owner, 2026-11-10,** with screenshots of admin `/lockers` (its slot drawer) and `/users` (its "User detail" drawer):
"Improve the locker page to add a button to test the Cameras also improve the layout and etc", then for Users "do the same but add
a deactivate account and a reason for deactivation and reactivation".

The 2026-11-04 ruling keeps admin's existing pages as they are (`one-template-shop-kiosk-revamp.md`). These two pages are the
owner's own exception: each is rebuilt from the template (CLAUDE.md §1 rule 2a: tokens, gated elements and components, the look of
the NEW admin pages beside them), gets a `pages/admin-<route>/` folder with `review/before-*` captured before any code, works +
visual specs at 390/768/1440 and a gate, and its old admin baseline is re-taken deliberately after reading it. Every other existing
admin page keeps its look.

## E8.2 Lockers

- **Camera test (additive API, `qa/tests/api-audit/lockers-camera-test.spec.ts`):**
  - `POST /api/lockers/:slotId/camera-test` (admin), optional `{cameraIndex: 0..9}` to try another camera (finding which camera
    watches a locker). One frame through the kiosk PC's camera_server (`requestCameraCapture`), returned as a JPEG data URL with
    the camera index, `assigned` (an admin-set index vs the default), size and time. **Not stored as a capture**: a test is not
    evidence about an item. 503 `{reason: offline|timeout|camera|disconnected}`, 404 unknown locker, 400 bad index, 401/403.
  - Every attempt, ok or failed, writes a `LOCKER` audit row, action `CAMERA_TEST`, metadata `{ok, cameraIndex, ms, bytes |
    reason, message}`. `GET /api/lockers/camera-status` (admin) reads the latest per locker as its "last test", beside the camera
    service's state (online, last seen, the cameras it detected) and each locker's camera index.
  - No "test all six" endpoint: the page tests them one after another (one capture at a time is what the kiosk PC does anyway).
- **Assigning a camera (owner 2026-11-10, mid-session: "no camera is assigned to a locker? how do i assign? add that to the Locker
  Settings also"):** the route existed (`PATCH /api/lockers/camera-assignments/:slotId`, Phase 4) with no page calling it. It is
  now the Settings section of each locker's panel on /lockers: pick a camera or "Default", Test it (camera-test with
  `cameraIndex`), then save. Additive on the route: every change audited (`LOCKER` / `CAMERA_ASSIGNED`, `{from, to}`, the admin),
  404 for an unknown locker (was a Prisma error), a non-integer index is a 400 (was a 500). Response shape unchanged. The admin
  /settings page keeps its look (admin pages not revamped).
- **Which camera:** one rule for every capture, recording and test (`server/src/utils/slotCamera.ts`): the admin-assigned index,
  else S-0n -> camera n-1 (the kiosk's default, matched by eye to the six cameras on 2026-11-10). Found on the way: the live DB has
  no index assigned on any locker, and recordings used only the assigned one, so no live opening had ever been recorded (fixed in
  `1b309a0`).
- **Layout** (what the screenshot showed: a text box and four same-weight buttons; Lock and Unlock looked alike; "Unlock
  (Emergency)" neither marked dangerous nor confirmed; no camera): see `design/references/pages/admin-lockers/NOTES.md`.
  The emergency unlock is a danger action behind a confirm; Lock / Out of service / Back in service are secondary.

## E8.3 Users

- **Migration `20261110120000_account_deactivation` (additive):** nullable `users.deactivatedAt`, `deactivationReason`
  (VARCHAR 500), `deactivatedBy`; table `account_status_changes` (userId, action DEACTIVATE|REACTIVATE, reason, adminId,
  createdAt) so every reason, both ways, is kept. `restrictedUntilReviewAt` (E3's hold) is a different, lighter state: the user
  can still sign in and pay what they owe.
- **API (`qa/tests/api-audit/account-deactivation.spec.ts`):** `POST /api/users/admin/:id/deactivate {reason}` and
  `/reactivate {reason}` (admin only; reason 5-500 characters; 404 unknown; 409 already in that state, own account, last active
  admin; conditional update, so two admins at once write one change). Deactivation also deletes the account's refresh tokens.
  `GET /api/users/admin/:id` gains `deactivatedAt`, `deactivationReason`, `deactivatedBy`, `statusChanges` (with the admin) and
  `open` (open orders, listings on sale, wallet); `GET /api/users/admin/all` gains `deactivatedAt` per row and `?status=
  deactivated|active`. Error bodies may carry an optional `code` (`ACCOUNT_DEACTIVATED`).
- **Enforcement:** login (checked after the password, so a wrong password never learns the state), refresh, every
  `authenticate`d request (an access token issued before is refused at once: one primary-key lookup per request), the admin and
  chat sockets (closed 4003), the account's kiosk codes.
- **Owner's policy, 2026-11-10** (asked in session 15, recommended options chosen):
  - **Listings: hidden**, not ended. Browse, the item page and buying skip a deactivated seller's listings; they stay ACTIVE in
    the DB and are back on sale on reactivation.
  - **Open orders: finish.** A buyer still collects from a deactivated seller's locker; a deactivated buyer's pickup code stops
    working, so the hold or the return window runs out as usual (refund / settlement by the existing crons).
  - **Wallet: frozen and kept.** Nothing moves by the user (they cannot sign in); /money still counts it as owed; an admin can
    still send a cashout to settle it.
- **Complete deletion (owner 2026-11-10, mid-session: "also add a complete deletion of an account"; policy asked and chosen the
  same day, recommended options):** `POST /api/users/admin/:id/delete {reason, confirmEmail}` (admin only). Allowed only for a
  **deactivated** account, with the **wallet at zero** (send a cashout first), **no open order** (HELD / REFUND_REQUESTED either
  side) and, added for safety, **no listing on sale** (ACTIVE / PENDING: physical items in a locker need a person first); the
  admin types the account's **email** (case-insensitive) and a reason. Then:
  - no money history at all (no items, orders, refunds, reviews, wallet entries, cashouts, payments, proofs, penalties, nor status
    changes made as an admin): the user row is **removed** (the rest cascades), `{mode: "removed"}`;
  - otherwise the person is **erased, the books kept**, `{mode: "erased"}`: name "Deleted user", email
    `deleted-<id>@deleted.invalid` (the real address can register again), an unusable password, no photo, `users.deletedAt` set;
    sessions, wishlist, notifications, chat threads/messages/blocks deleted; rentals ended; drafts removed. Orders, refunds,
    wallet and payout rows stay, so the other party's history and /money still balance.
  - Either way `account_status_changes` gets a DELETE (erased only; a removed account takes its own rows with it) and the audit log
    an `ACCOUNT_DELETED` with the mode and the reason, never the email or the name. Same migration: `users.deletedAt`, enum `DELETE`.
  - The users list hides deleted accounts except under `?status=deleted`.
- **Last-admin guard:** defensive. `adminOnly` trusts the token's role, so the caller is an active admin and the count is at
  least two whenever another admin is the target; the guard covers a caller whose role changed after the token was issued.
  (Noted, not changed here: a demoted admin keeps admin rights until their access token expires, because `adminOnly` reads the
  token, not the DB.)
