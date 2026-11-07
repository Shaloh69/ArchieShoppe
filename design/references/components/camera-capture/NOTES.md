# components/camera-capture

Viewfinder and capture: the kiosk photographs an item in its locker on drop-off (PLACEMENT) and on a return (RETURN), through
the slot's own USB camera. Kiosk only. The camera logic is the existing `client/kiosk/hooks/use-camera.ts` (the slot's camera
index from the DB, `startPreview`, `capture`), kept as it is; this item is the screen around it.

Status: references saved and checked by eye 2026-11-06.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-material-barcode-frame.png (720x1280) | https://lh3.googleusercontent.com/UOvkDpe2DZS48fbpP5SNrkg98eSKnwhFqyxCcB-C78HpxDYxGfN_Cz8i8xpGy8qIR93Bo2JQjbyMke9AlSmvVozHnRKb7QiK0p_GpA=w1440-v0 | Material Design (Google), ML Kit barcode scanning guidelines: barcode frame + tooltip | 2026-11-05 | yes, design only: one portrait phone viewfinder alone (dark camera feed drawn as a grid): close X top-left, flash and help top-right, a wide rounded frame with heavy corner brackets in the middle (two corners open, telling the user the code is not filled yet), and a dark pill tooltip at the bottom, "Move closer to the barcode" |
| ref-02-material-live-camera.png (720x1280) | https://lh3.googleusercontent.com/ZqbrjPIQlPnPBaH7XvuzgDbRQ1RncTJ8tZXnZWcZnR27OQ6FNkTkLu31HObTgdC6-OFbRVy9P24o0ugnh6ucB0ZTb1vO2WNXU0fRjA=w1440-v0 | Material Design (Google), ML Kit object detection (live camera) guidelines: layout | 2026-11-05 | yes, design only: the same viewfinder for live object detection: the top bar and the bottom tooltip ("Point your camera at an object") with a pulsing reticle in the centre; the dashed green bands are the guideline's own annotation marking the top and bottom zones where controls sit, part of the figure |

Sources: https://m2.material.io/design/machine-learning/barcode-scanning.html and
https://m2.material.io/design/machine-learning/object-detection-live-camera.html (figure images, downloaded at full size).

## What we take

- ref-01: a frame with heavy corner brackets on the live feed showing where the item should be, and one short instruction in
  a dark pill at the bottom edge ("Move closer"), not over the subject.
- ref-02: everything at the top and bottom edges so the middle of the feed is the item alone; one short tooltip at a time,
  in plain words, telling what to do (not "Tap to ...").

## What we deliberately do not take

- Flash and help icons in the feed: the locker has its own light; help is the kiosk's How it works.
- A dark full-screen camera app: the viewfinder is a large card inside the kiosk screen (header and steps above it), so the
  student never loses where they are in the flow.
- Automatic capture on detection: the student presses Take photo, then a 3-2-1 countdown, so they can step back from the
  door first (the CV pipeline checks the frame on the server).

## Our states to design

Starting (camera opening); live (feed + frame + tooltip "Put the item in the middle of the locker"); too dark (tooltip says so,
Take photo still allowed, the server decides); countdown 3-2-1; uploading; captured (the photo shown, Retake / Use this photo
... the upload is the "use"); camera unavailable or permission refused (says so, "Continue without a photo" so the drop-off is
never blocked); upload failed (the message, Try again). Touch targets 88 px, reduced motion (no countdown animation).
Locker camera (added 2026-11-08): the browser has no camera (the kiosk display loads the app over plain http, where browsers
block camera access), so the same frame and corners stay, the middle says "The locker's own camera takes this photo", and Take
photo with its countdown asks the kiosk PC's camera_server for the frame (`POST .../kiosk-capture/locker-camera`). Only when
that answers 503 does the unavailable state show. Same layout as live, built from the same references; no new reference needed.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

With a fake camera (Chromium's fake device) against the real local API: the feed starts on the slot's camera, Take photo runs
the countdown and uploads one frame to `POST /api/lockers/:slotId/kiosk-capture` with the captureType and code, and a
CameraCapture row exists for that slot afterwards; with no camera the unavailable state shows and "Continue without a photo"
finishes without an upload; an upload refused by the API shows its message. With no `navigator.mediaDevices` (the kiosk's insecure origin):
the locker state shows, Take photo makes the API ask the camera server (faked over `/ws/camera` in the spec) for that slot and
a CameraCapture row for the listing exists; with the camera server offline it falls to unavailable and Continue finishes. On the kiosk PC (reachable over SSH): the real
USB camera of the slot shows in the feed (checked when the kiosk pages are switched).

## Reference comparison

Verdict (2026-11-06, `review/side-by-side-ref-0*.png`, `current-1080x1920.png` and the five state baselines read): ref-01's
heavy corner brackets on the feed and one short instruction in a dark pill at the bottom edge, below the frame; ref-02's
rule of nothing in the middle of the feed but the subject (the locker name top-left, the tip bottom). Differs on purpose: the
viewfinder is a 4:3 card inside the kiosk screen (header and steps above it) instead of a full-screen camera app, no flash or
help icons, a large Take photo button with a 3-2-1 countdown instead of automatic capture, an unavailable state that never
blocks the drop-off. Works: Chromium's fake camera through the existing use-camera hook to the real kiosk-capture endpoint (a
CameraCapture row for the slot), a wrong code refused and nothing saved, no camera finishes without a photo.
