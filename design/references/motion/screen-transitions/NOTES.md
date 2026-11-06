# motion/screen-transitions

Forward / back / reset between kiosk screens. Kiosk, 1080x1920 portrait.

Status: references saved 2026-11-06, each opened and looked at (frame strips of the shots' own videos and GIFs: `qa/.frames.mjs`, `qa/.gifframes.mjs`).

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-m2-shared-axis-x-frames.png (1600x888) | https://m2.material.io/design/motion/the-motion-system.html | Material Design 2, The motion system: figure "The shared axis pattern ... forward and backward navigation" (its own mp4), 16 frames 0.60-1.26 s | 2026-11-06 | yes, design only: the figure's frames alone: a grey phone wireframe; Next pressed, the old cards fade out (0.73-0.78 s), the new list slides in from the right and fades up (0.82-1.04 s); the dots move one step |
| ref-02-m2-fade-through-frames.png (1600x888) | https://m2.material.io/design/motion/the-motion-system.html | Material Design 2, The motion system: figure "The fade through pattern ... destinations in the bottom navigation" (its own mp4), 16 frames 0.60-1.30 s | 2026-11-06 | yes, design only: the figure's frames alone: a bottom-bar tap, the old cards fade out completely (0.79 s), the new list fades in from slightly smaller (0.83-1.02 s), no sideways move |
| ref-03-dribbble-yuhsin-kiosk-pin-flow-frames.png (1600x1288) | https://dribbble.com/shots/6069845-kiosk-Animation | Dribbble 6069845, kiosk Animation (Yu-Hsin), its own GIF, 16 frames 2.5-9 s | 2026-11-06 | yes, design only: the portrait kiosk screens alone: the "Pay here" header stays while the content swaps: enter-PIN fades out (3.7 s), "Checking our records..." fades in, then "Here's your balance" with its buttons fading in one after another |

## What we take

- ref-01: **a step forward arrives from the right and a step back from the left, the old screen gone before the new one is fully in** (the shared x-axis). Ours: forward from 72 px right, back from 72 px left, 400 ms, emphasised deceleration; opacity held at 0 for the first quarter (the old screen's fade in the reference).
- ref-02: **a move between unrelated places fades through** with a slight scale and no direction. Ours: the reset to /welcome (a session ending) fades in from scale 0.96 in 420 ms; a move between unrelated screens (top) the same in 300 ms.
- ref-03: **only the content moves; the kiosk's frame stays still**. Ours: the transition wraps the screen's content; the page background behind it never moves.
- Classification reuses the kiosk route map (`resolveRouteMotion`, Phase 5B §5B.6) with the new screens (/help, /buy/orders, /sell/listings) added; the browser's own back is always Back.

## What we deliberately do not take

- ref-01/02: the outgoing screen's own animation (App Router swaps the screen at once; only the enter is drawn, as in the shop's gated page-transitions).
- ref-03: the spinning pinwheel (a loading state: `loading/` covers it) and the red brand.
- Never: motion under reduced motion or in QA mode; a sideways slide that shows a scrollbar (clipped).

## Our states to design

- **none**: first screen, same path, reduced motion, QA mode.
- **forward**, **back**, **reset**, **top**; the heading is focused after every move (no address bar on a kiosk: the heading is where a screen reader starts).
- The harness holds forward, back and reset at mid-move beside one at rest, under the table of real moves and their motion.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On `?live=routes` (the real `ScreenTransition`, real app-router links): /welcome to /buy is forward (`st-forward` 400 ms) and focuses the heading; /buy/login to /buy (its parent) is back (`st-back` 400 ms); the browser's own back is back; to /welcome is reset (`st-reset` 420 ms) and ends at opacity 1, no transform; under reduced motion the screen changes with no animation. Wiring it into `app/route-transition.tsx` (replacing the Phase 5B framer-motion wrapper) happens with the kiosk pages.

## Reference comparison

Verdict (2026-11-06, `review/side-by-side-ref-0*.png` and `review/current-1080x1920.png`; side-by-side ref-01 opened and read, ref-02 and ref-03 pair the same capture with strips already viewed frame by frame). The harness shows the real move table and the three held mid-moves; the motion itself is measured by the works spec (Web Animations API).
- **ref-01 matches in intent:** forward from the right, back from the left, the new screen fading up after the old one has gone (opacity held for the first quarter).
- **ref-02 matches in intent:** the reset to /welcome fades through from slightly smaller with no direction.
- **ref-03 matches in intent:** only the screen's content moves; the background frame stays.
- **Deliberately differs:** enter only (App Router), 72 px at kiosk scale instead of the phone's ~30 px, our paper palette, no loading pinwheel.
- Not yet live on the kiosk routes: `app/route-transition.tsx` switches to it with the kiosk pages.
