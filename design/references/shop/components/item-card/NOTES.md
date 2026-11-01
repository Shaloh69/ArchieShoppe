# shop/components/item-card

Product card

Status: 5 references saved and checked; built; works 5/5; gating.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-ebay-gallery-and-list.png (1776x998) | https://images.prismic.io/ebayevo/ZveJ8rVsGrYSwGVI_item-tile_I6639-37038-4525-11340-3626-50811.png?auto=format%2Ccompress&rect=0%2C0%2C1776%2C998&w=3840&fit=max | eBay Evo design system (Playbook), Item tile: gallery and list views | 2026-11-01 | yes, design only: eBay's figure on grey: the same night-stand tile twice, gallery (square image with a white round heart at its top right, "GREAT PRICE" outlined tag, two-line title, "Brand new · Walnut", "$300.00" bold with "$350.00" struck, Buy it Now, Free shipping, Sponsored) and list (image left, the same text column right) |
| ref-02-ebay-save-toggle.jpg (1083x780) | https://images.prismic.io/ebayevo/ZveJ9LVsGrYSwGVJ_item-tile_I3995-305888-4525-11331.png?auto=format%2Ccompress&w=1920&fit=max | eBay Evo design system (Playbook), Item tile: Save icon button over the image | 2026-11-01 | yes, design only: one gallery tile; a heart in a white circle over the image's top right, with eBay's own single "Save toggle" label line beside it (part of the figure, no page around it) |
| ref-03-ebay-condition.jpg (1083x780) | https://images.prismic.io/ebayevo/ZveJ3bVsGrYSwGU5_item-tile_I6637-32018-4525-11331.png?auto=format%2Ccompress&w=1920&fit=max | eBay Evo design system (Playbook), Item tile: condition under the title | 2026-11-01 | yes, design only: one tile dimmed except "Brand new", the condition line under the title |
| ref-04-ebay-hover.jpg (1083x780) | https://images.prismic.io/ebayevo/Z6cIRZbqstJ9-Y1d_item-tile_I10032-257118-4525-11331.png?auto=format%2Ccompress&w=1920&fit=max | eBay Evo design system (Playbook), Item tile: hover, the title underlined | 2026-11-01 | yes, design only: one tile with a hand cursor over the title, the title underlined (hover) |
| ref-05-m3-vertical-horizontal.png (2048x810) | https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Flwukmfqz-37.png?alt=media | Material Design 3 (Google), Cards guidelines: the same card vertical and horizontal | 2026-11-01 | yes, design only: M3's figure on its dark canvas: one outlined card vertical (image top, title, text, "Get tickets") and the same card horizontal (image left, text and the button right) |

Ruled out while choosing (2026-11-01): eBay's anatomy figure (`Z6cIQpbqstJ9`: numbered callouts, and
already shop/elements/price's ref-03), its baseline-grid and spec figures (redlines), its "Sneakers"
search-result screens (a whole app page with a search bar and filters around the tiles), its 864 px
stylised artwork (under 1000 px); M3's world-tour and grid-layout figures (656 px) and its three-variants
strip (abstract grey blocks, no content); Fluent 2's Card figures (documents and people, not products).
Our current browse card never counts.

## What the real app needs (measured 2026-11-01: the code, the API, the local DB)

- **Where a card shows**: Browse (`GET /api/items`: ACTIVE only, page/limit/search/category/
  condition/sort), Saved (`GET /api/wishlist`, ACTIVE only), and later the seller's listings and the
  item page's "more like this". Browse returns per item: `title`, `category`, `condition`, `price`,
  `displayPrice` + `serviceFee` (the fee read from the API, never computed in the shop), `imageUrl`
  (or none), `seller { fullName, avatarUrl }`, `slot { slotId }`, `savedCount`, and `isSaved` for the
  Bearer token's user.
