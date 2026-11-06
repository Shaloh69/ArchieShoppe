# pages/kiosk-buy

/buy (app/(rebuilt)/buy, `components/buy-code/` on the shared `components/code-entry/`)

Status: built from the gated template and kiosk items in gate.json `reuses` (owner ruling 2026-11-04, one overall template); no
reference images of its own. The kiosk-only items it composes carry their own checked references (components/screen-header:
USWDS step indicator, Ant Design navigation steps; components/keypad: KioskBoard keyboard and its material theme;
motion/code-entry-feedback: the Larussa PIN reject/accept and amelysa passcode frame strips).

## What the real app has

- Today (`review/before-1080x1920.png`, captured 2026-11-06 before any code): the mascot over "PICK UP / Enter Your Pickup
  Code", six boxes, three step chips ("Type your code", "Your locker opens", "Take your item, close the door"), the old keypad in
  a card with Clear and Check code side by side, and "New here? Buy something right now instead →". The result of a check is a
  toast: a wrong code shakes the boxes and a toast says "That code didn't work" with the API's raw message ("Invalid code or
  nothing to unlock right now"); an accepted code jumps straight to /buy/success.
- Real data: `POST /api/orders/verify-personal-code` with `{ code, open: false }` (only looks; the locker opens on the next
  screen) answers the order (id, status HELD or REFUND_REQUESTED, slotId, personalCode, item) or 404.

## What we take

- `components/screen-header`: the flow's header at touch size: Cancel (no Back on a first step), the steps "Your code / Your
  locker / Take it", "1 of 3 Your code", the title and where the code is.
- `components/keypad`: the code alphabet keypad (no I or O, digits on their own row, Clear and Delete quieter), the USB keyboard
  typing too, and its `CodeSlots` boxes.
- `motion/code-entry-feedback`: the typed pop, the refused shake and red then clearing after `WRONG_CLEAR_MS`, the accepted
  green; the found card rises in after it.
- `motion/screen-transitions`: on to /buy/success is `forward`, Cancel to /welcome is `reset`.
- `elements/button`: the primary is the template's ink button with its pressed bevel, full width at 112 px.
- `sprites/icon-set` and `theming/iconography`: success, error, person and help glyphs.
- `theming/palette`: ink primary, the refusal in critical-11 with its glyph (never colour alone), the found card in the positive
  tones.
- `theming/typography`, `theming/spacing-radius-shadow`: touch scale (pages/kiosk-welcome NOTES, "Touch scale"), panel radius.

## What we deliberately do not take

- From today's screen: the mascot header, the eyebrow, the three step chips under the boxes (the header carries the steps),
  Clear beside Check (Clear is on the keypad), the toasts (the result belongs on the screen, where the person is looking).
- From the keypad references: a full QWERTY layout and the PIN pad's auto-submit on the last digit (a typo would count as a
  refused code; Check is one deliberate press).

## Our states to design

- Empty: the hint "6 letters and numbers. There is no I or O in a code.", Check disabled.
- Typed (1-5): the boxes filling, the next one marked.
- Checking: "Checking your code…", keypad and Check disabled.
- Refused: the reason in words (404: "No order is waiting for that code. Check the 6 characters on your order."; 400: type all
  6; network or 5xx: "Could not reach UniThrift just now. Try again."), the boxes shake, tint and clear; typing clears the reason.
- Accepted: "<item> is in locker S-0x" / "Next, go to the locker and press Open." (or "Return to locker S-0x" / "You asked for a
  refund: put the item back in this locker."), then /buy/success after FOUND_MS (1.4 s).
- Reduced motion: no shake, pop or rise; the colours and words still change. QA mode freezes them.

## Works check (CLAUDE.md §1.2)

`qa/tests/works/kiosk/pages-buy.works.spec.ts` on the real /buy against the local API and DB (serial: it creates listings):
1. A real paid order (a listing, a funded buyer, a real purchase): its code typed on the keypad shows the item and its DB
   locker, then /buy/success carries the DB's order id, code, slot and HELD; the order and the locker's status are unchanged
   (the check only looked).
2. A code no order has: the 404 reason in words, the boxes clear after the shake, the reason stays, typing clears it.
3. A real order with a refund requested (REFUND_REQUESTED in the DB): "Return to locker S-0x", and the status goes on.
4. A USB keyboard types (lower case accepted), Backspace deletes, Enter sends exactly `{ code, open: false }`.
5. "No code? Sign in instead" opens /buy/login, Cancel /welcome, Help is /help; the API answering 500 says so in words.
Also `qa/tests/kiosk-buy-flow.spec.ts` (the whole buy flow, kept) types a real code here and lands on /buy/success.

## Rebuilt, not restyled (CLAUDE.md §1.2)

- Before: `review/before-1080x1920.png`.
- Layout change: from a centred mascot header with chips under the boxes and a keypad card holding Clear | Check, to a task
  screen: the flow header with Cancel and the step count at the top, the boxes with a status line under them in the middle, the
  keypad tray and one full-width Check at the bottom, the other ways in as two pills under it.
- New content: the result on the screen (the order's item and locker before moving on; a refusal in words that says what to
  do); where the code is; the return case named for what it is; a Help way out; "No code? Sign in instead" (to find the order
  signed in, pages/kiosk-my-orders).
- Evidence: `review/before-after-1080x1920.png` side by side, read, verdict below.

## Reference comparison

Verdict (2026-11-06, `review/before-after-1080x1920.png` and the five state baselines read): a code screen keeps an inherent
order (what to do, the boxes, the keys), and that order stays; everything around it changed. The centred mascot hero with an
eyebrow becomes a left-aligned task header with Cancel and a step tracker ("1 of 3 Your code"), as the screen-header references
do; the three chips under the boxes are gone (the tracker carries them); under the boxes is one status line that holds the
result of the check (the refusal in words, or the order's item and locker), where the old screen used toasts; Clear moves onto
the keypad tray and one full-width ink Check replaces the Clear | Check pair, as the keypad references keep their action row
apart; the text link becomes two pills (Sign in instead, Help). Found and fixed while reading the first baselines: the empty
boxes collapsed to slivers (the gated slots share their row's width, so the row now has one).
