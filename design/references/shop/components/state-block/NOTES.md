# shop/components/state-block

Empty / error / offline

Status: built (client/shop/components/state-block/, harness /harness/components/state-block); works 6/6, visual 9 baselines read; gate pending.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-primer-blankslate-actions.png (2604x663) | https://primer.style/react/storybook/iframe.html?id=experimental-components-blankslate-features--with-secondary-action&viewMode=story | Primer (GitHub), Blankslate with a secondary action | 2026-11-04 | yes, design only: Primer's blankslate story cropped to its root: a line glyph, a heading, one sentence, a text-link action, all centred with room around them; nothing else on the canvas |
| ref-02-govuk-problem-with-service.png (1920x720) | https://design-system.service.gov.uk/patterns/problem-with-the-service-pages/offline-support-link/index.html | GOV.UK Design System, There is a problem with the service page | 2026-11-04 | yes, design only: GOV.UK's example page cropped to its main content (header and footer left out): a plain heading ("Sorry, there is a problem with the service"), "Try again later.", a line saying nothing was lost, and a link to the next place to go |

Ruled out while choosing (2026-11-04): Primer's "with primary action" stories (the same layout
with a button: ours takes the button from the gated button element), Primer's bordered and spacious
variants (a frame around the block is the page's choice, not the block's), GOV.UK's "page not found"
example (the same pattern as ref-02, a third copy adds nothing), Carbon's inline notifications
(a banner over content, which is `connection-banner`'s job).

## What the real app needs (measured 2026-11-04: `components/unithrift/state-block.tsx`, `app/not-found.tsx`, `app/error.tsx`, the pages that use them)

- Today `EmptyBlock` and `ErrorBlock` are a card with the mascot or an emoji, a title, a sentence
  and one button; `not-found` and `error` are two more hand-made copies (🧾, 🧰, 🔄 emoji). Pages
  use them for an empty list (orders, listings, wallet history), a failed fetch (with Retry), and
  nothing handles being offline: a lost connection looks like any other error.
- The API gives the reason for a failure (`message` in the body) and `apiFetch` marks a lost
  connection (status 0 / "Failed to fetch": `modalErrorMessage` already turns that into "No
  connection. Nothing was changed; try again.").
- What a buyer needs to be told, in this shop, on every one of these: **was my money or my item
  affected?** ("Your wallet is unchanged.") and **what do I do next?**

## What we take

- ref-01 (Primer blankslate): **a small, centred block: a glyph, a heading, one sentence, one
  action, space around it.** Ours: `StateBlock` with `variant` empty / error / offline / not-found;
  a line glyph from the icon map (never an emoji), a title-3 heading, a body sentence capped at 36
  characters of width, a button (primary) and an optional text link (secondary). No card, no border:
  the page decides whether it sits in a frame.
- ref-02 (GOV.UK problem page): **say what happened, say what was kept, say where to go.** Ours: the
  sentence under the heading always has two parts where they apply: what happened (the API's own
  reason when it gives one) and what is safe ("Your wallet and your listings are unchanged."); the
  link goes to the next real place (Browse, Home), not "contact us".
- Both: **plain language and one obvious next step.** The primary action is a retry for error and
  offline, a way forward for empty ("Browse listings", "List an item").

## What we deliberately do not take

- ref-01: Primer's grey line glyph (ours takes the shop's ink and the empty-state sprite when the
  sprites item is gated); its link-styled primary action (ours is the gated button).
- ref-02: GOV.UK's all-text page with no glyph (a shop block needs something to rest the eye on) and
  its "contact the helpline" link (we have no helpline: the next step is a retry or a page).
- Neither: a technical error text for the buyer. The runtime error's message (today shown in a
  monospace box on `error.tsx`) is kept for developers behind a "Details" disclosure, not shown.
- No cheerful empty copy on a failure ("No items found" when the request failed was the bug
  recorded in `app/(main)/listings/page.tsx`): an error is never drawn as an empty list.

