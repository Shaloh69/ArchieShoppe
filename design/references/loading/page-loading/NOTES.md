# loading/page-loading

Route loading

Status: 2 references saved and checked.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-m2-linear-loading-a-screen-frames.png (1600x666) | https://m2.material.io/components/progress-indicators | Material Design 2, Progress indicators: the figure "A linear progress indicator changes from indeterminate to determinate while loading a screen." (its own mp4, 8.2 s), 12 frames at 0.68 s steps drawn into one sheet | 2026-11-05 | yes, design only: the figure video's frames only, each labelled with its time; a phone screen "My Recipes" with an empty body; a thin purple bar on the app bar's bottom edge sweeps (indeterminate, 0.7-4.8 s), then fills left to right (5.5 s), disappears (6.2 s) and the list draws (6.9 s) |
| ref-02-m2-whole-screen-loading-frames.png (1200x966) | https://m2.material.io/components/progress-indicators | Material Design 2, Progress indicators: the figure "To indicate that loading affects the whole screen, a linear indicator can be placed in the background." (its own mp4, 4.7 s), 12 frames at 0.39 s steps | 2026-11-05 | yes, design only: video frames only; "My files" app bar, then in the empty body a short centred label "Getting your files" over a short determinate bar that fills (0.4-2.3 s), then the list replaces it at once (2.7 s) |

Both drawn from the docs' own figure videos in the browser (`qa/.frames.mjs`; the M2 bucket sends no CORS headers, so the
video is drawn without crossOrigin and the canvas screenshotted). Not used: Dribbble had no single shot of a route bar
(search results were libraries and collections).

## What the real app has

- The shop is a Next.js App Router app; moving between routes fetches the next route's server payload (`?_rsc=`) and its
  chunks, and the page then fetches its own data from the API. Today: `app/loading.tsx` shows the old design-system
  BootLoader (a full-screen box) for any suspense, and nothing at all while a link is pending.
- Two different waits, so two parts: the **route** wait (link pressed, next route not here yet) and the **data** wait (the
  new page is drawn, its API data is not). The skeleton shapes are `loading/skeletons` (next item); this item is the
  route bar and the labelled data wait that holds the place where the skeleton goes.

## What we take

- ref-01: **a thin bar on the top bar's bottom edge while the next screen is on its way**: it sweeps while we cannot know how
  long (indeterminate), fills to the end when the route arrives, and goes; the content draws only after. Ours: a 3 px
  marigold bar under the shop's top bar, shown only if the route takes more than 150 ms (no flash on fast moves), a
  trickle toward 80 % while waiting, to 100 % and a 200 ms fade on arrival.
- ref-02: **when the wait belongs to the content, say what is loading, in the content, briefly**: a short centred label
  ("Getting your files") over a short bar, replaced at once by the content. Ours: `PageLoading` with the page's own words
  ("Loading your orders…"), `role="status"` and `aria-busy`, the place the skeleton will sit in, replaced at once.

## What we deliberately do not take

- ref-01: the purple, a determinate fill that pretends to measure (ours only trickles, then completes on arrival).
- ref-02: a bar for the content wait as well as the route bar (two bars at once): ours shows the label alone in the
  content; the route bar is the only bar.
- From today: a full-screen box for every route change (it hides the nav and the page you are leaving).
- Never: a spinner over the page you are leaving, a progress number, an artificial minimum.

## Our states to design

- **Route bar**: idle (nothing drawn), waiting (after 150 ms: the bar trickling), arriving (100 %, fades in 200 ms), and
  hidden again; one bar for overlapping navigations; reduced motion: no trickle animation, the bar is a still 40 % line
  while waiting and disappears on arrival.
- **PageLoading** (content wait): label + optional sub-line, inline in the page column; `delay` so a fast answer never
  shows it (250 ms).
- Viewports: the bar spans the viewport at every width; PageLoading centred in the column.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On `/harness/loading/page-loading?live=nav` (the real `RouteProgress` and `PageLoading`, against the real app router and
the real local API):
1. **A slow route shows the bar**: with the next route's `_rsc` payload held, pressing a real link shows the bar after
   150 ms (`data-route-progress="waiting"`) on the page being left; releasing it completes the bar and the new URL draws.
2. **A fast route shows nothing**: with nothing held, a link that arrives in under 150 ms never draws the bar.
3. **The content wait**: the arriving page fetches `GET /api/items` from the real API; while held, `PageLoading` with the
   page's label is shown (after 250 ms) with `aria-busy="true"`; when answered it is replaced by the real count from the
   API response.
4. **Back and forward** (popstate) complete the bar the same way; a modified click (Ctrl/Cmd, new tab) and an in-page
   `#hash` link never start it.
5. Reduced motion: the bar is drawn still while waiting and removed on arrival.

## Reference comparison

Side-by-sides (390, beside the phone figures): `review/side-by-side-ref-01-m2-linear-loading-a-screen-frames.png`,
`review/side-by-side-ref-02-m2-whole-screen-loading-frames.png`; current captures at 390, 768, 1440 in `review/`. Read
2026-11-05.

Motion checked frame by frame (the real animations paused in the harness, QA mode off): the waiting bar is at 8 % at 0 ms,
23 % at 300 ms, 46 % at 1 s, 61 % at 2 s, 74 % at 4 s and stops at 80 % by 8 s: fast at first, then slowing, never
reaching the end on its own (ref-01's sweep says "on its way" the same way without a fill that pretends to measure);
arriving is 100 % with a single 200 ms fade (`route-arrive`), as ref-01's bar fills and goes before the list draws.

- **ref-01 matches in intent:** a thin bar on the top bar's bottom edge while the next screen is on its way, completing
  and going on arrival, the content only after; the page being left stays as it is under it.
- **ref-01 deliberately differs:** marigold not purple; a trickle instead of an indeterminate sweep followed by a fake
  determinate fill; nothing drawn at all for a route faster than 150 ms.
- **ref-02 matches in intent:** the content's own wait is said in the content, briefly, in the page's words ("Loading
  your orders…"), centred in the column, replaced at once by the content.
- **ref-02 deliberately differs:** no second bar under the label (one bar on screen at a time: the route bar); a short
  sub-line where the page has something true to add.

Works (`qa/tests/works/shop/loading-page-loading.works.spec.ts`, 5/5 against the real app router and API): with the next
route's `_rsc` payload held, a real link shows the bar `waiting` (aria-busy) after 150 ms on the page being left, still
waiting 0.5 s later, and releasing it draws step 2 and returns to idle through `pending → waiting → arriving → idle`; with
the step-2 payload served back at once the click is heard (`pending`) and the bar is never drawn; with `GET /api/items`
held, `PageLoading` ("Loading the shop", role status, aria-busy) shows, then the real `total` from the API replaces it;
Back never leaves the bar waiting (a cached back never starts it; one that waits always arrives), a `#hash` link and a
Ctrl-click never start it; under reduced motion the waiting bar is a still 40 % line with no animation. Found and fixed
on the way: after Back the bar could stay `waiting` until its 15 s give-up, because the router draws a cached route before
the `popstate` listener runs; `popstate` now starts the bar only if the rendered URL is not yet the browser's.

Not mounted in the shop layout yet (`RouteProgress` goes in the rebuilt layout under the top bar; `app/loading.tsx` keeps
the old box until the pages are rebuilt).
