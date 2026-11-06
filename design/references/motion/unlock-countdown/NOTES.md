# motion/unlock-countdown

The locker's 5 s open window. Kiosk, 1080x1920 portrait.

Status: references saved 2026-11-06, each opened and looked at (frame strips of the shots' own videos and GIFs: `qa/.frames.mjs`, `qa/.gifframes.mjs`).

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-dribbble-countdown-drain-frames.png (1600x1288) | https://dribbble.com/shots/3277586-Countdown-Timer-iOS-App | Dribbble 3277586, Countdown Timer iOS App (Aleksander Skjoelsvik), its own GIF, 16 frames over 14.2 s | 2026-11-06 | yes, design only: the phone screen alone on its blurred backdrop: START grows into an orange block that fills the screen, then drains downwards second by second (28 ... 1) under one large number, and resets to 30 |
| ref-02-dribbble-negi-ring-timer-frames.png (1600x988) | https://dribbble.com/shots/27332385-Timer-UI-Animation-From-Negi-Design | Dribbble 27332385, Timer UI Animation (negi design), its own mp4, 16 frames 2.8-5.5 s | 2026-11-06 | yes, design only: the dark timer widget alone on grey: Start turns the picker into an orange ring around 23:00, and the digits change in place each second (22:59, 22:58) |

## What we take

- ref-01: **the window starts with a swell and drains steadily to empty under one big number**. Ours: the ring swells 1 to 1.06 to 1 (360 ms) as the door unlocks; the gated arc drains one fifth per second on a 1 s linear transition.
- ref-02: **the digits change in place inside the ring**. Ours: each new second is a new element that drops in from 24 px above (240 ms).

## What we deliberately do not take

- ref-01: filling the whole screen (the door, the text and the button stay readable), orange.
- ref-02: minutes, Pause/Cancel (the solenoid's window cannot be paused).
- Never: a rest frame different from the gated locker-unlock (its baselines pass unchanged).

## Our states to design

- **open** at 5, 3, 1 s (green arc draining), **ended** (arc gone, Open again), plus the gated ready, sending and unreachable.
- Reduced motion: numbers change, no swell, tick or transition.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On `?live=stub` (the real `useOpenLocker` with a send that answers unlocked; the real API path is the gated locker-unlock works spec) and Playwright's fake clock: pressing gives `lu-open` 360 ms on the ring and `lu-tick` 240 ms on 5; every second 4..1 is a new element with `lu-tick`; the arc offset grows 151 (one fifth of 754) each second on a `1s linear` transition; the window ends; under reduced motion nothing animates. The solenoid on the board: checked with the kiosk pages on the kiosk PC.

## Reference comparison

Verdict (2026-11-06, side-by-side ref-01 opened and read; ref-02 pairs the same capture with a strip already viewed frame by frame).
- **ref-01 matches in intent:** the window starts with an emphasis and drains steadily under one large number (5, 3, 1 held in the harness).
- **ref-02 matches in intent:** the digits change in place inside the ring.
- **Deliberately differs:** a ring not a full-screen block (the door, the text and the button stay readable), 5 seconds not 30, green for an open door, no pause.
- The gated locker-unlock frames are unchanged: its visual set and works spec (2/2) pass with this motion in place.
