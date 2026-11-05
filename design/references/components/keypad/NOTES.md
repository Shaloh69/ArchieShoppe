# components/keypad

On-screen alphanumeric keypad (kiosk only: the shop has no equivalent, phones bring their own keyboard).

Status: references saved and checked by eye 2026-11-06.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-kioskboard-keyboard.png (2800x698) | https://furcan.github.io/KioskBoard/ | KioskBoard (Furkan MT), virtual keyboard for kiosks: "keyboard" type, light theme, cropped to `.kioskboard-wrapper` after focusing its demo input | 2026-11-06 | yes, design only: the keyboard alone: three letter rows of large white keys with a soft bottom shadow on a pale grey tray, the label top-left in each key, a hairline divider, then a bottom row of wide keys (shift with a green caps dot, #+=, a very wide Space, Enter, Backspace) |
| ref-02-kioskboard-material.png (2800x904) | https://furcan.github.io/KioskBoard/ | KioskBoard (Furkan MT), "all" type, material theme | 2026-11-06 | yes, design only: the same tray with a digits row above the letters behind its own divider, and the modifier keys (shift, #+=, backspace) in a darker grey than the letter and Space/Enter keys |

Captured with a Playwright script (the keyboard only appears after an input is focused; `npm run ref`'s click did not reach it),
same 2x device scale as `npm run ref`. Dribbble shots 24286538 and 311550 (session 4 candidates) could not be captured: one
redirected mid-load, the other had no shot image the script could find.

## What we take

- ref-01: big, evenly spaced keys on a tray, the label in a fixed corner, the action row set apart under a divider, Space and
  Enter wider than letters.
- ref-02: digits as their own row above the letters behind a divider (our codes mix both), and function keys (backspace, clear)
  in a quieter tone than character keys, so a wrong tap is less likely.

## What we deliberately do not take

- QWERTY order: our codes use the 32-character alphabet without I, O, 0, 1 (`utils/personalCode.ts`), so the keypad shows only
  those characters, in alphabetical blocks, which is faster to scan for a code read off a phone than QWERTY.
- Space, Enter, Shift, the special-character layer and the Turkish letters (Ğ Ü Ş İ Ö Ç): a code has none of them; Enter is the
  screen's own "Open locker" button, shown only when six characters are in.
- The slide-up animation from the bottom edge: the kiosk keypad is part of the screen, not an overlay.

## Our states to design

Empty (six empty boxes from `elements/code-display`, keys enabled); typing (each press fills the next box, pressed key shows
`motion/press-feedback`); full (keys disabled except Backspace and Clear, the submit button enabled); checking (keys disabled,
inline loading); wrong code (boxes shake once, error line, the code kept for correction); locked out after repeated tries
(the API's refusal said, keys disabled); reduced motion (no shake, colour only). Touch targets at kiosk scale (88 px).

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

Typing the real six-character pickup code of a HELD order and submitting verifies it against `POST /api/orders/verify-personal-code`
on the real API (the next screen is the order's locker); a wrong code shows the API's message and changes nothing; Backspace
and Clear edit what was typed; only characters of the code alphabet can be entered; the physical keyboard also types (USB
keyboards on the kiosk PC).

## Reference comparison

Verdict (2026-11-06, `review/side-by-side-ref-01-*.png`, `side-by-side-ref-02-*.png`, `current-1080x1920.png` read): matches
the references' intent: a pale tray of large raised white keys (ref-01), the label set in each key, digits on their own row
behind a hairline divider and the function keys (Clear, Delete) in a quieter, darker tone on a row of their own (ref-02).
Differs on purpose: only the 32-character code alphabet in alphabetical blocks (no QWERTY, Space, Enter, Shift, special
characters or Turkish letters), labels centred and larger (48 px on 120 px keys, read at arm's length), the code shown as six
slots in two groups of three above the keys, and states drawn on those slots (next slot marked, checking greyed, wrong in red
with one shake, reduced motion: colour only). Building it found a real bug: a fast USB keyboard lost characters (each key
read a value from an older render); keys now read and write the latest value through a ref.

`app/` routes: none yet; `components/code-entry` pages (kiosk-buy, sell-code, return) will compose it.
