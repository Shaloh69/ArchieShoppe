# pages/kiosk-buy-item-id

/buy/item/[id] (app/(rebuilt)/buy/item/[id], `components/buy-item/`)

Status: built from the gated template and kiosk items in gate.json `reuses` (owner ruling 2026-11-04, one overall template); no
reference images of its own. The template items carry their own checked references (pages/shop-item-id's order of facts,
elements/price's breakdown that adds up, elements/rating-stars, elements/status-pill, components/screen-header).

## What the real app has

- Today (`review/before-1080x1920.png`, 2026-11-06): a card with the photo, title, price rounded to the whole peso, an
  "Includes ... fee" line, and one "Confirm purchase" button, inside the padded gradient frame.
- Real data: `GET /api/items/:id` (title, description, condition, category, `slotId`, `price`, `serviceFee`, `displayPrice`,
  `verifiedOnPlacement`, `verifiedAt`, `savedCount`, `seller.fullName`), `GET /api/reviews?sellerId` (average, total), the
  signed-in buyer's `walletBalance`.

## What we take

- `components/screen-header`: flow header, step 2 of 4 "Pick", back to "All items", Sign out in Cancel's place.
- `elements/price` and `formatPeso`: always the centavos; the seller's price and the service fee as rows that add up to what
  you pay.
- `pages/shop-item-id`: the order a buyer checks facts (what it is and its condition, the price, where it is, who sells it).
- `elements/rating-stars` (summary form) and `elements/status-pill` (condition).
- `elements/button` (the Buy button and the quiet Try again) and `sprites/icon-set` with `theming/iconography` (locker, camera, person, star, heart glyphs).
- `theming/palette`, `theming/typography`, `theming/spacing-radius-shadow`: tokens at touch scale; the positive / caution tints for the wallet line.
- `theming/imagery` item frame and "no photo" plate; `motion/screen-transitions` (browse to item forward); icons and tokens.

## What we deliberately do not take

- Today's gradient card and the price rounded to the peso. The shop's save heart, share and message-seller (nothing to do
  at a kiosk). "Verified": the screen says "Photographed on drop-off" (never overstate).

## Our states to design

- Signed out: nothing drawn, sent to /buy/login.
- Loading: header real, photo and two line bones.
- Populated: facts, price rows, wallet before and after, locker, photographed date, seller and rating, saved count, the
  seller's note, "Buy for ₱X".
- Short wallet: Buy disabled, "Not enough in your wallet", the shortfall in words.
- Gone (sold or withdrawn): says so, Back to all items. Error: Try again.
- Reduced motion: nothing moves beyond the screen transition.

## Works check (CLAUDE.md §1.2)

`qa/tests/works/kiosk/pages-buy-item-id.works.spec.ts` against the local API and DB (serial: it creates listings), 6/6:
1. Signed out goes to /buy/login.
2. A real listing: title, DB locker, price + fee = you pay (from the API), wallet after = the buyer's DB balance - total,
   seller name, Buy label.
3. A covering wallet: Buy opens /buy/confirm?itemId= for this item.
4. A short wallet: Buy disabled, shortfall stated.
5. An item bought by someone else: "Not for sale any more", Back to all items goes to /buy/browse.
6. The item answering 500: the error; Try again shows the item.

## Rebuilt, not restyled (CLAUDE.md §1.2)

- Before: `review/before-1080x1920.png`.
- Layout change: from one centred card with a button to the flow header, a large title, photo beside a price table and the
  wallet line, a facts list, the seller's note, and a Buy button pinned to the foot.
- New content: the fee as its own row, the wallet before and after (or the shortfall), the locker, the drop-off photo date,
  the seller's rating from real reviews, how many students saved it, the seller's description.

## Reference comparison

Verdict (2026-11-07, `review/before-after-1080x1920.png` and the populated, short, loading and error baselines read): the single card becomes a task screen whose price
rows add up to the figure on the button; the wallet consequence is stated in words with a tint (never colour alone). The
comparison with the shop's item page deliberately differs in having no save, share or message actions.

## Phase 5E E11.3 (2026-11-10): the photo is now the listing's gallery (kiosk copy)

The square photo beside the price became the kiosk copy of components/media-gallery at touch scale: the same square frame and
panel radius, 64px arrows with the counter, 88px thumbnails (four fit the 400px column), the video last behind a 6rem play
button. Listings with no photo look exactly as before (existing baselines unchanged). New state captured: gallery with three
photos and a video. Works: `pages-buy-item-id.works.spec.ts` test 7 (a real, activated listing's photos in order; tap through
to the video, which plays the uploaded file).