## Our states to design

- **Empty**: a glyph, "No orders yet", one sentence on what will appear here, a primary action.
- **Empty after a filter**: "Nothing matches", with a "Clear filters" action (the filter-bar's).
- **Error**: the API's reason, "Your wallet and listings are unchanged.", Retry; busy while retrying.
- **Offline**: "You're offline", "Your wallet and listings are safe. We'll try again when you're back
  online.", Retry (and an automatic retry on the browser's `online` event).
- **Not found** (page level): "This page isn't on the shelf", Browse and Home.
- **Runtime error** (page level): "Something went wrong", Retry and Home, and "Details" holding the
  message.
- Sizes: inline in a section (compact, 160 px of air) and whole-page (centred in the viewport).
- Widths: 390, 768, 1440; each variant with and without the secondary action; long titles wrapping.
- Motion: the glyph fades in over 160 ms; none under `prefers-reduced-motion`.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On the harness's live cell (`/harness/components/state-block?live=orders`), the signed-in account's
purchases list (`GET /api/orders/my/purchases`) drawn with the state block, as a throwaway buyer:
1. **Empty is read from the API**: a new account's list is empty, so the block is "empty" with its
   primary action a real link to `/browse` (pressing it navigates there); after the account buys an
   item (`POST /api/orders`) a reload shows the order and no block.
2. **A failure is an error, never an empty list**: with the request forced to 500 (its body
   `{ message }`), the block is "error" with the API's reason and the safety line; it is not drawn
   as empty; Retry is busy while the request is held, then, with the route removed, loads the real
   list and the block is gone.
3. **Offline is told apart**: with the request aborted (no connection) the block is "offline", not
   "error"; Retry stays offline while it is aborted and recovers when the route is removed; the
   browser's `online` event also retries by itself (emitted from the page).
4. **Announced and keyboard-reachable**: error and offline are `role="alert"`, empty is
   `role="status"`; Tab reaches Retry, Enter retries; after a successful retry focus is not lost
   to the body (it moves to the list's heading).
5. **No leaked internals**: the runtime message appears only inside the closed "Details" disclosure,
   never in the visible text.

## Reference comparison (review/side-by-side-*.png, read 2026-11-04)

`gate.json` `compareAt` puts Primer (ref-01) beside the 1440 capture and GOV.UK (ref-02) beside 390.

- ref-01 (Primer blankslate): **matches its intent.** A small centred block with air around it: a
  glyph, a heading, one sentence, the action, nothing else on the canvas. **Differs on purpose:** the
  glyph sits in a paper-4 disc and is drawn in the shop's duotone (error and runtime in the critical
  tone), not Primer's grey line glyph; the action is a gated ink button with a text link beside it
  from 768, not a bare blue link; the block has no frame (the harness frames it only to show its
  bounds).
- ref-02 (GOV.UK problem page): **matches.** Plain heading, then what happened, then what was kept,
  then where to go. **Differs:** a glyph is kept (a shop block needs something to rest the eye on);
  the sentence leads with the API's reason in bold when it has one and always carries "Your wallet
  and your listings are unchanged."; the way out is Try again or a page, not a helpline; the
  runtime message hides inside a closed Details.
- Looked at and kept: the offline block is told apart from the error block by its own glyph and
  words, not by colour; the page-size block centres in the viewport and reads the same as the inline
  one at 390, 768 and 1440.

## Works result (qa/tests/works/shop/components-state-block.works.spec.ts, 2026-11-04)

6/6 against the real API and DB: an account with no orders gets the empty block whose action is a
real link to /browse; an account with one order sees it and no block; a forced 500 is an error with
the API's reason and never an empty list, Retry is busy while held and then reads the real answer;
an aborted request is "offline", not an error, Retry stays offline while it is aborted and the
browser's `online` event retries by itself; Tab reaches Retry, Enter retries and a successful retry
moves focus to the list heading; the runtime message shows only inside Details once opened.
