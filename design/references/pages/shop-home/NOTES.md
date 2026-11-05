# pages/shop-home

/

Status: 2 references saved and checked.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-carousell-ph-home.png (1440x2400) | https://www.carousell.ph/ | Carousell Philippines, home page (real product screen), captured with `npm run ref --full` at 1440 and kept to its top 2400 px | 2026-11-05 | yes, design only: the product's own page (the whole page is the design, no cookie banner or overlay): a slim top bar with categories and Register / Login / Sell; a photo hero holding the search (tabs Property / Cars / Phones, fashion & everything else, then the search row) and a "Trending:" line of real searches; two promo cards; "Featured categories" photo tiles with listing counts; "Newly listed …" rows of listing cards (photo, price, title, meta, seller, time, Chat) with location chips and "View All" |
| ref-02-depop-home.png (1440x3630) | https://www.depop.com/ | Depop, home page (real product screen), `npm run ref --full` at 1440 | 2026-11-05 | yes, design only: the product's own page: search bar and Sell now / Sign up / Log in; a split red hero (Buy / Sell toggle, "Buy preloved. Wear it your way", Shop now, three stat tiles "49M+ items for sale", "1.1M+ new listings every day", "Buy safely"); an edit banner; "What category do you shop for?" tiles; "Shop by style" grid; "Popular brands"; "Popular this week"; "Shop by price" (Under $10 … Under $100); the footer |

## What the real app has

- Today's `/` (`client/shop/app/page.tsx`, before captures in `review/before-*.png`): a centred marketing landing:
  eyebrow, serif headline "Sell your stuff without meeting a stranger.", two buttons, a stats strip (items listed,
  lockers free `EMPTY`/total, fee from the API), "How it works" three cards, "The whole point is that you never meet." with
  a static S-01..S-06 grid, a footer. **A signed-in student is redirected to `/browse`**. It also overclaims: "Drop it off,
  get it verified" and "our verification pipeline records exactly what went in" (the system photographs on drop-off; it does
  not verify, G5).
- Real data for a shop front: `GET /api/items?sortBy=newest&limit=8` (`{ items, total }`), `GET /api/lockers` (slots with
  `status` EMPTY / OCCUPIED / OUT_OF_SERVICE …), `GET /api/config/platform-fee` (`feePct`, the buyer's service fee),
  `GET /api/orders/my/purchases` (the buyer's orders; `HELD` = paid, held until `holdEndsAt`, with `slotId` and the buyer's
  `personalCode`). Categories in the shop: Clothing, Accessories, Shoes, Tech (the gated filter bar).
- **New endpoint (additive)**: `GET /api/items/summary` (public): `{ total, categories: [{ name, count }],
  priceBuckets: [{ max, count }] }` over ACTIVE items, so the home can show real counts per category and per price band in
  one request. API-tested before the page (`qa/tests/api-audit/items-summary.spec.ts`): shape, counts equal
  `GET /api/items?category=…`/`?maxPrice=…` totals, a new listing moves the counts, no auth needed, nothing private.

## What we take

- ref-01: **search first**: the hero is a search, with a line of real things to look for under it (ours: the four
  categories with their real counts as chips, each a link into `/browse?category=…`); **newly listed as a row of real
  listing cards with "See all"**; categories as tiles with their real listing counts.
- ref-02: **a split hero with the promise on the left and the picture on the right, and three stat tiles under the
  promise**: ours: left the promise, the search and the category chips; right the mascot (wave) beside a live locker tile
  (the six slots and how many are free right now, from `/api/lockers`); three stat tiles: items listed (total), lockers free,
  the service fee from the API ("paid by the buyer"); **"Shop by price" bands** with real counts (Under ₱100 / ₱300 / ₱500 /
  ₱1,000).

## What we deliberately do not take

- ref-01: promo / loan banners, real-estate and car rows, Chat buttons (there is no chat: the locker replaces meeting),
  the photo hero.
- ref-02: the red, the stock photography, "Shop by style" and brands (not this catalogue), the edit carousel.
- From today's page: the centred marketing layout, the redirect of signed-in students (they get their own home), "get it
  verified" / "verification pipeline" (never claimed: items are "photographed on drop-off").

## Our states to design

- **Signed out**: hero (promise, search, category chips with counts), live lockers tile + mascot, three stat tiles, "Fresh
  in the lockers" (8 newest real items, ItemCard grid with Stagger), "Shop by price" bands, "How it works" (illustrated
  buy steps, link to the tour), a sell invitation (SellerBanner logic: only for a signed-in BUYER; signed out a plain
  "List an item" link to sign up).
- **Signed in (BUYER/SELLER)**: the same, plus "Your orders on hold" above the fresh items when there are HELD orders
  (title, slot, pickup code, hold ends) linking to `/history/[id]`; no redirect.
- **Loading**: hero and headings real, the data regions as skeletons (GridSkeleton, stat tiles as bones).
- **Empty** (no items listed): the fresh section shows the empty art "Nothing listed yet" with "List an item"; price bands
  show 0.
- **Error** (the API failing): the data regions show the error state block with Try again; the hero and search still work.
- Viewports 390 / 768 / 1440; reduced motion (Stagger, mascot still).

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

1. **Search**: typing in the hero search and submitting goes to `/browse?search=<text>`.
2. **Real counts**: the category chips, the price bands and "items listed" equal `GET /api/items/summary`, which equals the
   `total`s of the per-filter browse requests; the lockers tile's free count equals the `EMPTY` slots of `/api/lockers`;
   the fee tile equals `GET /api/config/platform-fee`.
3. **Fresh items** are the API's newest 8 in order; a seller's new listing (made and activated through the API) appears
   first after a reload.
4. **Signed in**: no redirect; a buyer with a real HELD order sees it under "Your orders on hold" with its slot and the
   pickup code the API returned, linking to `/history/<id>`.
5. **Links**: a category chip and a price band open `/browse` with that filter; "See all" opens `/browse?sort=newest`.
6. **States**: with the API failing, the data regions show the error state and Try again recovers.

## Rebuilt, not restyled (CLAUDE.md §1.2; owner 2026-10-30: "Refining all pages, NOT improving it: different layout, adding new content too")

- Before: `review/before-390x844.png`, `before-768x1024.png`, `before-1440x900.png` (captured 2026-11-05, before any code).
- Layout change: from a centred, single-column marketing landing (headline → buttons → stats → three cards → explainer) to
  a shop front: a split hero (promise + search + category chips | live lockers + mascot), stat tiles, a product grid, price
  bands, a compact illustrated how-it-works; signed-in students stay on a personal home instead of being redirected.
- New content: the 8 newest real listings, real counts per category and per price band (new `GET /api/items/summary`), the
  live state of the six lockers, the signed-in buyer's orders on hold with their pickup codes.
- Evidence: `review/before-after-<viewport>.png` side by side, read, verdict below.

## Reference comparison

Verdict (side-by-sides read 2026-11-05): matches Carousell's order (search first, category chips, a "fresh" strip) and Depop's calm
header; differs on purpose: no promo banners or chat, a live locker tile and Tote beside the headline, the shop's real numbers,
and the buyer's held orders. Before/after at 390 / 768 / 1440 read: nothing of the old centred-serif landing survives.
