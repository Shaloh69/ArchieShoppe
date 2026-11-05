# sprites/onboarding-art

Tutorial illustrations

Status: 2 references saved and checked.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-dribbble-kurbatov-onboarding.png (1600x1200) | https://dribbble.com/shots/10469226-Onboarding-with-illustrations | Dribbble shot 10469226, Onboarding with illustrations (Volodymyr Kurbatov) | 2026-11-05 | yes, design only: the shot's own image, three phone onboarding screens on grey (black "Are you feeling limited in the office?" with a chained hand on a mouse, white "You can work anywhere." with a man walking with a phone, orange "Literally absolutelly anywhere." with a woman on a ledge with a laptop), bold black hand-drawn line art with one orange accent, Skip / dots / arrows; no Dribbble chrome |
| ref-02-dribbble-lupinus-onboarding.png (1600x1200) | https://dribbble.com/shots/15521702-Onboarding-Screen | Dribbble shot 15521702, Onboarding Screen (Liam Azizi for Lupinus Design) | 2026-11-05 | yes, design only: the shot's own image (the first of its three files), three white onboarding cards: "Welcome To Lupinus Find Your Products" (a woman reaching into a phone), "Respect Privacy Secure Payments" (a card passed with an arrow), "Free Delivery Offers" (a courier on a scooter with a gift), each scene on a thin ground line with small motion strokes, purple / blue / pink fills, Skip / Next / Start buttons |

Both downloaded from the shot's own CDN file. Rejected after looking: Dribbble 4821083 (800x600) and 5934865 (gradient
figures in a park, nothing about a task).

## What the real app has

- `components/tutorial` (gated): the how-it-works tour, Buying (browse, pay, code, unlock) and Selling (list, slot, code,
  drop, paid), one idea per step with a glyph tile, a title and two lines (copy in `tutorial.tsx`). The art for those steps
  is this item; the tour gains an `illustrated` option that puts the step's art where the tile is (the gated default stays
  the tile, so its baselines do not move).
- Style fixed by `theming/imagery` (gated): the spot line, paper fills out of register, marigold on the thing being acted
  on (encourage), green for the paid/celebrate step. The locker spot (`LockerSpot`) is reused for the unlock and drop
  scenes so the locker always looks the same.
- Who reuses it later: the shop `/help` page (how it works), the kiosk help and attract screens at kiosk scale.

## What we take

- ref-01: **each step is one moment of the action, drawn in one line ink with a single accent on the thing that matters**
  (the hand, the phone): ours puts marigold on the acted-on object of each step: the item under the magnifier (browse),
  the wallet's coin (pay), the code card (code), the open door (unlock), the photo (list), the free slot (slot), the item
  going in (drop), and green on the coin landing in the wallet (paid).
- ref-02: **commerce steps told as small scenes on a ground line, with short motion strokes for what is happening**
  (an arrow handing over a card, speed lines): ours draws every scene on the spot ground line, with two or three motion
  strokes where something moves (a coin dropping, a door swinging, a code appearing).

## What we deliberately do not take

- ref-01: the people (the mascot is its own item; these are objects), the black and orange full-bleed grounds, the chain
  (a joke about confinement), the hand-drawn wobble (ours is the spot line).
- ref-02: the purple and pink, the gradient-shaded figures, the scooter delivery (UniThrift has no delivery: pickup is at a
  locker), "Secure Payments" claims (money moves by admin action; we say what happens, not how safe it is).
- Never: a step drawn as something the system does not do ("verified" seals, cash in hand, delivery).

## Our states to design

- **Eight arts**: browse, pay, code, unlock, list, slot, drop, paid (the tour's "code" step is one code card for buyer and
  seller); registers encourage (marigold on the acted-on object) except paid (celebrate, green).
- **Sizes**: sm 112 (in the tour), md 160, lg 224 (help page, kiosk).
- **In the tour**: `TutorialDialog illustrated` shows the step's art instead of the glyph tile, for every step of both
  tracks; the default tour is unchanged.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

No backend. On `/harness/sprites/onboarding-art?live=tour` (the real illustrated tour in the top layer):
1. **Every step has its art**: walking Next through Buying shows browse, pay, code, unlock arts in that order, Selling
   shows list, slot, code, drop, paid, each matching `data-tutorial-step`; Back and the Stepper agree.
2. **Registers**: every art but paid carries marigold (accent ink), paid carries green (cheer) and no accent.
3. **The gated tour is untouched**: the plain `TutorialDialog` (no `illustrated`) still draws the glyph tile and no art.
4. **The arts are distinct**: eight different drawings, each at its size's box (112/160/224).
5. Closing the illustrated tour still writes `ut_tutorial_seen` (the same tour, only the picture changes).

## Reference comparison

Side-by-sides (1440): `review/side-by-side-ref-01-dribbble-kurbatov-onboarding.png`,
`review/side-by-side-ref-02-dribbble-lupinus-onboarding.png`; current captures at 390, 768, 1440 in `review/`. Read
2026-11-05.

- **ref-01 matches in intent:** one moment of each step in one dark line ink with a single warm accent on the acted-on
  thing (the item under the magnifier, the coin going in, the code boxes, the open door, the photo, the free slot, the
  parcel going in); one illustration per step above its heading and two lines, with Skip and the step's progress.
- **ref-01 deliberately differs:** objects, not people; paper, not black or orange full-bleed screens; the spot line, not a
  hand-drawn wobble; green instead of marigold on the paid step, so payment reads as done.
- **ref-02 matches in intent:** commerce steps as small scenes on a thin ground line with short motion strokes (the coin's
  drop line and spark, the arrows into the locker, the burst on paid).
- **ref-02 deliberately differs:** no figures, no purple / pink, no delivery scene (pickup is at a locker), no claims about
  secure payment.
- Honest weak spot: the paid step's copy in the gated tour ("When a buyer collects it, the sale lands in your wallet") is
  looser than the server (`completeOrder`: the seller is credited when the order completes, by admin or when the hold
  ends). Not changed here (it is the gated tutorial's copy and baselines); recorded in PROGRESS for the `/help` page and
  the tutorial's next revision.

Works (`qa/tests/works/shop/sprites-onboarding-art.works.spec.ts`, 3/3): the real illustrated tour in the top layer shows
browse, pay, code, unlock through Next, the right art after Back and after a Stepper jump, then list, slot, code, drop,
paid for Selling, each art equal to `data-tutorial-step`; every step but paid is encourage with marigold, paid is
celebrate with green and no marigold; Got it closes it and writes `ut_tutorial_seen`; the plain tour still draws its
glyph tile and no art; eight distinct drawings at 160 px and sizes 112 / 160 / 224.
