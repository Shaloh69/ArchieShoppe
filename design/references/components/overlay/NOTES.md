# components/overlay

Full-screen overlay / tutorial on the kiosk ("How it works", opened from /welcome, /buy/login, /sell/code). Kiosk only: a
shared public device, never auto-shown and nothing remembered per device (the next student is someone else); the shop has its
own `components/tutorial` for a phone.

Status: references saved and checked by eye 2026-11-06.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-antd-tour.png (1036x697) | https://ant.design/components/tour | Ant Design, Tour: basic demo, step 1 open (captured by script after "Begin Tour", cropped to the popup and its target) | 2026-11-06 | yes, design only: a white card over a dimmed mask: a wide picture strip, a bold step title, one line of body, three step dots bottom-left, a primary Next bottom-right, a close X top-right, and under the card's arrow the lit target ("Upload") cut out of the mask |
| ref-02-driverjs-popover.png (1202x1044) | https://driverjs.com/ | Driver.js (Kamran Ahmed), product tour library: the homepage demo's first step (captured by script after "Show Demo", cropped to the popover and the lit button above it; marquee letters at the edges trimmed) | 2026-11-06 | yes, design only: the highlighted control lit above, an arrow down to a flat yellow popover: a large bold title, three lines of body, then two equal buttons side by side, Previous (outlined, disabled on the first step) and the primary "Okay, start!" |

## What we take

- ref-01: one step per card (picture, bold title, one or two lines), step dots, Next as the one strong action, a close X,
  and the dimmed screen behind so the card is the only thing to read.
- ref-02: Previous and Next as two equal, large buttons side by side (touch: no small links), Previous disabled on the first
  step, a short friendly title per step.

## What we deliberately do not take

- Pointing at elements of the screen behind (both refs' spotlight and arrow): the kiosk overlay explains the whole visit
  before it starts, nothing on the screen behind is the subject; a spotlit control on a 1080 x 1920 screen would sit far from
  the card.
- Blue and yellow: the template palette at kiosk scale; the picture strip is our `sprites/instruction-art` once built (until
  then the step number at display size).
- Auto-start: never; it opens from a visible "How it works" button only.

## Our states to design

Buy track steps 1-4 and sell track steps 1-4 (copy from today's real flow: the pickup code, Open locker pressed at the locker,
5 seconds to open the door; the seller code, the locker, "Photographed on drop-off"); switching track (Buy / Sell segmented);
first step (Previous disabled); last step (Next becomes "Got it", closes); closed; reduced motion (no slide, a cross-fade).
Touch targets 88 px.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

Next and Previous move through the steps (dots and "n of 4" follow), Previous is disabled on step 1, the last step's button
closes it; the Buy / Sell switch shows the other track from its step 1; the close X and Escape close it; it never opens by
itself (on /welcome it stays closed until the button is pressed); while open, the screen behind cannot be tapped.

## Reference comparison

Verdict (2026-11-06, `review/side-by-side-ref-0*.png`, `current-1080x1920.png` and the baselines for buy steps 1/3/4 and sell
step 2 read): ref-01's card over a dimmed screen with a picture strip, a bold step title, body, step dots and a close X; ref-02's
Previous and Next as two equal large buttons, Previous off on the first step. Differs on purpose: no spotlight or arrow at the
screen behind, a Buying / Selling switch at the top, "Step n of 4" above the title, the step number as the picture until
`sprites/instruction-art` exists, copy from today's flow (Open locker pressed at the locker, 5 seconds), our palette at 88 px.
Works: opens only from its button, steps and closes, switches track, X and Escape close, taps never reach the screen behind.
