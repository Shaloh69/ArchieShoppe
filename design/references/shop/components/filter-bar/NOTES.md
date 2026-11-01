# shop/components/filter-bar

Search, category and sort filters

Status: 5 references saved and checked; built (`client/shop/components/filter-bar/`); works 6/6; 42 baselines read; GATED, gate PASS 9/9 (run 4).

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-ebay-dropdown-chip-open.jpg (1083x798) | https://images.prismic.io/ebayevo/ah2s8AeQX7-eWf7e_filter-chip_I16519-15553-4525-11331.png?auto=format%2Ccompress&w=1920&fit=max | eBay Evo design system (Playbook), Filter chip: Condition, Size (open), Price range, Brand, Color | 2026-11-01 | yes, design only: five outlined pill chips with chevrons on white (Condition, Size, Price range, Brand, Color); Size open as a white card under it with four checkboxes (Medium, Large checked) and an outlined "Apply" under a rule |
| ref-02-ebay-quick-filters.jpg (1083x600) | https://images.prismic.io/ebayevo/aHb3jUMqNJQqH8ZC_filter-chip_I12217-35070-4525-11331.png?auto=format%2Ccompress&w=1920&fit=max | eBay Evo design system (Playbook), Filter chip: a toggle chip and two dropdown chips in a row | 2026-11-01 | yes, design only: three outlined pills on white: "Free shipping" (a toggle, no chevron), "Size" and "Price" with chevrons (replaces a first capture whose image was not this figure: two "Sneakers" chips; deleted) |
| ref-03-ebay-search-clear.jpg (1083x600) | https://images.prismic.io/ebayevo/aIERKlGsbswqTLtz_search-field_I10094-24065-4525-11331.png?auto=format%2Ccompress&w=1920&fit=max | eBay Evo design system (Playbook), Search field: typed text and the clear button | 2026-11-01 | yes, design only: one pill search field on white, a search glyph, "Input text" with the caret, a filled round clear X at the right |
| ref-04-ebay-search-states.jpg (1083x600) | https://images.prismic.io/ebayevo/aIERLFGsbswqTLt1_search-field_I10094-24068-4525-11331.png?auto=format%2Ccompress&w=1920&fit=max | eBay Evo design system (Playbook), Search field: four states, the search icon persistent | 2026-11-01 | yes, design only: four pill search fields stacked: rest (grey fill, placeholder, camera), focused (dark outline, caret), typed "chair" with the clear X, filled at rest |
| ref-05-m3-chip-variants.png (2048x600) | https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Fm8smcq59-01.png?alt=media | Material Design 3 (Google), Chips guidelines: assist, filter, input, suggestion | 2026-11-01 | yes, design only: M3's figure on its lilac canvas: four chips in a row: Assist (calendar glyph), Filter selected (tonal fill, check), Input (an X), Suggestion |

Ruled out while choosing (2026-11-01): eBay's filter-chip anatomy and quick-filter specs (numbered
callouts, redlines), its page screens (Orders, Notifications, search results: whole app screens with
headers and listings around the chips; most under 1000 px), its 864 px stylised artwork; M3's chip
do/don't figures (656 px). The scrapped browse filter row (HeroUI selects) never counts.

## What the real app needs (measured 2026-11-01: the code, the API, the local DB)

- `GET /api/items` (browseSchema): `search` (title or description contains), `category` (one of the
  sell form's Clothing, Accessories, Shoes, Tech; the DB holds only these), `condition` (one of NEW,
  LIKE_NEW, GOOD, FAIR), `minPrice` / `maxPrice` (on the item price, before the fee), `sortBy`
  (`newest` default, `price_asc`, `price_desc`), `page` / `limit`; answers `{ total, items }`. A bad
  query is 400 `{ message: "Invalid query", errors }`.
- One value per filter (the API takes one category and one condition), so every choice is single.
- The filters must live in the URL (`/browse?category=Tech&sortBy=price_asc`): back, reload and a
  shared link keep them; today's browse keeps them in React state only.
- The count of results is the API's `total`, said after every change.

## What we take

- ref-03 / ref-04 (eBay search field): **a pill field with the search glyph at the left that stays,
  and a round clear X that appears once there is text.** Ours: the gated `SearchField`
  (shop/elements/text-input) at full width on its own row; Enter or a 400 ms pause searches; the X
  clears and searches again.
- ref-02 (eBay quick filters): **one row of outlined pills: a toggle has no chevron, a dropdown has
  one.** Ours: "Category", "Condition", "Price", "Sort: Newest" as dropdown pills in one row that
  scrolls sideways on a phone; a pill with a value shows it ("Tech", "Like new", "₱100 – ₱500").
