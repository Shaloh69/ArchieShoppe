# pages/kiosk-buy-browse

/buy/browse (app/(rebuilt)/buy/browse, `components/buy-browse/`)

Status: built from the gated template and kiosk items in gate.json `reuses` (owner ruling 2026-11-04, one overall template); no
reference images of its own. The template items carry their own checked references (components/item-card: eBay item tile list
form and M3 horizontal card; components/filter-bar and elements/chip-badge: M3 filter chips with counts; components/state-block).

## What the real app has

- Today (`review/before-1080x1920.png`, the old suite's real-data baseline, 2026-11-06): "BUY NOW / Pick an item" with a balance
  card and the mascot, three step chips, category pills (All, Clothing, Accessories, Shoes, Tech) without counts, and a
  two-column grid of photo tiles (gradient when there is no photo, the condition, the title, the price rounded to the whole peso,
  a View pill). Signed out it still renders, with "Log in" ticked and ₱0 (found 2026-11-06 in pages/kiosk-welcome's works spec).
- Real data: `GET /api/items?category=&sortBy=newest|price_asc&limit=50` (ACTIVE items with `slotId`, `displayPrice` = price +
  the service fee, `condition`, `imageUrl`), `GET /api/items/summary` (counts per category), the signed-in user's
  `walletBalance` (`/api/auth/me`).

## What we take

- `components/screen-header`: the shop flow's header, step 2 of 4 "Pick", Sign out in Cancel's place (leaving signs you out).
- `components/item-card`: its row form (eBay's list view, M3's horizontal card): the 1:1 photo at the left, the title over the
  condition and category, the price at the right; the whole row is the target.
- `components/filter-bar` and `elements/chip-badge`: the categories as chips with their real counts after the label, ink with a
  check when pressed; the order as a two-way switch (Newest / Cheapest).
- `components/state-block`: loading as row bones, empty (per category, with "Show everything"), error with Try again.
- `elements/price`: `formatPeso` (always the centavos; the old screen showed ₱810 as "₱810" and ₱453.60 as "₱454").
- `theming/imagery`: the thumb frame and the "no photo" plate with the category glyph (most items have no photo).
- `motion/screen-transitions`: a row opens /buy/item forward; Sign out to /welcome is `reset`.
- `sprites/icon-set`, `theming/iconography`, `theming/palette`, `theming/typography`, `theming/spacing-radius-shadow`: the
  glyphs, the positive / caution words for what the wallet covers (with words, never colour alone), touch scale.

## What we deliberately do not take

- From today's screen: the mascot balance card, the eyebrow, the chips row of steps, the two-column photo grid, the gradient
  stand-in for a missing photo, the View pill.
- From item-card: the save heart (nothing to save to at a kiosk) and the seller line.
- From filter-bar: price, condition and search filters (a touchscreen with no keyboard: categories and order only).

## Our states to design

- Signed out: nothing drawn, straight to /buy/login.
- Loading: header, wallet line and chips real; four row bones.
- Populated: "N for sale" (or "Showing N of M"), one row per listing: photo, title, condition · category, "In locker S-0x",
  price, "Your wallet covers it" or "₱X more than your wallet".
- Empty: "Nothing for sale right now" / "No shoes right now" + Show everything.
- Error: "Could not load the listings", Try again.
- Reduced motion: nothing moves on this screen beyond the screen transition.

## Works check (CLAUDE.md §1.2)

`qa/tests/works/kiosk/pages-buy-browse.works.spec.ts` against the local API and DB (serial: it creates listings):
1. Signed out, /buy/browse goes to /buy/login.
2. A real buyer (funded through an approved top-up) signed in through the real form: the wallet line is their DB balance; the
   rows are the API's newest listings in order; two real listings show their DB locker and displayPrice; the ₱100 one says
   "Your wallet covers it", the ₱900 one "more than your wallet".
3. Every chip's count equals `/api/items/summary`; Shoes sends `category=Shoes` and shows the API's rows; Cheapest sends
   `sortBy=price_asc` and shows the API's order.
4. A row opens /buy/item/:id; Sign out goes to /welcome and the session can no longer refresh.
5. The listings answering 500: the error block; Try again shows the listings.

## Rebuilt, not restyled (CLAUDE.md §1.2)

- Before: `review/before-1080x1920.png`.
- Layout change: from a two-column grid of tall photo tiles under a heading with a balance card to the flow's task header,
  a wallet line, chips with counts and an order switch, and one column of rows that read left to right (photo, what it is,
  where it is, what it costs, whether you can pay).
- New content: the locker each item is in; whether your wallet covers each item, and by how much it does not; the real count per
  category; Cheapest first; who is signed in; Sign out; the signed-out guard.
- Evidence: `review/before-after-1080x1920.png` side by side, read, verdict below.

## Reference comparison

Verdict (2026-11-07, `review/before-after-1080x1920.png` and the four state baselines read): the two-column photo grid under a
balance card becomes item-card's row form in one column (photo, what it is, the locker, the price and whether the wallet covers
it), the categories become chip-badge chips with real counts and an order switch, and the flow header with Sign out replaces
the eyebrow and step chips. Found and fixed while testing: a sign-out while the screen is shown no longer races the idle
guard to /buy/login (only a visitor who arrives signed out is sent to sign in).
