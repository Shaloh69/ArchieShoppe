# motion/code-entry-feedback

Typed / rejected / accepted feedback on the kiosk code boxes. Kiosk, 1080x1920 portrait.

Status: references saved 2026-11-06, each opened and looked at (frame strips of the shots' own videos and GIFs: `qa/.frames.mjs`, `qa/.gifframes.mjs`).

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-dribbble-pin-entry-reject-accept-frames.png (1600x1288) | https://dribbble.com/shots/27854035-PIN-Entry-Micro-Interaction-iOS-Style-Lock-UI-Unlock-Animation | Dribbble 27854035, PIN Entry Micro-Interaction (Diana Larussa), its own mp4, 16 frames 1.3-5.3 s | 2026-11-06 | yes, design only: the lock screen alone on pale grey: four dots fill; a wrong PIN turns them red with "Try Again" and a sideways shake (1.8-2.3 s), then they clear; the right PIN turns the lock green, "Unlocked" and a green check |
| ref-02-dribbble-passcode-typed-frames.png (1600x1688) | https://dribbble.com/shots/27584827-Passcode-Animation | Dribbble 27584827, Passcode Animation (amelysa), its own mp4, 16 frames 0.95-1.85 s | 2026-11-06 | yes, design only: the dark passcode screen alone: each key pressed flashes white and the next of six dots fills at the same moment |

## What we take

- ref-01: **a refused code shakes and turns red, then clears; an accepted one turns green**. Ours: the gated keypad's 360 ms shake kept, every box tints red in 160 ms, the code clears after `WRONG_CLEAR_MS` (900 ms); accepted (a new `CodeSlots` state) turns the six boxes green one after another, 50 ms apart, each with a 220 ms pop.
- ref-02: **every keypress shows at once where it landed**. Ours: the box a character lands in pops (scale 1.12 to 1, 180 ms); the template's key press feedback stays.

## What we deliberately do not take

- ref-01: the padlock icon and "Try Again" text (the kiosk screens say what went wrong in their own words), hidden dots (a pickup code is not secret on the screen).
- ref-02: the dark theme, the white key flash (the template's press feedback covers keys).
- Never: a rest frame that differs from the gated keypad (typing, checking and wrong look as gated; its baselines pass unchanged).

## Our states to design

- **typing** (the newest box pops), **checking** (gated), **wrong** (shake + red, then cleared), **accepted** (green, staggered).
- Reduced motion and QA mode: the same colours, no movement.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On `?live=1` (the real `Keypad` and `CodeSlots` against `verify-personal-code` with open:false, a real HELD order): each typed box runs `code-slot-pop` 180 ms; a code the API refuses runs `code-slots-shake` 360 ms and `code-slot-wrong` 160 ms, shows the API's message and clears; the order's real code turns the boxes green with `code-slot-accept` 220 ms at 0/50/100/150/200/250 ms and the API names the order's locker; under reduced motion the states change with no animation.

## Reference comparison

Verdict (2026-11-06, side-by-side ref-01 opened and read; ref-02 pairs the same capture with a strip already viewed frame by frame).
- **ref-01 matches in intent:** wrong turns every box red with a shake, then clears; right turns them green.
- **ref-02 matches in intent:** each character shows where it landed at the moment of the press (the box pops).
- **Deliberately differs:** visible characters in six boxes (the gated keypad), no padlock or "Try Again" text, green arrives box by box, the template's palette.
- The gated keypad's typing, checking and wrong frames are unchanged: its visual set passes 7/7 and its works spec 6/6 with this motion in place.
