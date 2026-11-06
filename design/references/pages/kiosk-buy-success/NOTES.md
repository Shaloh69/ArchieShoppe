# pages/kiosk-buy-success

/buy/success?orderId&slot&code&status&item&new (app/(rebuilt)/buy/success, `components/buy-success/`)

Status: built from the gated template and kiosk items in gate.json `reuses` (owner ruling 2026-11-04, one overall template); no
reference images of its own. The template items carry their own checked references (motion/success-celebration: Ghosh "Payment
Successful" and the Yu-Hsin kiosk "Thanks for your payment"; components/locker-unlock: Ant Design Progress ring and Statistic timer).

## What the real app has

- Today (`review/before-1080x1920.png`, 2026-11-06): the mascot, a "Pickup" eyebrow, "Order Confirmed", a painted locker door, one card
  (item, slot, pickup code in six boxes, keep-it note), three step chips, and Open locker over "Leave without opening".
- Real data: the URL (`orderId`, `slot`, `code`, `status`, `item`, `new`), from Pay at /buy/confirm or from the pickup code typed at
  /buy (that path never signs in, so no order fetch is made). `POST /api/orders/verify-personal-code {code, open:true}` opens the locker
  (UNLOCK_SLOT to the ESP32, 5 s) and never changes the order. A REFUND_REQUESTED order is a return.

## What we take

- `motion/success-celebration`: the ring draws, the circle fills, the check; the same circle with "Goodbye" for the last 3 seconds.
- `components/locker-unlock` and `motion/unlock-countdown`: the ring that empties over the 5 s window, "Door unlocked" and the seconds,
  then "Did the door open?" with Open again; the unreachable state with Try again and Ask an attendant (now says so on screen).
- `components/screen-header` and the "Open" step (finished, 4 of 4, once the door has opened); `elements/button`; `sprites/icon-set`;
  `theming/palette`, `theming/typography`, `theming/spacing-radius-shadow`, `theming/iconography`; `motion/screen-transitions` (the screen arrives forward, Leave is a reset to /welcome).

## What we deliberately do not take

- The mascot and eyebrow, the painted locker door, the three step chips, the success toast (removed from buy-confirm too: the
  confirmation is now the screen itself), "Order Confirmed" as a heading that said nothing about money.

## Our states to design

- Bought (just paid), pickup (typed code), return (REFUND_REQUESTED: put it back, then Continue to photo), unreachable (the board did
  not answer: Try again, Ask an attendant, which shows the slot and code to show them), open (the 5 s window), done (item taken, the
  15 s countdown back to /welcome), goodbye (the last 3 s), unavailable (no order in the URL). Reduced motion: the rest frames.
- One 1080x1920 screen in every state (checked: every baseline is exactly 1920 tall); the shared celebration and ring are drawn
  smaller here by this page's CSS.

## Works check (CLAUDE.md §1.2)

`qa/tests/works/kiosk/pages-buy-success.works.spec.ts` against the local API and DB (serial: it creates listings), 6/6:
1. A real paid order: the item, locker and code on screen are the DB's; no request to the board before the press; order still HELD.
2. Open locker sends the real code with `open:true`; no board on this machine so unreachable; Ask an attendant shows the slot; HELD.
3. A board that answers (stubbed): 5 s window, "Item taken. Enjoy it.", Goodbye, then /welcome.
4. A return: no Continue to photo until the door opened; then it carries the order to /return as `unlocked=true`.
5. No order in the URL: "We could not find this order", no locker drawn.
6. Leave without opening goes to /welcome; the order stays HELD.
The solenoid itself is checked on the kiosk PC, not from here: the board is not reachable from this machine.
`qa/tests/kiosk-buy-flow.spec.ts` (pay, then this screen, then the code typed at /buy) was updated to the new screen's words and hooks.

## Rebuilt, not restyled (CLAUDE.md §1.2)

- Before: `review/before-1080x1920.png`.
- Layout change: from a mascot over a painted locker door, an info card and three step chips with the button in a floating panel, to
  the flow header (step 4 of 4), a celebration mark and the headline, the order card with the code as six large boxes, the locker
  ring with its own instruction and the Open locker button, and Leave pinned at the foot; the headline changes with each beat.
- New content: the live 5-second ring and countdown, the "Item taken" and Goodbye beats with the 15 s return counter, the
  unreachable state's attendant help, the return branch, the "no order found" state, the finished step header.
- Evidence: `review/before-after-1080x1920.png` side by side, read, verdict below.

## Reference comparison

Verdict (2026-11-07, `review/before-after-1080x1920.png` and the bought, open, done and unreachable baselines read): the screen now
does one thing in order: say it worked, show the code you must keep, then open the door with a ring that visibly runs out. It
deliberately differs from the kiosk "Thanks for your payment" reference in staying on screen for the whole pickup rather than
only celebrating, since the locker still has to be opened here.
