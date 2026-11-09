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

Written when E8.3 starts (the migration, the enforcement and the owner's policy on open orders, listings and the wallet).
