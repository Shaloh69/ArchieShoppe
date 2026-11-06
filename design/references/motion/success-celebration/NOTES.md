# motion/success-celebration

Task done (item taken, item placed, return logged). Kiosk, 1080x1920 portrait.

Status: references saved 2026-11-06, each opened and looked at (frame strips of the shots' own videos and GIFs: `qa/.frames.mjs`, `qa/.gifframes.mjs`).

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-dribbble-payment-success-frames.png (1600x1288) | https://dribbble.com/shots/27079700-Payment-Success-Micro-animation | Dribbble 27079700, Payment Success Micro animation (Malika Ghosh), its own GIF, 16 frames 0-1.6 s | 2026-11-06 | yes, design only: one white card on blue: an outline ring draws (0.1-0.3 s), fills (0.4 s), eight short rays burst and fade (0.5-0.8 s), the check appears (0.8 s), the card's words stay |
| ref-02-dribbble-yuhsin-kiosk-done-goodbye-frames.png (1600x1288) | https://dribbble.com/shots/6069910-kiosk-animation | Dribbble 6069910, kiosk animation (Yu-Hsin), its own GIF, 16 frames 4-11.5 s | 2026-11-06 | yes, design only: the portrait kiosk screen alone: "Thanks for your payment", the picture in its circle turns into a large green check, the screen holds it, fades, and a white circle says "Goodbye." before the start returns |

## What we take

- ref-01: **the order: ring, fill, burst, check, words**. Ours: ring draws 320 ms; the circle fills from the centre 200 ms from 280; eight rays burst 12 px and fade 480 ms from 420; the check draws 340 ms from 480; the words rise 400 ms from 600.
- ref-02: **a large green check in its circle, held, then Goodbye before the start screen**. Ours: the rest frame is the filled green circle with its white check and the words; `goodbye` swaps the words for "Goodbye" for the last beat (the reset to /welcome is `motion/screen-transitions`).

## What we deliberately do not take

- ref-01: blue, the receipt card (the kiosk pages show the order).
- ref-02: the morph from a picture (no picture there on the kiosk), red type.
- Never: confetti or a loop; motion under reduced motion.

## Our states to design

- **playing** (once on mount), **done** at rest, **goodbye**.
- Reduced motion and QA mode: the rest frame at once. role=status, announced.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On `?live=1` (the real component): Play mounts it with `sc-ring` 320, `sc-fill` 200+280, `sc-rays` 480+420, `sc-check` 340+480, `sc-words` 400+600; after 1.2 s the ring and check offsets are 0, rays opacity 0, words opacity 1; Goodbye swaps the title with `sc-words` 400; under reduced motion the rest frame shows at once.

## Reference comparison

Verdict (2026-11-06, side-by-side ref-01 opened and read; ref-02 pairs the same capture with a strip already viewed frame by frame).
- **ref-01 matches in intent:** ring, fill, burst of eight rays, check, in that order (the held mid-burst frame), ending on a solid check.
- **ref-02 matches in intent:** a large green check in its circle that the screen holds, then "Goodbye".
- **Deliberately differs:** the template's green and display type, no card or receipt, no morph from a picture.
