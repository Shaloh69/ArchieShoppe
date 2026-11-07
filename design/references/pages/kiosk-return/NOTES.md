# pages/kiosk-return

/return (app/(rebuilt)/return, `components/return/`, on the shared `components/code-entry/`)

Status: built from the gated template and kiosk items in gate.json `reuses` (owner ruling 2026-11-04, one overall template); no
reference images of its own. The template items carry their own checked references (components/keypad, components/locker-unlock,
components/camera-capture, motion/success-celebration, theming/imagery). The pickup-code beat shares /buy's and /sell/code's
composition; the locker beat shares /buy/success's.

## What the real app has

- Today (`review/before-1080x1920.png`, captured before any code): the mascot and a "Return" eyebrow over "Return an Item", six
  boxes, three step chips, a brown keypad with Backspace, Cancel / Check code at the foot; then (separate screens, same template)
  a slot card with Open locker, the old camera panel, and a "Photo Captured" done card. Toasts carried every result.
- Real data: `POST /api/orders/verify-personal-code {code, open:false}` answers `{order, unlocked}` (item title and photo, `slotId`,
  status); since 2026-11-08 also `refund {status, policy, buyerRefundAmount, requestedAt}` for a return (docs/decisions/
  kiosk-return-process.md). `POST /api/orders/kiosk-return {code}` (new) marks the item back: the refund moves to PROCESSING.

## What we take

- `components/screen-header` (the flow's three steps "Your code", "Put it back", "Photo", n of 3, finished on done, Cancel/Leave),
  `components/keypad` with `motion/code-entry-feedback` through `components/code-entry` (boxes, shake and clear on a refusal, the
  found card), `components/locker-unlock` with `motion/unlock-countdown` (nothing opens until Open locker), `components/camera-capture`
  with `motion/capture-countdown` (live camera, or the locker camera when the browser has none), `motion/success-celebration` (done),
  `theming/imagery` (the item photo plate), `elements/button`, `sprites/icon-set` with `theming/iconography`, `theming/palette`
  (positive for the money coming back, caution for "ask an attendant"), `theming/typography`, `theming/spacing-radius-shadow`;
  `motion/screen-transitions` (Cancel and the end reset to /welcome).

## What we deliberately do not take

- The mascot and eyebrow, the step chips under the boxes, the brown key caps, twin Cancel / Check buttons, every toast (results are
  on the screen), the old "Skip photo / Capture" pair (the camera component owns its actions), and the done card that said
  "Photo Captured" without saying what happens to the money.

## Our states to design

- Code: empty, typed, checking, refused (a wrong code: the API's 404 in words; a code with no refund request: how to ask for one in
  UniThrift), accepted (the item, its locker and the amount coming back), the API down.
- Put it back: the item card (photo, title, locker, the amount and policy in words), the locker ready / open / unreachable (ask an
  attendant), "It is inside: take the photo" only after the locker opened.
- Photo: the camera component's states (live, locker camera, countdown, saving, unavailable with Continue without a photo).
- Done: saving, done (three steps: back in the locker, photographed or not; an admin checks it; the amount to the wallet), unsaved
  (kiosk-return failed: tell an attendant), the 20 s return to /welcome.
- The deep link from /buy/success (?orderId&slot&code&unlocked=true) starts at the photo and looks the refund up without opening.
- One 1080x1920 screen per beat, no scrolling. Reduced motion: the rest frames.

## Works check (CLAUDE.md §1.2)

`qa/tests/works/kiosk/pages-return.works.spec.ts` against the local API and DB (serial: it creates listings and orders):
1. A refund-requested order's code: the found card shows the item, the locker and the amount from the DB; Open locker sends
   `open:true` (the board is not connected locally, so the unreachable state and the attendant line are what show; the order is
   unchanged); with the board answering (the unlock answer mocked to `unlocked:true`) the ring counts down and the photo step opens.
2. Photo by the locker camera (camera_server faked over /ws/camera, no browser camera): a RETURN capture row for the order's item,
   then done: the refund is PROCESSING in the DB, one ITEM_RETURNED event with photo:true, the screen shows the amount and steps.
3. Continue without a photo (no camera at all): done, the refund is PROCESSING, the event has photo:false, the buyer's balance is
   unchanged.
4. A HELD order's code is refused with how to request a refund; a wrong code says so; Cancel goes to /welcome.
5. The /buy/success deep link starts at the photo with the item and amount looked up.
Hardware: the kiosk PC was offline on 2026-11-08; the real locker and camera are checked when it is back (PROGRESS owed list).

## Rebuilt, not restyled (CLAUDE.md §1.2)

- Before: `review/before-1080x1920.png`.
- Layout change: from a centred mascot, title and floating keypad panel with step chips, and toast-driven follow-up screens, to one
  flow under a numbered header: the code boxes with one truthful line, a full-width keypad and one Check button; then an item card
  above the locker ring; the camera; and a done screen with a vertical "what happens next" list.
- New content: what comes back to the wallet and why (the refund's amount and policy, new API field), the item's own photo and
  title while putting it back, the refusal for a code with no refund request and how to fix it, the done screen's three steps with
  the real refund state (PROCESSING via the new kiosk-return), the attendant line when the locker does not answer, the help link.
- Evidence: `review/before-after-1080x1920.png` side by side, read, verdict below.

## Reference comparison

Verdict: pending the gate.
