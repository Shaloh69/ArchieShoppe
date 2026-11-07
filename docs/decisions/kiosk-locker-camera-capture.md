# The kiosk's photos come from the locker camera when the browser has none (2026-11-08)

Owner report: "The Camera is not working in taking images also in the kiosk."

## What was wrong

1. **The kiosk browser could never open a camera.** `UniThriftKioskDisplay` runs Edge in `--kiosk` mode on
   `http://100.122.239.125:31003` (the server's Tailscale address, plain http). Browsers expose `navigator.mediaDevices` only
   on a secure origin (https or localhost). On that page `hooks/use-camera.ts` threw "Cannot read properties of undefined
   (reading 'enumerateDevices')", the screen showed "Camera unavailable" and the student pressed Skip. The Edge
   `VideoCaptureAllowedUrls` policy set on 2026-09-30 only removes the permission prompt; it does not make the origin secure.
   The works and visual specs never saw this because they run on `localhost`, which is a secure origin.
2. **Device choice before permission.** Even on a secure origin, `enumerateDevices()` before any permission lists cameras with
   an empty `deviceId`, and `{ deviceId: { exact: "" } }` fails.
3. **camera_server log noise.** "VIDEOIO(DSHOW): backend is generally available but can't be used to capture by index" came
   from the scan probing indices 6..9 (twice), where no camera is plugged in. It was a symptom of the scan, not the failure.
   That service only answered admin /monitor captures, never the kiosk's drop-off or return photo.
4. **The return comparison picked the wrong photo.** The RETURN capture was compared with `getCaptures(slotId, 1)`, the slot's
   newest capture of any kind. If anything else had been captured in the slot since the drop-off, nothing was compared.

## What changed (additive; no existing route, field or WS message changed)

- **API: `POST /api/lockers/:slotId/kiosk-capture/locker-camera`** `{ captureType, code }`, no auth (the same code-based check
  as `/kiosk-capture`). The API sends `CAPTURE_SLOT` with its own `requestId` to camera_server, waits up to 15 s for the
  `CAPTURE_RESULT`, then saves, compares and records it exactly like an upload. Answers 503 with `reason`: `offline`,
  `timeout`, `camera` or `disconnected`. A capture the API asked for is not broadcast to admins (`server/src/ws/cameraRequests.ts`).
  The camera index is the slot's `cameraIndex`; if none is set, S-0N uses N-1, the kiosk's own default. The old socket's late
  `close` no longer marks a reconnected camera server offline.
- **RETURN compares with this item's latest PLACEMENT capture** (both routes share `storeKioskCapture`).
- **Kiosk**: `components/camera-capture` (gated, new "locker" state) and the old `CameraCapturePanel`: no browser camera →
  "The locker's own camera takes this photo", Take photo with its countdown calls the new route; only a 503 shows
  "unavailable" / Skip. `use-camera` says why it has no camera, requests permission before picking a device and retries once
  on `NotReadableError`.
- **camera_server**: tries DSHOW, then MSMF (`CAMERA_BACKENDS`), remembering the backend that worked per camera; MJPG first,
  then the camera's default size, then the next backend; the scan stops two empty indices past the last camera; OpenCV's log
  is set to errors only. Unit tests: `camera_server/test_camera_manager.py` (fake VideoCapture).
- **Display**: `infra/kiosk/enable-display-camera.ps1` adds `--unsafely-treat-insecure-origin-as-secure=<origin>` to the
  display task (backup first, read-back) so the live preview works too. **Not applied yet: the kiosk PC was offline.**

This follows EngiRent (`server/kiosk/hardware/camera_manager.py`): there, the kiosk PC's own service captures from the locker
camera when the server asks (3 frames, reopen once on failure), and no browser camera is involved.

## Tests

- API: `qa/tests/api-audit/lockers-kiosk-capture-locker-camera.spec.ts` (5 tests; it plays the camera server over `/ws/camera`):
  validation and code check first, offline 503 with no row, placement recorded on the item with the right slot and camera
  index, camera error and mid-capture disconnect 503 with no row, return recorded. The old kiosk-capture and websocket specs
  still pass (16).
- Works: `qa/tests/works/kiosk/components-camera-capture.works.spec.ts`, with `navigator.mediaDevices` undefined (the
  kiosk's real condition): locker camera records the capture; offline → unavailable → Continue.
- Real hardware, dev machine (2026-11-08): the real camera_server (new camera_manager) with the dev PC's webcam, connected to
  the local API. The new route returned 201 and a real 1280x720 JPEG landed on disk with a capture row on the item. The scan
  took 2 s for one camera (the early stop is pinned by the unit tests). The test photo and row were deleted afterwards.
- **Kiosk PC: still owed** (it was offline). When it is back: copy `camera_server/camera_manager.py` and restart
  `UniThriftCameraServer`, run `enable-display-camera.ps1`, then check that a drop-off photo and a return photo land for a
  real slot (admin /monitor capture too).
