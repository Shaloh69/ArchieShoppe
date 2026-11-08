# Locker openings and recordings while a locker is open (Phase 5E E4, 2026-11-08)

Owner, 2026-11-08: "recording while a locker is open recordings can last up to 10 minutes separate from the locker unlock and lock
back to really check if the user Closed the Locker" and (earlier) "A Live video Feed recording Everytime the Seller and admin can
check if how many items are really taken out". Design notes: docs/decisions/locker-stock-and-open-recording.md §3-4.

## Every opening is a row

New table `locker_openings` (additive): `slotId, role (SELLER | BUYER | RETURN | ADMIN | KEYPAD | TEST), userId?, orderId?,
itemId?, expectedQuantity?, delivered (the ESP command went out), unlockedAt`, the recording (`recordingStatus NONE | REQUESTED
| RECORDING | DONE | FAILED | UNAVAILABLE | DELETED, recordingStartedAt, recordingEndedAt, recordingUrl, recordingSeconds,
recordingError`) and the review (`closedConfirmed, reviewedById, reviewedAt, reviewNote, penaltyId`).

Every path that sends UNLOCK_SLOT records one: the kiosk seller code (`verify-seller-code` with open), the kiosk pickup/return
code (`verify-personal-code` with open: BUYER while HELD, RETURN while REFUND_REQUESTED), the ESP keypad
(`PERSONAL_CODE_ENTERED`), and admin `/ws/admin` UNLOCK_SLOT (ADMIN) and TEST_SOLENOID_UNLOCK (TEST). No response or WS shape
changes: the row is written beside the existing command.

## The recording: separate from unlock and lock

- After the row is written, if a camera server is connected and the slot has a camera, the API sends the new WS message
  `RECORD_SLOT {openingId, slotId, cameraIndex, maxSeconds: 600}` (additive; the camera server ignores unknown types today).
  Otherwise the opening says `UNAVAILABLE` (why: no camera server, or no camera assigned).
- camera_server records from that moment, **independently of the lock relocking**, until 10 minutes pass or the API sends
  `STOP_RECORDING {openingId}` (an admin can stop one early); the door pins have no pull-ups yet, so "the door is seen closed"
  is the reviewer's call from the clip, not a sensor. It reports `RECORDING_STARTED` / `RECORDING_ERROR` over the socket and
  **uploads the clip over HTTP** (`POST /api/openings/:id/recording`, multipart `video`, authenticated with the camera secret in
  `x-camera-key`): a 10-minute clip does not belong in a WebSocket message. **WebM (VP8)** at 640x480, 10 fps: small and playable in the admin's browser (an MJPEG AVI is not; this OpenCV build writes
  VP8/VP9 WebM but not H.264, measured 2026-11-08).
- One stream per camera (measured limit on the kiosk PC): a CAPTURE_SLOT for a camera that is recording answers with the
  recorder's latest frame instead of opening the camera a second time.

## Review and the left-open penalty

`GET /api/openings/admin` (admin): per locker, newest first, with who, why, the order/item and the clip. `POST
/api/openings/admin/:id/review {closed, note}`: once per opening; "left open" (`closed: false`) issues the `LOCKER_LEFT_OPEN`
penalty to the person who opened it (docs/decisions/penalties-and-manual-payments.md) and links it.

## Privacy and retention (E4.3)

- Who sees a clip: admins, and (E5) the seller of the listing in that locker, for its own openings only. Never buyers, never public.
  Clips are served from `/media/recordings/` with unguessable names; the admin page only shows them to admins.
- How long: **30 days**, then the hourly cron deletes the file and marks the opening `DELETED` (the row stays: who opened what
  and when is the audit trail). Configurable as `recording_retention_days`.
- Notice: the kiosk shows "Recording while the locker is open" on every open screen (E10, kiosk work).

## Not done here (hardware owed, E10.2)

A real recording on the kiosk PC's cameras. Until the kiosk returns, the camera side is proven with the fake camera server in the
API tests and with a fake VideoCapture in camera_server's unit tests.