- **The card's one action besides opening the item is Save**: `POST /api/wishlist/:id` toggles,
  `DELETE` removes (shop/components/toast's live cell proved both). The result is said by a toast
  ("Saved · Undo"), the heart's pressed state follows the API's answer, not a guess.
- **Not on the list response**: `verifiedOnPlacement` (detail only). The card never claims
  "Verified"; a photographed badge waits for the item page (G5: "Photographed on drop-off").
- Today's browse card (HeroUI Card, price chip over the photo) never counts.

## What we take

- ref-01 / ref-02 (eBay gallery tile + Save toggle): **no box around the tile: a square photo with
  rounded corners, the heart in a round paper button at its top right, the text column under it.**
  Ours: `ItemPhoto` (shop/theming/imagery) at its gated 3:4 item ratio (eBay is square; 3:4 is the imagery theme's rule for item photos) with `radius-card`, the heart a 40 px paper
  circle (44 px hit area) at 8 px in, `aria-pressed` from `isSaved`.
- ref-01 / ref-03 (eBay title, condition, price): **title in two lines at most, the condition in a
  muted line under it, then the price bold.** Ours: title (body, 2-line clamp), "Good · Clothing"
  (condition · category, body-sm paper-11), the buyer's total `PriceTag` from shop/elements/price
  (`displayPrice`, the fee already in it), then one quiet attribute line: "Locker pickup · 12
  saved" (eBay's "Buy it Now / Free shipping" slot, our real terms).
- ref-04 (eBay hover): **hover underlines the title; the whole tile opens the item.** Ours: the
  title is the link, stretched over the tile; hover underlines it and lifts the photo 2 % (no
  shadow); focus-visible rings the whole tile; the heart sits above the stretched link.
- ref-01 (eBay list view) and ref-05 (M3 horizontal card): **the same content can lie on its side:
  photo left, text right.** Ours: `layout="row"` (Saved, search results on a phone list): a 112 px
  square photo, the same text column, the heart at the row's top right.

## What we deliberately do not take

- ref-01..04: eBay's "GREAT PRICE" priority tag, struck-through old price, "Sponsored" (none exist
  here), eBay blue; the media carousel dots (one photo per item).
- ref-05: M3's outlined container, dark surface and the in-card "Get tickets" button (the tile is
  the link; buying happens on the item page behind a confirm).

## Our states to design

- Tile and row: populated; no photo (the category glyph, imagery's `none`); a broken photo; a long
  title (clamped at two lines, full title in the link's name); a long seller name; loading skeleton.
- The heart: not saved, saved (filled), busy (request running, disabled), signed out (a link to
  sign in that comes back here), plus rest / hover / focus-visible / active.
- The tile link: rest, hover (underline), focus-visible (ring around the tile), active.
- Widths: browse grid 2 columns at 390, 3 at 768, 4 at 1440 on the harness; the row at every width.
- Reduced motion: no photo lift.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On the harness's live cell (`/harness/components/item-card?live=browse`), against the real API and DB:
1. **The cards are the API's items**: a seller's freshly listed item appears with its title,
   condition, category and the API's `displayPrice` (₱ to the centavo), its photo or the
   no-photo glyph; the count of cards = `GET /api/items` for the same query.
2. **Save from the card is real**: signed-in buyer presses the heart: one `wishlist` row, the heart
   pressed, "12 saved" goes up by one, a "Saved" toast; reload → still pressed (`isSaved` from the
   API); press again → the row gone, not pressed, the count back.
3. **A failed save changes nothing**: the request cut: the heart back to not pressed, an error toast
   with Retry, no row; Retry saves.
4. **Signed out**: the heart is a link to sign in with `next` back to the page; no request.
5. **The tile opens the item**: a click anywhere on the tile but the heart goes to `/item/<id>`;
   Enter on the focused link the same; Tab order: tile link, then its heart.

## Reference comparison (review/side-by-side-*.png, read 2026-11-01)

`gate.json` `compareAt` puts eBay's two-tile figure, its hover and M3's pair beside 1440 and eBay's
single phone-width tiles (save toggle, condition) beside 390.

- ref-01 (eBay gallery and list): **matches its intent.** No box: the photo with its own rounded
  corners, the round heart at its top right, the title in two lines, a muted condition line, the
  price bold, an attribute line; the row lays the same content on its side. **Differs on purpose:**
  the photo is 3:4 (the gated imagery theme's item ratio) not square; no priority tag, struck price
  or "Sponsored"; the attribute line says the real terms ("Locker pickup · 3 saved").
- ref-02 (eBay save toggle): **matches.** A paper disc with a heart over the photo's top right, inside
  a 44 px hit area. **Differs:** saved fills the heart in critical-9 red, a state eBay's figure does
  not show; signed out the heart is a link to sign in that comes back.
- ref-03 (eBay condition): **matches.** The condition sits right under the title, muted; ours adds
  the category after a middle dot, as eBay adds its aspect ("Brand new · Walnut").
- ref-04 (eBay hover): **matches.** Hover underlines the title (1 px, 3 px offset); ours also lifts the
  photo 2 % and, for the keyboard, rings the whole tile.
- ref-05 (M3 vertical and horizontal): **matches the idea** that one card can stand or lie on its
  side. **Differs:** no outline, no dark surface, no button inside (the tile is the link).

## Findings while building (2026-11-01)

- **The login page ignored `?next=`**: it always went to /browse, so a signed-out heart could not
  bring the person back. `app/auth/login/page.tsx` now follows `next` when it is a same-origin path
  (starts with `/`, never `//` or `/\`); the works spec proves the round trip and that
  `next=//evil.example` lands on /browse instead (no open redirect). The page itself is rebuilt later.
- The harness first used categories that do not exist ("Gadgets", "Supplies", "Books"); the real
  ones are the sell form's Clothing, Accessories, Shoes, Tech (and the DB agrees), so it uses those.
- "0 saved" read as noise: the count shows only from 1.

