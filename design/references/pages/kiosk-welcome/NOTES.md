# pages/kiosk-welcome

/welcome (app/(rebuilt)/welcome, `components/welcome/`)

Status: built from the gated template and kiosk items in gate.json `reuses` (owner ruling 2026-11-04, one overall template); no
reference images of its own. The kiosk-only items it composes carry their own checked references (motion/attract-loop: Yu-Hsin's
"Pay here" kiosk attract and SimpleBank's ATM idle screen; sprites/attract-art and instruction-art; elements/qr-code;
components/overlay).

## What the real app has

- Today (`review/before-1080x1920.png`, captured 2026-11-06 before any code): a full-screen crossfading carousel of the admin's
  four ad slides (how it works, recent items, safety, QR) over the old animated background, a "How it works" chip in the corner,
  the mascot, "Tap to start", and two pulsing buttons BUY and SELL. Return is not reachable from it (only from inside /buy), the
  kiosk's locker state is not shown anywhere, and the arrival sign-out runs once at mount, so a session the refresh cookie
  restores after a full reload is never ended (found while building this; fixed here, pinned by the works spec).
- Real data: `GET /api/lockers` (six slots: EMPTY / OCCUPIED / LOCKED / UNLOCKED / ERROR / OUT_OF_SERVICE), `GET
  /api/kiosk-ad-slides` (the admin's active slides from /kiosk-ads, each with its kind, order, duration and content), `GET
  /api/items?sortBy=newest&limit=N` (the recent-items slide). Found here: the public locker reads returned each slot's item with
  its `sellerCode` and the seller's email (security fix `a8b2bc2`, docs/decisions/seller-code-hidden-from-locker-reads.md).

## What we take

- `motion/attract-loop`: the IDLE view is its resting screen (one message at a time, its picture first, the start pill
  breathing) and a touch on it lifts the slide away before CHOOSE comes up; it now keeps each slide's own duration (the admin's
  `durationMs`), a default when absent, rest frames unchanged.
- `motion/screen-transitions`: every move off this screen (a task) is `forward`, and arriving back here is `reset`.
- `sprites/attract-art`, `sprites/instruction-art`: the pictures of the slides (the lockers for the first step, place and take
  for the next, close for safety).
- `sprites/icon-set` and `theming/iconography`: the task icons (locker, sell tag, refund, browse), Help, the brand mark; the icon
  sizes re-set at touch scale (below).
- `elements/qr-code`: the shop's code, on the QR slide (lg) and on CHOOSE (md) with the short URL under it.
- `elements/price`: the recent-items slide's prices through the template's `formatPeso` (always the centavos).
- `components/overlay`: "How it works" on CHOOSE opens the gated tour.
- `theming/palette`: paper ground, ink text, marigold task discs; the locker words' tones from the status roles (free positive,
  closed caution, open marigold), each also a word and a dot, never colour alone.
- `theming/typography`, `theming/spacing-radius-shadow`: Bricolage titles and Figtree text at touch scale, panel radius and the
  raised shadow on the cards.
- `theming/imagery`: the recent listings' photos in the 3:4 frame, the "No photo yet" plate when there is none.

## Touch scale (the kiosk's re-set of the template, `client/kiosk/styles/kiosk-scale.css`)

The kiosk is one portrait 1080x1920 panel read from arm's length, so the template's nine type points and ten spacing steps are
set larger under `html[data-surface="kiosk"]`: display 104 px, title-1 72, title-3 40, body-lg 32, body 28, caption 20; sp-9 112;
targets `--kiosk-target` 88 px (about 2 cm), secondary 72 px, keypad keys 120 px; the gutter 64 px. Added with this page: the
icon sizes xs 24, sm 32, md 40, lg 56, xl 80. Names, families, weights and colours stay the template's.

## What we deliberately do not take

- From today's screen: the animated background, the BUY / SELL pair as the only way in, the mascot halo and pulsing buttons, the
  corner "How it works" chip as the only help.
- From the attract-loop references: the Yu-Hsin kiosk's payment-terminal framing and SimpleBank's bank branding.
- The admin's safety copy says "verified locker"; the fallback copy (API down) says "a locked locker" (G5: the system photographs,
  it does not verify). The admin's own rows are shown as the admin wrote them.

## Our states to design

- IDLE populated: brand + Help, the attract loop on the admin's slides, the lockers strip "N of 6 free" with six cells.
- IDLE loading: the loop on the fallback slides, the strip as six bones.
- IDLE empty: no lockers set up ("No lockers are set up yet."), no slides from the admin (fallback slides).
- IDLE error: "Locker status is not available right now. Every task still works.", fallback slides.
- CHOOSE: "What would you like to do?", four task cards (Pick up an order, Drop off an item, Return an item, Shop right here),
  each saying what you need, the shop QR card, How it works, Back to the start, the 30 s note. Fits the one 1920 px screen.
- Reduced motion: nothing moves (the loop changes slides without moving; the cards do not rise). QA mode holds slide 0.

## Works check (CLAUDE.md §1.2)

`qa/tests/works/kiosk/pages-welcome.works.spec.ts`, on the real /welcome against the local API and DB (5/5):
1. The strip equals `GET /api/lockers` and the DB (each word, "N of 6 free" = EMPTY rows); an admin's
   `PATCH /api/lockers/:slot/status` to OUT_OF_SERVICE shows as Closed after a reload (restored to EMPTY).
2. The loop's first message is the first active admin row's; with that row switched off (`PATCH /api/kiosk-ad-slides/:id`) it
   starts on the next, the recent-items slide, whose three cards are the API's newest listings in order (restored).
3. A touch brings up CHOOSE; the four tasks are /buy, /sell/code, /return, /buy/login and each opens its real screen; Back to the
   start and 30 s without a touch (a fake clock; a touch at 20 s re-arms it) return to IDLE; How it works opens the gated
   dialog and Escape closes it; Help links to /help.
4. A buyer signed in at /buy/login, then a full reload onto /welcome: the screen calls logout, the refresh cookie no longer
   refreshes, and the next screen's own restore fails (the old once-at-mount check would not have logged out at all).
5. The lockers and slides requests failing: the strip says so, the fallback slides run, a task still opens its screen.

## Rebuilt, not restyled (CLAUDE.md §1.2)

- Before: `review/before-1080x1920.png`.
- Layout change: from one crowded screen (a carousel filling the middle over an animated background, two pulsing BUY / SELL bars
  at the bottom) to two views of one screen: IDLE (brand bar with Help, the attract loop centred, the lockers panel at the foot)
  and, on a touch, CHOOSE (the question, a 2x2 grid of task cards, a wide QR card, two quiet buttons), which returns to IDLE by
  itself.
- New content: the six lockers' live state with the free count; Return and Shop right here as tasks of their own; what each task
  needs before you start; a Help entry (/help, the new page); the admin's per-slide durations honoured slide by slide.
- Evidence: `review/before-after-1080x1920.png` side by side, read, verdict below.

## Reference comparison

Verdict (2026-11-06, `review/before-after-1080x1920.png` and `current-1080x1920.png` read): IDLE matches the attract-loop
references' intent (one calm message with its picture, a single start pill, a touch bringing the choices up, as SimpleBank's
idle screen does) and adds the lockers panel neither reference has; CHOOSE differs on purpose from both (task cards that say
what you need, instead of a bank's menu or a payment prompt). Nothing of the old screen survives: no BUY / SELL bars, no
animated background, no corner chip.
