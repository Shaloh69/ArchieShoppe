# sprites/attract-art

The idle (attract) screen's artwork on the kiosk /welcome: one large scene that says "a campus thrift shop in lockers" from
across the corridor. Kiosk only. Drawn in the template's spot style (`theming/imagery`), per-app copy in
`client/kiosk/components/attract-art/`.

Status: references saved and checked by eye 2026-11-06.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-undraw-shopping-bags.png (1488x1053) | https://undraw.co/illustration/shopping-bags_nfsf | unDraw (Katerina Limpitsouni), "Shopping Bags", open-source illustration (captured by script, clipped to the illustration) | 2026-11-06 | yes, design only: two faceless figures walking with shopping bags on one thin ground line; flat fills, one accent colour (violet) on a top and a big bag, greys for the rest, no outlines |
| ref-02-undraw-package-arrived.png (1488x1248) | https://undraw.co/illustration/package-arrived_twqd | unDraw (Katerina Limpitsouni), "Package Arrived" (captured by script, clipped to the illustration) | 2026-11-06 | yes, design only: one figure carrying a parcel with a check badge in front of a large pale house shape; the building is a quiet light-grey backdrop and the person and parcel carry the colour |

## What we take

- ref-01: people with their bags on one ground line; one accent colour on the things that matter, everything else quiet.
- ref-02: a large calm backdrop shape that names the place (for us the locker bank), with the person and the item in front
  carrying the accent, and a small check that says "done".

## What we deliberately do not take

- unDraw's violet and its outline-free flat fills: the template's spot style (one-line ink, paper fills out of register,
  marigold accent, green cheer), so the welcome scene matches the instruction art and the shop's onboarding art.
- A house: the backdrop is the kiosk's own locker bank (2 x 3 doors, S-01 to S-06), one door open.

## Our states to design

One scene at kiosk scale (about 900 x 640 inside the welcome screen), reduced motion is the same still picture; the attract
loop (motion/attract-loop) may later move the door and the tote.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

The scene is an img named for what it shows, drawn as vector (sharp on the 1080 x 1920 panel), in the spot inks (tokens
resolve, never the black fallback), with six locker doors labelled S-01 to S-06 like the real bank.
