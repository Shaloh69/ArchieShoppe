# pages/shop-error

error boundary (app/error.tsx)

Status: built from references already on disk (owner, 2026-11-05: "use whatever Reference we already have"): `pages/shop-home/`
(ref-01 Carousell: plain wording and a retry; ref-02 Depop: the brand kept at the top) plus the gated template items in gate.json
`reuses` (state-block, mascot, button). No separate references. One component, `components/shop-error/` (`ShopError`), shared
with `pages/shop-not-found`.

## What the real app has

- Today (`review/before-*.png`): a bordered card with an emoji, "Something went wrong", the raw message, Retry and Go home; a
  stale-bundle variant reloads itself once.

## What we take

- Carousell: one honest sentence and Try again. Depop: the brand on top.
- `pages/shop-home`: the page frame (the new shop nav, the paper background, the section rhythm).
- `components/state-block`: the empty, error and not-found states.
- `sprites/mascot`: the mascot pose on the state.
- `elements/button`: the actions (Try again, Go home).

## What we deliberately do not take

- Error codes as headlines, blame.

## Our states to design
Runtime error (message in a closed "Details for support", the digest as a reference to quote); stale bundle (a new version is ready,
reloads once by itself, then a Reload button); retry busy.

## Works check (CLAUDE.md §1.2)

`qa/tests/works/shop/pages-error.works.spec.ts` drives the preview: a runtime error shows the sentence, the reference and hides the
message until Details is opened; Try again calls `reset`; the stale-bundle view offers Reload; neither claims anything about money
beyond "unaffected".

## Rebuilt, not restyled (CLAUDE.md §1.2)

- Before: `review/before-390x844.png`, `before-768x1024.png`, `before-1440x900.png`.
- Layout change: from a bordered card with the raw message exposed to a full page: brand, Tote (oops), the sentence, actions, details closed.
- New content: a reference (the digest) to quote to support; the raw message moved into Details; the update variant in its own words.
- Evidence: `review/before-after-<viewport>.png` side by side, read, verdict below.

## Reference comparison

Verdict (2026-11-06, `review/before-after-*.png` read; the before is the OLD app/error.tsx rendered in a temporary harness
view): the old small card with an emoji, the raw error text and Retry is replaced by the brand line, the mascot's worried pose,
one honest sentence, a Reference to quote, Try again / Go home and the raw message folded under "Details for support"; a
stale-bundle error reloads itself once (kept from the old page). `app/error.tsx` renders it since 2026-11-06.
