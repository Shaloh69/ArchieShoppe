# motion/capture-countdown

3-2-1 before the locker camera takes its photo. Kiosk, 1080x1920 portrait.

Status: references saved 2026-11-06, each opened and looked at (frame strips of the shots' own videos and GIFs: `qa/.frames.mjs`, `qa/.gifframes.mjs`).

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-dribbble-shots-camera-321-frames.png (1600x1288) | https://dribbble.com/shots/1451421-Shots-Camera-Countdown-Timer | Dribbble 1451421, Shots Camera Countdown Timer (Brad Ellis for Pacific Helm), its own GIF, 16 frames 0-2.6 s | 2026-11-06 | yes, design only: the camera app screen alone: 3, 2, 1 in the top bar, each with a thin ring sweeping once round it; at zero the view goes blank blue for a frame (the shutter), then the photo |
| ref-02-dribbble-camera-flash-photo-frames.png (1600x1688) | https://dribbble.com/shots/21095844-Camera-Capture-Photo-Animation | Dribbble 21095844, Camera Capture Photo Animation (Motionder), its own mp4, 16 frames 0-1.6 s | 2026-11-06 | yes, design only: one flat illustrated camera on white: a white flash spark at the flash window (0.3-0.8 s), then the photo slides out of the slot (1.0-1.5 s) |

## What we take

- ref-01: **each number arrives with a ring that sweeps once round it, and the shutter is a blank frame**. Ours: each number drops in from scale 1.5 (300 ms) with a thin white ring sweeping once over 900 ms and fading at the end of its second; at zero a white flash over the view.
- ref-02: **the shutter is a short bright flash, then the result**. Ours: the flash runs 0.85 to 0 in 450 ms as the upload starts; the result follows (the gated states).

## What we deliberately do not take

- ref-01: blue, the number in a top bar (on the kiosk it sits over the item, large, readable from a step back).
- ref-02: the illustrated camera and the printed photo.
- Never: a "0" (found by this works spec: the gated component drew one for a frame before the shutter; now only 3, 2, 1 are drawn), a rest frame different from the gated camera-capture (its baselines pass unchanged).

## Our states to design

- **3, 2, 1** (number + ring), **shutter** (flash), then the gated uploading / done / failed.
- Reduced motion: the same numbers and upload, nothing moves.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

With Chromium's fake camera against the real API and DB: Take photo on a real listing's slot and seller code adds 3, 2, 1, each with `cam-count-in` 300 ms, `cam-ring-fade` 1000 ms and `cam-ring-sweep` 900 ms, then the flash with `cam-flash` 450 ms, and one CameraCapture row lands for the slot; under reduced motion the same sequence runs with no animation (a refused code, nothing saved). The kiosk PC's USB cameras: checked with the kiosk pages.

## Reference comparison

Verdict (2026-11-06, side-by-side ref-01 opened and read; ref-02 pairs the same capture with a strip already viewed frame by frame).
- **ref-01 matches in intent:** a single number at a time with its ring, and the shutter as a blank frame (our held flash frame).
- **ref-02 matches in intent:** a short bright flash at the moment of capture, then the result.
- **Deliberately differs:** the number large over the item, not in a top bar; white not blue; the ring fades at the end of its second so the still frame is the gated one.
- The gated camera-capture frames are unchanged (its visual set and works spec 3/3 pass); the works spec found and fixed a "0" drawn for one frame before the shutter.
