# pages/kiosk-sell-code

/sell/code (app/(rebuilt)/sell/code, `components/sell-code/`, on the shared `components/code-entry/`)

Status: built from the gated template and kiosk items in gate.json `reuses` (owner ruling 2026-11-04, one overall template); no
reference images of its own. The template items carry their own checked references (components/keypad, motion/code-entry-feedback,
components/screen-header). It is the seller's twin of the gated /buy pickup-code screen and shares its composition.

## What the real app has

- Today (`review/before-1080x1920.png`, 2026-11-06): the mascot and a "Drop off" eyebrow over "Enter Seller Code", six boxes, three
  step chips, a brown keypad with Backspace, and Cancel / Verify at the foot; a toast said the code was accepted.
- Real data: `POST /api/items/verify-seller-code {code, open:false}` answers `{item, unlocked}` (item title, `slotId`,
  `subscriptionPlan.durationDays`) for an ACTIVE listing, 404 for a code that is not active or not yet approved, 400 for an empty code.
  The check only looks; the locker opens on the next screen.

## What we take

- `components/screen-header` (the flow's three steps, "1 of 3 Your code", Cancel), `components/keypad` with
  `motion/code-entry-feedback` (the boxes, the shake and clear on a refusal, green on acceptance), `elements/button` (one Check code
  button), `sprites/icon-set` with `theming/iconography`, `theming/palette`, `theming/typography`, `theming/spacing-radius-shadow`;
  `motion/screen-transitions` (accepted code moves forward to /sell/slot, Cancel is a reset to /welcome).

## What we deliberately do not take

- The mascot and eyebrow, the three step chips under the boxes, the brown key caps, the twin Cancel / Verify buttons, the "What's
  this?" overlay link, and the accepted-code toast (the result is on the screen itself now).

## Our states to design

- Empty (Check disabled), typed, checking (request held), refused (the API's reason in words, boxes shake and clear, the reason
  stays until typing resumes), accepted (green boxes, the item, its locker and the days, then the move on after 1.4 s), the API down
  ("Could not reach UniThrift just now"). Reduced motion: the rest frames. A USB keyboard types and Enter checks.
- Fixed 2026-11-07 (it was inherited from the shared code screen and the gated /buy: 1939 to 1947 px tall, 19 to 27 px past the 1920 kiosk
  screen): the shared code screen now has tighter gaps, and every /buy and /sell/code baseline is exactly 1920 px. /return gets it when rebuilt.)

## Works check (CLAUDE.md §1.2)

`qa/tests/works/kiosk/pages-sell-code.works.spec.ts` against the local API and DB (serial: it creates listings), 5/5:
1. An approved listing's code: the screen shows its item, locker and the plan's days (all from the DB), the request is
   `{code, open:false}`, then /sell/slot carries the DB slot and item id; the listing stays ACTIVE and the locker's status is unchanged.
2. A wrong code: "A new listing works only after an admin approves it", the boxes clear, typing clears the reason.
3. A USB keyboard types the code, Backspace deletes, Enter checks with `open:false`.
4. Help goes to /help, Cancel to /welcome, and a 500 says "Could not reach UniThrift just now. Try again."
5. /sell redirects to /sell/code.
No hardware is driven here: the check never opens the locker (that is /sell/slot).

## Rebuilt, not restyled (CLAUDE.md §1.2)

- Before: `review/before-1080x1920.png`.
- Layout change: from a centred mascot, title and a floating keypad panel with step chips between them, to the flow header with its
  numbered steps, the code boxes with one truthful line under them, a full-width keypad, one Check code button and a help link.
- New content: the accepted result (item, locker and "yours for N days", from the item and its plan), the refusal that explains
  admin approval, the "1 of 3" step header, the Help link, and the 500 state's own message.
- Evidence: `review/before-after-1080x1920.png` side by side, read, verdict below.

## Reference comparison

Verdict (2026-11-07, `review/before-after-1080x1920.png` and the five baselines read): the old screen decorated the task; the new
one is the task: type, see what you typed and what it found. It deliberately differs from a generic PIN pad in a full A to Z
keypad without I and O, since a seller code is letters and numbers.

## Phase 5E E11.22 (2026-11-11, session 19): the code collects an item left in the locker

docs/decisions/pickup-clock-and-collection.md. When the API answers `collect: true` (the listing's rental ended with the item
inside), the found line reads "Collect <item> from locker S-04" with "Your locker rental ended, so it is off sale. Next, go to the
locker, press Open and take it out.", and /sell/slot opens as a collection ("Collect", "Take your item out and close the door.",
Continue goes home instead of to the drop-off photo). Same components (code-entry found line, the unlock screen); words only.
Works: a real drop-off and expiry, the code typed on the keypad, Open with a board connected frees the locker in the DB.
