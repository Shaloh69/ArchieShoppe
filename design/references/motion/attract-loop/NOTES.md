# motion/attract-loop

Idle attract loop on /welcome. Kiosk, 1080x1920 portrait.

Status: references saved 2026-11-06, each opened and looked at (frame strips of the shots' own videos and GIFs: `qa/.frames.mjs`, `qa/.gifframes.mjs`).

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-dribbble-yuhsin-kiosk-attract-frames.png (1600x1288) | https://dribbble.com/shots/6069803-kiosk-Animation | Dribbble 6069803, kiosk Animation (Yu-Hsin), its own GIF, 16 frames over 10.7 s | 2026-11-06 | yes, design only: the portrait kiosk idle screen alone: one red line at a time ("Save time.", "Pay here.", "Pay your bill.", "Refill a balance.", "Buy an accessory."), each with its own animated picture in the same circle, "Touch screen to get started" always under it |
| ref-02-dribbble-simplebank-atm-idle-frames.png (1600x1288) | https://dribbble.com/shots/27653748-ATM-Transition-Operations | Dribbble 27653748, ATM Transition Operations (Diogo Terra Nova), its own mp4, 16 frames over 8 s | 2026-11-06 | yes, design only: the ATM screen alone on its own orange backdrop: the idle screen with a start pill at the bottom; on a touch the pill goes, the mark rises, a question and four choices come up in turn; then it settles back to the idle screen |

## What we take

- ref-01: **one short message at a time, each with its own picture in the same place, the next every few seconds, the start line always under it**. Ours: three messages (pick up, sell, return) on the gated kiosk sprites (`sprites/attract-art`, `sprites/instruction-art`), every 4.5 s; the picture draws in first (scale 0.92 to 1, 520 ms), then the words rise 16 px (420 ms, 160 ms later); dots show which.
- ref-02: **a calm resting screen with a start pill at the bottom that invites a touch, and on a touch the content lifts away**. Ours: the pill breathes (opacity 1 to 0.55 to 1, 2.4 s); a touch anywhere lifts the slide 40 px and fades it (300 ms), then wakes once.

## What we deliberately do not take

- ref-01: red brand type, a clock or smiley picture, five messages (three can be read in passing).
- ref-02: the orange gradient frame, the menu itself (the welcome page's job), a card reader prompt.
- Never: a double wake from a double tap; motion under reduced motion; a loop running in QA mode (it holds slide 0).

## Our states to design

- **slide 0 / 1 / 2** at rest (pickup, sell, return), each with its dot.
- **waking**: the lift-away, then onWake once.
- **reduced motion**: slides still change, nothing moves, the pill solid. **QA mode**: slide 0 held.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On `?view=live` (the real `AttractLoop` and its slides): the pill breathes (`attract-breathe` 2400 ms); slides go pickup, sell, return, pickup on the interval, each drawing `attract-art-in` 520 ms and `attract-words-in` 420 ms + 160; a double tap wakes exactly once (`attract-wake` 300 ms) and the loop stops; Enter on the start button wakes too; under reduced motion slides change with no animation; QA mode holds slide 0. It goes on /welcome with the kiosk pages.

## Reference comparison

Verdict (2026-11-06, side-by-side ref-01 opened and read; ref-02 pairs the same capture with a strip already viewed frame by frame; the three slide baselines read).
- **ref-01 matches in intent:** one message at a time with its own picture in the same place, the start line always under it, the next on a timer.
- **ref-02 matches in intent:** a calm idle screen whose start pill invites a touch; a touch lifts the content away before moving on.
- **Deliberately differs:** our three messages on the gated kiosk sprites, display type in paper ink not red, progress dots (the reference has none), a breathing pill instead of a static line, no menu (the welcome page's job).