- ref-01 (eBay dropdown open): **the pill opens a card under it with the options and an Apply under a
  rule.** Ours: a popover card (`radius-panel`, `shadow-overlay`) with radios (single choice, the
  API takes one), Price with two peso fields; "Apply" writes the URL, "Clear" empties that filter;
  Escape or a click outside closes without applying. On a phone the card is a bottom sheet (the
  modal's FormDialog), as the card would not fit beside the thumb.
- ref-05 (M3 filter chip): **a chosen filter is filled, with a check.** Ours: a pill with a value takes
  the selected chip look (paper-12 ink fill from shop/elements/chip-badge) so the active filters are
  seen at a glance; below the row, "12 items" and "Clear all" when anything is set.

## What we deliberately do not take

- ref-01: checkboxes (multi-select; the API takes one value per filter), eBay's Brand / Color / Size
  (no such fields here).
- ref-04: the camera button (no image search) and the grey filled rest state (ours is the gated
  outlined field).
- ref-05: M3's lilac tonal fill and its 8 px corners (ours are the shop's pills); assist, input and
  suggestion chips.

## Our states to design

- Search: empty, typed with the clear X, focused.
- The row: nothing set; some set (selected pills with their value); every pill's rest, hover,
  focus-visible, active, open.
- The popover / sheet: Category, Condition and Sort radios; Price with a min > max refusal ("The
  lowest price is above the highest") and a non-number refusal before any request.
- Results line: "1 item", "12 items", "No items match" with Clear all, loading, the API's error.
- Widths: 390 (the row scrolls sideways, the popover is a bottom sheet), 768, 1440.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On the harness's live cell (`/harness/components/filter-bar?live=browse`), listing real cards with
shop/components/item-card, against the real API and DB (three throwaway items: Tech ₱99 LIKE_NEW,
Tech ₱450 GOOD, Clothing ₱200 GOOD, each titled with one run id so search scopes them):
1. **Search** narrows to the API's answer: typing the run id shows 3 and the request carries
   `search=`; clearing restores the unscoped total.
2. **Category, Condition, Price, Sort** each send exactly their parameter and the cards and count
   equal `GET /api/items` with the same query (Tech → 2; Tech + Like new → 1; ₱100–₱300 → 1;
   Price low to high → ₱99 first, by `displayPrice`).
3. **The URL holds the filters**: reload and back/forward restore the pills, the cards and the count;
   opening the URL fresh does the same.
4. **Refusals before any request**: min > max and a non-number price say so in the popover, zero
   requests; Escape or outside click closes without changing the URL.
5. **Clear all** empties the URL and the pills; the count returns to the run's 3.
6. Keyboard: Tab reaches search, then each pill; Enter opens; arrows move between radios; Apply by
   Enter; focus returns to the pill.

## Built (2026-11-01)

- `client/shop/components/filter-bar/filter-bar.tsx`: `FilterBar` (search row, pill row, results
  line), `useUrlFilters` (the URL's filters; a change pushes a history entry, other parameters
  kept), `parseFilters` (a value the API would refuse is dropped, never sent), `filtersToQuery`.
  The search sends after 400 ms of quiet or on Enter; the X clears and searches at once.
- From 768 a pill opens a popover card under it (a click outside or Escape closes it with nothing
  applied, focus back on the pill); under 768 the card is the modal's FormDialog bottom sheet,
  drawn after the row (inside the row, which scrolls sideways, an inline sheet was clipped).
- **Clear all clears the pills and keeps the search** (eBay's own behaviour: the words you typed are
  not a filter). The works check's step 5 relies on it: the count goes back to the run's 3.
- Sort's sheet clears with "Back to newest"; the others say "Clear category / condition / price".
- Harness `?live=browse` lists the real browse as ItemCards under a bar bound to the page URL.
- Works fixture: the local DB has two free slots (S-01 and S-05 are held by the api-audit race
  spec's and the visual buyer-flow fixture's leftovers, not ours to delete) and every API listing
  takes one, so two items are listed through the real path and the third (Clothing ₱200) is an
  ACTIVE row with no slot written for the same throwaway seller; browse reads only `status`.
  `_works.ts`: `register` exported, `listItem` takes `condition` (additive).

## Reference comparison (2026-11-01, review/side-by-side-*.png, read)

- ref-01 (eBay open dropdown chip): matches its intent: outlined pills with chevrons in one row, the
  open one's card under it on a white-paper ground with a soft shadow, the options listed, and the
  action under a rule with an outlined Apply. Differs on purpose: radios, not checkboxes (one value
  per filter, the API's), a Clear beside Apply, the open pill outlined in ink with its chevron
  turned, our 20 px panel corners and overlay shadow.
- ref-02 (eBay quick filters): the same row of outlined pills; every one of ours is a dropdown (no
  toggle filter exists here), so all four carry the chevron.
- ref-03 / ref-04 (eBay search field): the glyph stays at the left, typed text brings the round
  clear X, focus draws a dark outline (ours is the gated text-input's ink ring). Not taken: the
  camera, the grey filled rest state (ours is the outlined field).
- ref-05 (M3 filter chip): a chosen filter carries a check and a fill; ours is the shop's ink fill
  with a light check (the chip-badge element), not M3's lilac tint or 8 px corners, and the pill
  says the value ("Tech", "₱100 – ₱500") instead of the filter's name.
- Widths: at 390 the row scrolls with the last pill cut by the edge and each card is a bottom
  sheet with Cancel / Apply as equal halves; at 768 and 1440 the popover sits under its pill.
