# pages/shop-not-found

404 (app/not-found.tsx)

Status: built from references already on disk (owner, 2026-11-05: "use whatever Reference we already have"): `pages/shop-home/`
(ref-01 Carousell: a plain page that still offers search; ref-02 Depop: the brand kept at the top) plus the gated template items in
gate.json `reuses` (state-block, mascot, button, text-input). No separate references. One component, `components/shop-error/`
(`ShopNotFound`), shared with `pages/shop-error`.

## What the real app has

- Today (`review/before-*.png`): a centred card with a receipt emoji, one sentence and two buttons.

## What we take

- Carousell: a search box on a dead end. Depop: the brand and a way home.
- `pages/shop-home`: the page frame (the new shop nav, the paper background, the section rhythm).
- `components/state-block`: the empty, error and not-found states.
- `sprites/mascot`: the mascot pose on the state.
- `elements/button`: the actions (Try again, Go home).
- `elements/text-input`: every text field, with its inline error.

## What we deliberately do not take

- Suggestions or "popular items" (a dead end should not call the API).

## Our states to design
Not found for any unknown address (the address is shown); with a typed search; keyboard focus order: brand, search, Search, Browse
listings, Go home.

## Works check (CLAUDE.md §1.2)

`qa/tests/works/shop/pages-not-found.works.spec.ts` against the real app: an unknown URL renders this page with its address; the search
form goes to `/browse?search=...` and the results are the API's; Browse listings and Go home navigate.

## Rebuilt, not restyled (CLAUDE.md §1.2)

- Before: `review/before-390x844.png`, `before-768x1024.png`, `before-1440x900.png`.
- Layout change: from a bordered card to a full page with the brand on top and the mascot searching above the message.
- New content: the address that failed, a search that lands in Browse, Tote the mascot.
- Evidence: `review/before-after-<viewport>.png` side by side, read, verdict below.

## Reference comparison

Verdict (2026-11-06, `review/before-after-*.png` read at 390 / 768 / 1440): the old centred card with a receipt emoji and two
buttons is replaced by the brand line, the mascot looking with a magnifier, the address that failed, a search that lands in
Browse, and Browse listings / Go home; nothing calls the API. `app/not-found.tsx` renders it since 2026-11-06; works 3/3 on the
real 404 (status 404, the path shown, the search, both links).
