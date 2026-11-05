# motion/toast-motion

Toast in/out

Status: 2 references saved and checked.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-dribbble-toast-stacking-frames.png (1600x1288) | https://dribbble.com/shots/25829207-Toast-notifications-stacking | Dribbble shot 25829207, Toast notifications stacking (Aditya Udayakumar); 16 frames of its own 3.9 s video at 0.24 s steps | 2026-11-05 | yes, design only: the video frames only: three dark "New location created successfully!" toasts stacked over a pale dashboard card; closing the top one slides it to the right and fades it (0.72 s) while the two under it move up into the gap (0.96 s); a new one arrives at the top (1.2 s); closing the bottom one slides it out the same way (2.65 s) |
| ref-02-m2-consecutive-snackbars-frames.png (1600x888) | https://m2.material.io/components/snackbars | Material Design 2, Snackbars: figure "Consecutive snackbars should appear above persistent bottom navigation." (its own mp4, 7.1 s), 16 frames at 0.44 s steps | 2026-11-05 | yes, design only: the figure's frames only: a photo grid with a bottom bar and a FAB; "Can't send photo. Retry in 5 seconds. RETRY" fades in above the bar (0.9 s), fades out (2.2 s), then "Photo saved to your Favorites" fades in in the same place (2.7 s) and later fades out (6.7 s) |

Both drawn from the shots' own videos (`qa/.frames.mjs`).

## What the real app has

- The gated `components/toast` draws the toasts (`Toaster`, `showToast`, `dismissToast`): a 200 ms rise in on arrival
  (`toast-in`, a fade under reduced motion), but **leaving is instant**: a closed or timed-out toast disappears and the
  ones under it jump up into its place.
- Toasts come from real results (save, unsave, Undo, errors with Retry); several can be on screen at once.

## What we take

- ref-01: **a closed toast slides a little to the side and fades, and the ones left behind move into the gap instead of
  jumping**. Ours: 180 ms, 24 px to the side and a fade, then gone; the others slide to their new places in 200 ms.
- ref-02: **toasts come and go in one place with a short fade, one after another**, never fighting for the same space:
  ours keeps the gated arrival (the 200 ms rise) and adds the leave, so a new toast and a leaving one never overlap in
  place (the leaving copy keeps its slot until it is gone).

## What we deliberately do not take

- ref-01: the dark theme, a leave slower than the arrival (ours is quicker: 180 ms out, 200 ms in).
- ref-02: a 4-5 s fade-out (ours leaves on its own timer, quickly), purple.
- Never: a leaving toast that can still be pressed or is announced again; motion under reduced motion or in QA mode.

## Our states to design

- **arrive** (gated): 200 ms rise.
- **leave**: 180 ms slide + fade of a copy that is `aria-hidden`, `inert`, not counted as a toast.
- **reflow**: the remaining toasts slide 200 ms to their new places.
- **still**: reduced motion / QA mode: a closed toast is gone at once, nothing slides.
- The harness draws the leave held at its midpoint (opacity 0.5, 12 px) so it can be compared.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On `/harness/motion/toast-motion?live=stack` (the real `Toaster` and `showToast` / `dismissToast`):
1. **Leave**: with three toasts up, closing the middle one removes it from the toasts at once (`[data-toast]` count 2,
   the store's) while a leaving copy runs `toast-out` for 180 ms, `aria-hidden` and `inert`, and is gone after it.
2. **Reflow**: every toast whose place changed slides there with a 200 ms `translateY` animation, and a toast whose place
   did not change does not move (which ones move depends on the region's anchoring; measured, not assumed).
3. **Arrive** stays the gated `toast-in`.
4. **Auto-dismiss** leaves the same way when its timer runs out.
5. Reduced motion: no leaving copy, no reflow animation; the toast is gone at once.

## Reference comparison

Side-by-sides (1440): `review/side-by-side-ref-01-dribbble-toast-stacking-frames.png`,
`review/side-by-side-ref-02-m2-consecutive-snackbars-frames.png`; current captures at 390, 768, 1440 in `review/`. Read
2026-11-05.

Motion, checked on the real Toaster (works spec, Web Animations API): arrival is the gated `toast-in` (200 ms); a closed
toast's copy runs `toast-out` for exactly 180 ms (opacity 1 → 0, 0 → 24 px to the side; the harness frame holds it at its
midpoint, 0.5 / 12 px) and is gone within 1 s; each toast whose measured place changed runs one 200 ms translate (FLIP)
from its old place, and one whose place did not change runs none. As ref-01: the closed toast steps aside and fades while
the rest close the gap.

- **ref-01 matches in intent:** the closed toast slides to the side and fades; the others move into the gap instead of
  jumping.
- **ref-01 deliberately differs:** paper toasts, a quicker leave (180 ms) than the arrival.
- **ref-02 matches in intent:** toasts come and go in their own place with a short fade, never overlapping: the leaving copy
  keeps its slot until it is gone.
- **ref-02 deliberately differs:** no long fade-out, no purple, the region above the content (the gated placement).
- The gated toast is unchanged at rest: its visual set passes 12/12 and its works spec and the item-card works spec (which
  use toasts) pass 10/10 with the motion in place.

Works (`qa/tests/works/shop/motion-toast-motion.works.spec.ts`, 3/3 with the real `Toaster`): three real toasts in order
Saved / Removed from Saved / Top-up; closing the middle one drops it from the toasts at once (two `[data-toast]` left)
while one copy titled "Removed from Saved", `aria-hidden` and `inert`, runs `toast-out:180` and is gone; the toasts that
moved slid, the one that did not move did not; a 1.2 s toast times out and leaves the same way; under reduced motion a
closed toast is gone at once with no copy and nothing slides. Found on the way: the harness called `showToast` inside a
state updater, which dev StrictMode runs twice (two toasts per press, and the store's cap evicted the first); it now calls
it outside.
