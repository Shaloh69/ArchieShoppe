# pages/admin-lockers

/lockers, REBUILT by the owner's request (2026-11-10, with a screenshot of the page and its slot drawer: "Improve the locker page to
add a button to test the Cameras also improve the layout and etc", then "no camera is assigned to a locker? how do i assign? add
that to the Locker Settings also"). The one existing admin page lifted out of "kept as it is" with /users (E8.3):
`docs/decisions/admin-lockers-revamp.md`, Phase 5E E8.2.

Status: built from the template (CLAUDE.md §1 rule 2a), gate.json `reuses`; no reference images of its own. A camera test panel
is no new visual language: the frame is theming/imagery's capture print exactly as components/photo-compare and pages/admin-openings
draw it, the controls are elements/button and the template SegmentedControl. Admin's shell around the page is unchanged.

## What the real app has

- `GET /api/lockers` (status, current item, last event), `GET /api/reports/lockers?days=30` (utilisation per locker),
  `GET /api/lockers/:slotId/events` (recent hardware/admin events), `PATCH /api/lockers/:slotId/status` + the admin WS
  `UNLOCK_SLOT` / `LOCK_SLOT` (the record first, then the solenoid; an admin unlock writes an ADMIN opening that is filmed).
- NEW (E8.2, `qa/tests/api-audit/lockers-camera-test.spec.ts`): `GET /api/lockers/camera-status` (camera service online, its
  cameras, each locker's camera and last test), `POST /api/lockers/:slotId/camera-test` (one frame, optional `cameraIndex`), and
  `PATCH /api/lockers/camera-assignments/:slotId` now audited.
- Admin WS: `ESP_HEALTH` (board online), `CAMERA_SERVER_STATUS`, `LOCKER_UPDATE`.

## Before (review/before-*.png, taken 2026-11-10 before any code)

A fleet-stat strip, six same cards (title, chip, utilisation bar, dwell/turnovers/errors), and a right drawer holding a grey text
box and four full-width buttons of equal weight: Unlock (Emergency) and Lock in the same brown, Out-of-service red, In-service green.
No camera anywhere; no confirm on the emergency unlock; no history.

## Rebuilt, not restyled

Layout change (by the owner's request; see Before above):

- **No drawer.** The page is a locker bank and an inline panel: the six lockers as door-plate cards in the physical 2 x 3 order
  (pages/admin-subscriptions' plate), and the selected locker's panel beside the bank at 1440 and below it at 390/768. The
  selection is in the URL (`?slot=S-04`), so a locker's panel is linkable.
- **A health row at the top**: the locker board (online from ESP_HEALTH), the camera service (online, how many cameras), and
  occupancy, replacing the four bare numbers.
- **The panel in sections**: Overview (status pill, what it holds, last event, 30-day use), Camera (the test frame in a capture
  print, "Test camera", the index and time, the reason when it fails), Settings (which camera watches the locker: Default or 0-5,
  "Test this camera" before "Save"), Recent events (the last 8), Actions (Lock, Out of service / Back in service as secondary;
  **Emergency unlock as the one danger button, behind a ConfirmDialog** that says the door releases for 5 s and the opening is
  recorded).

New content: Camera service state; each locker's camera (assigned or default) and its last test (when, ok or why not) on its card; the live
test frame; camera assignment; the locker's recent events; the board's online state at the top; "Test every camera" (one after
another, each card shows its frame).

## What we take

- `pages/admin-openings` / `pages/admin-subscriptions` (gated): the head (title + muted lead), the raised rows/cards with the
  door plate, SegmentedControl, the muted line style, actions under the text.
- `components/photo-compare` + `theming/imagery`: the capture print for the test frame (4:3 on a paper mat, caption line).
- `elements/status-pill` (new `slot` kind, both copies: Empty / Holding an item / Locked / Unlocked / Fault / Out of service),
  `components/modal` (ConfirmDialog, danger tone), `elements/button` (danger variant only for the emergency unlock),
  `components/state-block`, `loading/skeletons`, `theming/palette`, `theming/typography`, `theming/spacing-radius-shadow`,
  `theming/iconography` (locker, locker-open, photographed, success, warning, error).
- `elements/text-input` (TextArea, in components/modal's FormDialog): the reason for clearing a locker to the counter (E11.22).

## What we deliberately do not take

- HeroUI's Drawer and Card (the old page's): the template has no drawer and a side sheet is not needed for six lockers.
- A live video preview: one stream per camera on the kiosk PC (a preview would block captures and recordings); a test frame is
  enough to see the camera works and points at the right locker.
- Storing test frames: a test is not evidence about an item (only the latest result is kept, in the audit log).

## Our states to design

Loading; failed (StateBlock with retry); ready with no locker selected (panel hint); a locker selected: empty, holding an item,
out of service; camera service offline (health row + the test's reason); a test in progress; a test frame shown; a failed test
(offline / timeout / camera, in words); camera settings with an assigned camera; the emergency-unlock confirm; board offline note.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

`qa/tests/works/admin/pages-lockers.works.spec.ts` (real API and DB, a fake camera server like the API spec): select a locker from
its card (URL changes, panel shows it); Test camera shows the frame from the right index and the card's last test updates; with
the camera service offline the reason shows; assigning camera 2 then Default writes the DB both ways (and the audit rows); the
emergency unlock does nothing until confirmed, then the status is EMPTY and an ADMIN opening exists; Out of service / Back in
service write the DB; events list the real rows; keyboard focus order; non-admins never reach it.

## Reference comparison

Read 2026-11-10: `review/before-after-*.png` and the 27 baselines (9 states x 390/768/1440, each with its reduced-motion twin)
against pages/admin-openings, pages/admin-subscriptions and components/photo-compare.

- Matches the template's intent: the same head (title + muted lead), raised paper cards with the door plate from the rentals
  page, status pills with icon + words, the capture print around the test frame (paper mat, 4:3, caption with camera and time,
  as the openings clip), SegmentedControl as on /openings' locker filter, ConfirmDialog in its danger tone, StateBlock for the
  failed load, skeleton plates for loading.
- Differs on purpose: the old drawer is gone (an inline panel beside the bank at 1440, under it at 390/768, linkable by URL); the
  bank is one column under 520 px so a status pill never overflows its card; the health row is three tiles (board, cameras,
  occupancy) instead of four bare numbers; the emergency unlock is the only danger button and needs a confirm.
- Before/after: the old layout (stat strip + six same cards + four equal buttons in a drawer) does not survive; new content:
  camera service state, each locker's camera and last test, the live test frame, camera assignment, recent events, the board state.
- Admin's shell is unchanged; in full-page captures its fixed top bar repeats where the page was scrolled to (every admin page).

## Phase 5E E11.22 (2026-11-11, session 19): waiting to be collected, clear to the counter

docs/decisions/pickup-clock-and-collection.md. A locker whose listing's rental ended with the item inside gets a "Waiting to be
collected" section in its panel (GET /api/subscriptions/admin/awaiting-collection): when the rental ended, who can collect it with
their seller code and until when. After the 7 days, "Clear to the counter" (the panel's danger button style, as the emergency
unlock) opens a FormDialog asking why (TextArea, prefilled "Not collected within 7 days of the rental ending.") and calls POST
/api/subscriptions/admin/collection/:itemId/clear: the door opens (an ADMIN opening for the listing), the locker is freed, the
seller told. Before the 7 days the button is disabled with the day it becomes possible. Composed from the page's own section,
notice (`lk-notice`, caution) and the template's components/modal FormDialog + elements/text-input (admin's existing look kept).
Works: a real drop-off and expiry, the disabled state, Cancel, an empty reason refused, then cleared with the DB, opening, audit
reason and notification checked. Visual: collect-waiting, collect-clearable, collect-dialog at 390/768/1440 + reduced motion; the
endpoint is frozen (empty) in every other shot.
