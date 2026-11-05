# sprites/instruction-art

How to place / take an item at the kiosk: the pictures in the How it works overlay and on the locker screens. Kiosk only. Drawn
in the gated template's spot style (`theming/imagery`, `client/shop/components/imagery/spot.tsx`: one-line ink, one accent on
the acted-on thing, the same LockerSpot locker everywhere), per-app copy in `client/kiosk/components/instruction-art/`.

Status: references saved and checked by eye 2026-11-06.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-aiga-baggage-lockers.png (1920x2430) | https://commons.wikimedia.org/wiki/File:Aiga_baggagelockers.svg | AIGA / U.S. Department of Transportation symbol signs, "Baggage lockers" (public domain), rendered PNG from Wikimedia Commons | 2026-11-06 | yes, design only: the pictogram alone on white: a solid key above a heavy square frame holding a suitcase; nothing but black shapes |
| ref-02-nps-lockers-storage.png (1920x1920) | https://commons.wikimedia.org/wiki/File:Pictograms-nps-services-lockers-storage.svg | U.S. National Park Service map pictograms, "Lockers / storage" (public domain, NPS Graphics), rendered PNG from Wikimedia Commons | 2026-11-06 | yes, design only: the NPS tile alone: a rounded square outline, a key above a framed suitcase, lighter key and thinner frame than AIGA's |

## What we take

- ref-01: the locker as a heavy frame and the thing inside as one clear silhouette, readable from across a corridor; one idea
  per picture (the key = it opens, the case = it holds your thing).
- ref-02: the same idea on a rounded tile, so a set of pictures sits together as a row of equal cards.

## What we deliberately do not take

- Solid black glyphs and the key: the kiosk opens by a code on the screen, there is no key; our pictures are the template's
  one-line spot drawings with a single marigold accent, so they match the shop's onboarding art and the mascot.
- Suitcases: UniThrift items are clothes, books, gadgets; the item is a tote with a tag (the template's item mark).

## Our states to design

Four pictures, one moment each: open (a hand on the screen's Open locker, the locker door with a small motion stroke), place
(the item going into the open locker), take (the item coming out), close (the door shut with a check). Each at kiosk size
(lg spot, 360 px) and inside the overlay's picture strip; reduced motion is the same still picture.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

The overlay's buying track shows open + take, the selling track open + place + close, each with its alt text naming the
action; the pictures are decorative-but-labelled SVGs (role img with a label) and scale without blurring at 1080 x 1920.

## Reference comparison

Verdict (2026-11-06, `review/side-by-side-ref-0*.png`, `current-1080x1920.png` read): the references' locker-as-a-frame with one
clear thing inside and one idea per picture, on equal tiles; differs on purpose: the template's spot style (one-line ink,
paper fills out of register, marigold on the acted-on door or tote, green on done) instead of solid black, a tote instead of a
suitcase, no key (a code on the screen opens it), arrows and swing strokes for the movement. First capture was solid black
(the spot tokens are scoped to `.spot`); the class is on every picture now and the works spec checks the tokens resolve.
