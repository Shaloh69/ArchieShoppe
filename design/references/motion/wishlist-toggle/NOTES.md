# motion/wishlist-toggle

Save / unsave item

Status: 2 references saved and checked.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-dribbble-twitter-heart-frames.png (1600x1288) | https://dribbble.com/shots/2416983-Twitter-Heart-Animation | Dribbble shot 2416983, Twitter Heart Animation (Vu Nguyen); 16 of its GIF's 101 frames (2.0 s), times from the GIF's delays | 2026-11-05 | yes, design only: the GIF frames only, on white: a grey heart; pressed, a pink disc bursts out behind it (0.26 s) and the heart comes back red and slightly bigger inside a ring of small coloured dots that fly outward and fade (0.40-0.80 s), settling red (0.94 s); pressed again it swells a little and turns grey (1.34-1.46 s) |
| ref-02-dribbble-add-to-cart-frames.png (1600x1288) | https://dribbble.com/shots/9713067-Add-to-cart | Dribbble shot 9713067, Add to cart (Aaron Iker); 16 frames of its own 5.7 s video at 0.36 s steps | 2026-11-05 | yes, design only: the video frames only, on lavender: a dark "+ Add to cart" button; pressed, the label leaves, a cart rolls in, the item drops into it (1.4-2.2 s), a check appears on the cart (2.5-3.2 s), the cart rolls out and the label returns (4.3-5.4 s) |

ref-01 from the shot's own GIF (System.Drawing, GIF delays), ref-02 from its own video (`qa/.frames.mjs`).

## What the real app has

- The gated `components/item-card` has the heart: `SaveButton` + `useSave` (`POST /api/wishlist/:id` toggles; the state
  follows the API's answer; a "Saved" toast with Undo (`DELETE`), "Removed from Saved"; a failure leaves the state and
  offers Retry). Saved count on the card (`savedCount`).
- What it lacks is the moment: today the heart just swaps outline → fill.

## What we take

- ref-01: **on save, a quick burst behind the heart, the heart pops slightly bigger and settles filled, a ring of small
  dots flies out and fades**; **on unsave, a small swell back to the outline, no burst**. Ours: a critical-9 disc grows
  behind the heart and fades (260 ms), the heart scales 0.8 → 1.2 → 1 (360 ms), eight small marigold and critical dots
  fly out 10 px and fade (420 ms); unsave: the outline heart scales 1.1 → 1 (200 ms).
- ref-02: **the confirmation happens on the control itself and it returns to rest on its own**; the motion plays only
  when the API said it worked. Ours: the moment plays after `POST /api/wishlist/:id` answers `saved: true`, never on a
  press that failed, and never on first draw of an already saved item.

## What we deliberately do not take

- ref-01: the pink, the many colours, the size (our heart is a 20 px glyph on a card; the burst stays inside the 44 px hit
  area).
- ref-02: replacing the label, a cart (the save is a heart; there is no cart in this shop: buying is one item at a time).
- Never: the burst for a failed save, for the Undo, or every time a saved card draws.

## Our states to design

- **save**: burst + pop + dots, once, after the API says saved.
- **unsave**: small swell to the outline, once, after the API says not saved.
- **at rest**: saved (filled) or not (outline): no motion, the gated look unchanged.
- **failed**: no motion; the gated error toast.
- Reduced motion / QA mode: no motion; the state changes at once.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On `/harness/motion/wishlist-toggle?live=item&item=<id>` (the real `ItemCard` for a real listed item, signed in):
1. **Save**: pressing the heart sends `POST /api/wishlist/:id`; after the answer the button is pressed, the DB has the
   row, and the `ws-pop` (heart), `ws-burst` (disc and dots) animations run once.
2. **Unsave**: pressing again removes the row and runs `ws-unpop` only (no burst).
3. **Failure**: with the request failing, the state stays, no animation runs, the error toast shows.
4. **First draw**: an item that is already saved draws filled with no animation.
5. Reduced motion: neither save nor unsave animates; the state still changes.

## Reference comparison

Side-by-sides (1440): `review/side-by-side-ref-01-dribbble-twitter-heart-frames.png`,
`review/side-by-side-ref-02-dribbble-add-to-cart-frames.png`; current captures at 390, 768, 1440 in `review/`. Read
2026-11-05.

Motion checked frame by frame on the real gated heart (the item-card harness's SaveButton, `data-save-motion="on"`, its
three animations paused, QA mode off): 0 ms heart 0.80, disc 0.55 at scale 0.20, dots at 6 px; 120 ms heart 1.21, disc 0.28
at 0.93, dots 0.86 at 7.4 px; 200 ms heart 1.20, disc 0.25 at full size, dots 0.33 at 12.7 px; 300 ms heart back to 1, disc
gone; 420 ms dots at 15.9 px almost gone; 500 ms at rest. As ref-01: burst behind, the heart pops then settles, the ring of
dots flies out and fades; all within the 44 px hit area (dots end 16 px from the centre).

- **ref-01 matches in intent:** save = a burst behind the heart, a pop, a ring of dots; unsave = a small swell back to the
  outline with no burst.
- **ref-01 deliberately differs:** two inks (critical and marigold) instead of many colours; the disc is a pale wash, not a
  solid pink circle; scaled to a 20 px glyph.
- **ref-02 matches in intent:** the confirmation happens on the control and it returns to rest by itself; ours waits for
  the API's answer before it plays.
- **ref-02 deliberately differs:** the label and glyph are never replaced; no cart.
- The gated at-rest heart is unchanged (the item-card visual set passes 12/12 with the motion in place; its works spec 5/5).

Works (`qa/tests/works/shop/motion-wishlist-toggle.works.spec.ts`, 3/3 against the real local API and DB): a throwaway
buyer's first press on a real listed item's heart writes the wishlist row and runs exactly `ws-burst`, `ws-dots`, `ws-pop`
once (none running 700 ms later); the second press deletes the row and runs only `ws-unpop`; after saving again and
reloading, the saved heart draws filled with no animation; a save answered 500 keeps the outline, shows "Couldn't save",
runs nothing and writes no row; under reduced motion the save still writes the row and nothing animates. Found on the way:
the live cell fetched the item before the session read finished, so `isSaved` came back false after a reload; it now waits
for the session (the rebuilt `/item/[id]` page must do the same).
