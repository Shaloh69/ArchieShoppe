# pages/shop-browse

/browse

Status: built from references already on disk (owner, 2026-11-05: "use whatever Reference we already have"): `pages/shop-home/`
(ref-01 Carousell home: search first, category tiles with real counts, listing cards in a grid with a "showing" line; ref-02
Depop: "Shop by ..." tiles) plus the gated template items in gate.json `reuses` (filter-bar, item-card, state-block,
skeletons, list-entrance). No separate references.

## What the real app has

- Today (`review/before-*.png`): a hero banner with a stat strip, an emoji-chip category row built from whatever the first
  response held, a heart-on-emoji card grid, no total, no paging (first 20 only), toast-only failures.
- API: `GET /api/items?limit&page&category&condition&minPrice&maxPrice&search&sortBy` -> `{ items, total }`;
  `GET /api/items/summary` (counts per category); `GET /api/lockers` (free slots).

## What we take

- Carousell: search and filters first, categories as tiles with their real counts, "N items", a card grid. Depop: shop-by tiles.
- `pages/shop-home`: the page frame (the new shop nav, the live locker line, the paper background and section rhythm).
- `components/filter-bar`: search, category, condition, price and sort, with the active filters as removable chips.
- `components/item-card`: every result tile, with its save heart.
- `components/state-block`: the empty, filtered-empty and error states.
- `loading/skeletons`: the grid skeleton while the first page loads.
- `motion/list-entrance`: the stagger when results arrive.

## What we deliberately do not take

- Promo cards, "Chat" buttons, location chips (nothing in the data).

## Our states to design

Loading (grid skeleton); populated (stagger entrance); empty with no filters ("Nothing listed yet", List an item); filtered empty
(Clear filters); error (offline / error variant, Try again); Load more busy / failed; signed out (heart goes to log in with ?next=).

## Works check (CLAUDE.md §1.2)

`qa/tests/works/shop/pages-browse.works.spec.ts` 6/6 against the real API and DB: the list, total and category counts equal the API;
a category tile sets the URL and the list equals the API's filtered list; a no-match search shows the filtered empty state and
Clear filters restores the list; Load more appends the next page and ends at the total (pagination answered by a stub of the
API's shape, because the local DB holds one active item); error then Try again; a new activated listing comes first.

## Rebuilt, not restyled (CLAUDE.md §1.2)

- Before: `review/before-390x844.png`, `before-768x1024.png`, `before-1440x900.png`.
- Layout change: from a banner + emoji chips + card-with-emoji grid to a header with the live locker line, category count tiles,
  the gated filter bar (filters live in the URL, back/forward walk them), one results grid, a "Showing X of N" footer.
- New content: real counts on every category tile, the free-lockers line, total and "Showing X of N" with Load more (the old page
  stopped at 20), a filtered-empty state with Clear filters, a real error state.

## Reference comparison verdict

Follows Carousell's order (search/filters, category tiles with counts, grid, total) and Depop's tile idea; differs on purpose:
no promos or chat. Baselines at 390 / 768 / 1440 (populated, empty, error, loading, filtered empty) were read.
