# Locker cameras known by USB port; a dead camera-server link noticed in seconds

**Date:** 2026-11-11 (session 18). **Owner report, 2026-11-11 ~00:25:** "The locker camera service is offline" on live admin
/lockers; "three cameras returning no images, now all of them"; asked for auto-reconnect and for cameras that moved to be
re-verified.

## What was measured (kiosk PC desktop-plnv8vd, live)

1. **A half-open socket for 13 minutes.** After the 00:12 deploy restarted the API, camera_server kept a dead WebSocket from
   00:12:38 to 00:25:21 (WinError 121). `main.py` connected with `ping_interval=None` and its HEARTBEAT loop only sends, so a
   dead link went unnoticed until Windows timed it out. Reconnecting itself worked (5 s).
2. **DirectShow and Media Foundation number the cameras differently.** Listed by device path (`device_paths.py`, read-only):

   | camera (DSHOW index) | 0 | 1 | 2 | 3 | 4 | 5 |
   |---|---|---|---|---|---|---|
   | its MSMF index | 2 | 3 | 4 | 0 | 1 | 5 |

   Since 2026-11-08 a capture that failed on DSHOW retried "the same index with MSMF", which opened another physical camera
   for every camera except 5.
3. **Indices change when a camera moves port.** PnP shows 6 cameras OK and 18 "Unknown" ghosts: cameras have been re-plugged.
   OpenCV indices follow enumeration order, so a moved camera changes number.
4. **Recordings starved every other camera.** Every unlock records its locker for up to 10 minutes (E4; only an admin stops
   one early). The recorder opened DirectShow, which ignores the MJPG request and streams uncompressed YUY2; while one camera
   streamed through DirectShow, no other camera opened through DirectShow, and Media Foundation captures failed with
   0xC00D3704 (MF_E_HW_MFT_FAILED_START_STREAMING: no USB bandwidth left). The live log shows it: five lockers opened at
   00:19-00:20, five recordings, and almost every capture after that failed. Measured with the camera streaming through
   Media Foundation instead: the other cameras captured 5/5 on either backend; with TWO recording, a third captured 5/5 through
   Media Foundation at 640x480 (1280x720 on some cameras); with FIVE recording, the sixth captured nothing.

## Recordings and captures

- **Media Foundation first** for captures (`CAMERA_BACKENDS` default `msmf,dshow`, then the default-size retry, then
  DirectShow for the same camera), and **always** for a recording's stream.
- **Recordings yield to captures.** When a capture fails while any camera records, `recorder.paused()` makes every recording
  release its camera, the capture runs again, and the recordings reopen and go on writing the same clip. Proven on the kiosk
  PC with five real recordings: camera 5 failed without the pause (1.7 s) and captured with it (1.9 s); all five recordings
  paused once and finished with no error. A capture is evidence (a drop-off or return photo, an admin test); a second or two
  missing from a 10-minute clip is the cheaper loss.

## Decision

- **A camera number is a stable entry, not an OpenCV index.** `camera_server/camera_map.json` (kiosk PC only, gitignored)
  maps each number to the camera's device key, the part of its device interface path both backends share
  (`usb#vid_32e6&pid_9211&mi_00#7&172cc692&0&0000`). These cameras have no serial number, so Windows builds the key from the
  USB port: the key is the port. The map is seeded once in DirectShow order, which is the order the six lockers were checked
  against by eye on 2026-11-10 (S-0n -> camera n-1), so the numbers do not change on deploy.
- **A capture opens the camera's own index on each backend**, resolved from a fresh device list just before opening. It
  never falls back to "the same number on the other backend".
- **Listing devices opens no camera** (DirectShow monikers + `MFEnumDeviceSources` through ctypes, standard library only),
  so it is safe while the kiosk or a recording holds a camera. It runs on every connect, before every capture, after a
  failed capture (and the capture is retried once if the camera's indices changed), and every 60 s while idle
  (`CAMERA_RESCAN_SECONDS`, skipped during a recording).
- **Moved and missing cameras** (`camera_map.reconcile`, pure, unit-tested): a mapped camera listed again keeps its number;
  a camera on a new key while a mapped one is gone is taken to be that camera moved to another port, keeps its number and
  gets `movedAt` (several at once are paired in number order, which can be wrong: that is why the admin re-tests); a
  mapped camera gone for two scans in a row is reported missing; a new camera with nobody gone gets the next free number
  (0-9). A broken map file is kept as `.bad`, never overwritten silently.
- **If devices cannot be listed** (not Windows, a COM failure at startup) the old probe by index runs, as before. If
  listing fails after cameras were identified, the last known state is kept rather than renumbering by probing.
- **Dead links:** websockets ping every 20 s, pong timeout 20 s, close timeout 5 s: a silent link ends the session within
  45 s and the reconnect loop takes over (`test_main.py` proves it with a TCP proxy that goes silent mid-session).

## Contract (additive only)

- `CAMERA_CONNECTED` keeps `cameras: [{index, name}]` with the same meaning (cameras found now), each now also carrying
  `key` and `movedAt`, and gains `missing: [{index, name, key, since}]`. The API keeps only those fields, type-checked,
  strings capped (`cameraHandler.parseCameras/parseMissing`).
- `CAMERA_SERVER_STATUS` (to admins) and `GET /api/lockers/camera-status` gain `missing`; each camera-status slot gains
  `cameraState`: `unknown` (service offline), `missing`, `absent` (no camera with that number), `moved` (the camera changed
  port after this locker's last SUCCESSFUL test of it), `ok`. A successful Test camera clears `moved`.
- Admin /lockers: the camera tile says "N cameras found · M missing"; a locker card says "Camera moved: test it" /
  "Camera missing" / "No camera N"; the locker panel explains what to do.

Tests: `camera_server/test_camera_identity.py`, `test_main.py`, `test_camera_manager.py` (legacy probe),
`qa/tests/api-audit/lockers-camera-test.spec.ts` (camera-status states, validation), admin visual states
`camera-moved` / `camera-missing`.

## Seen live after the deploy (2026-11-11)

- **01:36** network drop and camera 3 invalidated mid-recording together (MF_E_VIDEO_RECORDING_DEVICE_INVALIDATED); the service
  reconnected in 5 s; the clip's upload was cut by the same drop and the old code deleted it (fixed: uploads.py keeps and retries).
- **02:23** another drop; reconnected in 20 s; the rescan found camera 3 back under a **different USB hub instance**
  (`#8&1f9df1b` -> `#6&2f9cabe1`, a hub reset re-enumerated it): the map kept it as camera 3 with `movedAt`, exactly the case the
  admin's "Camera moved: test it" is for. Under the old index numbering every camera after it would have shifted to the wrong
  locker silently.
- Both events took the Wi-Fi link down at the same moment: the kiosk PC's only network is a USB Wi-Fi adapter on the cameras'
  controller. **Recommendation to the owner:** Ethernet (or the Wi-Fi adapter on a separate USB controller), and the six cameras
  on a powered USB hub, so a camera's power draw cannot reset the network.
