# motion/page-transitions

Route transitions

Status: 2 references saved and checked.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-m2-fade-through-frames.png (1600x888) | https://m2.material.io/design/motion/the-motion-system.html | Material Design 2, The motion system: figure "The fade through pattern can be applied to UI elements without a strong relationship to each other, such as destinations in the bottom navigation bar" (its own mp4, 3.5 s), 16 frames at 0.22 s steps | 2026-11-05 | yes, design only: the figure's frames only; a wireframe phone with a two-up card grid and a three-dot bottom bar: tapping the third destination fades the grid out and a list screen in (0.66-0.88 s: the list at part opacity), tapping the second brings the grid back the same way (2.2-2.4 s); the bar itself does not move |
| ref-02-m2-shared-z-axis-frames.png (1600x1268) | https://m2.material.io/design/motion/the-motion-system.html | Material Design 2, The motion system: figure "A shared z-axis transition indicates a parent-child level transition as the user navigates from the settings button to the settings page." (its own mp4, 9.5 s, the second half labelled "Slow motion"), 16 frames at 0.59 s steps | 2026-11-05 | yes, design only: the figure's frames only; a calendar "May" with purple events; the settings button opens "Settings": in slow motion the calendar fades and grows slightly while Settings fades in from slightly smaller (4.2-5.3 s); back reverses it (7.1-7.7 s) |

Both drawn from the docs' own figure videos in the browser (`qa/.frames.mjs`).

## What the real app has

- The shop's routes (App Router): top-level destinations from the nav (`/`, `/browse`, `/saved`, `/wallet`, `/history`,
  `/listings`, `/profile`, `/notifications`, `/help`) and children of them (`/item/[id]`, `/history/[id]`, `/listings/[id]`,
  `/refunds/[id]`, `/seller/[id]`). Search-only changes are filters and sorts (`/browse?category=…`) and tabs
  (`?tab=`): they are the same page and must not move.
- Today: Phase 5B's route-aware transitions are part of the scrapped design; the rebuilt layout mounts this item's
  `PageTransition` around the page content (the top bar and the bottom nav never move).
- App Router replaces the old page at once, so the enter is what we draw (the old page is already gone); the exit half of
  each pattern is not drawn.

## What we take

- ref-01: **fade through between top-level destinations**: the bar stays, the content changes by a quick fade with a slight
  scale (M2: 0.92 → 1 over 210 ms after a short hold). Ours: between two top-level routes the new page fades in from
  opacity 0 and scale 0.98 over 210 ms after a 60 ms hold; nav and top bar untouched.
- ref-02: **shared z-axis between a parent and its child**: forward, the child arrives from slightly smaller; back, the
  parent arrives from slightly larger. Ours: a deeper route enters from scale 0.96 with a fade (240 ms), a shallower one
  from 1.03; the direction comes from the route depth, never guessed.
- From both: **motion only where the place changes**: a filter, a sort or a tab (search-only change) does not move the page.

## What we deliberately do not take

- ref-01: M2's 0.92 scale (too much for a text-heavy page on a phone), the grey wireframe.
- ref-02: the slow-motion timing (shown for teaching), the scale on the outgoing page (it is gone in App Router), purple.
- Never: a slide that moves the nav, a transition longer than 300 ms, a transition under reduced motion, a transition on
  the first load (the boot loader's handoff is its own item).

## Our states to design

- **fade-through**: same depth, a different top-level route.
- **forward**: deeper (child) route; **back**: shallower (parent) route.
- **none**: a search-only change; the first page drawn; reduced motion.
- After every route change: the window scrolls to the top and focus moves to the new page's main heading (tabindex -1) so
  a screen reader hears where it is.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On `/harness/motion/page-transitions?live=routes&path=/browse` (the real `PageTransition`, its route given by the `path`
search parameter, moved by real app-router links; in the layout it is `usePathname`):
1. `/browse` → `/saved`: `data-transition="fade-through"`, one `pt-fade` animation of 210 ms runs on the new page.
2. `/browse` → `/browse/item`: `forward` (`pt-forward`, 240 ms); back to `/browse`: `back` (`pt-back`).
3. `/browse` → `/browse?sort=price`: `none`, the page is the same element (not re-mounted), no animation.
4. After each real route change the new page's heading has focus and the window is at the top.
5. Reduced motion: every change is `none` with no animation; focus and scroll still move.
6. The first page drawn is `none`.

## Reference comparison

Side-by-sides (390, beside the phone figures): `review/side-by-side-ref-01-m2-fade-through-frames.png`,
`review/side-by-side-ref-02-m2-shared-z-axis-frames.png`; current captures at 390, 768, 1440 in `review/`. Read
2026-11-05.

Motion checked frame by frame (the real page animation paused after a real router move, QA mode off): fade-through
`/browse → /saved` 0 ms opacity 0 / scale 0.980, 60 ms still 0 / 0.980 (the hold), 165 ms 0.84 / 0.997, 270 ms 1 / 1;
forward `/browse → /browse/item` 0 ms 0 / 0.960, 60 ms 0.58 / 0.983, 120 ms 0.84 / 0.994, 240 ms 1 / 1. As in ref-01 the
new screen arrives quickly then settles; as in ref-02 the child grows into place from slightly smaller.

- **ref-01 matches in intent:** top-level destinations change by a quick fade with a slight scale while the bar stays
  put (the harness table lists the shop's real moves and the transition each gets).
- **ref-01 deliberately differs:** scale 0.98 instead of 0.92 (a text-heavy phone page), the outgoing half is not drawn
  (App Router has already replaced it).
- **ref-02 matches in intent:** parent → child arrives from slightly smaller, child → parent from slightly larger; the
  direction is the route depth.
- **ref-02 deliberately differs:** no slow motion, no scaling of the outgoing page, no purple.
- New on top of both: a filter, sort or tab change never moves or re-mounts the page; every route change puts focus on
  the new heading and the window at the top.

Works (`qa/tests/works/shop/motion-page-transitions.works.spec.ts`, 5/5 with real app-router links): the first draw is
`none`; `/browse → /saved` is `fade-through` with one `pt-fade` of 210 ms, `/browse → /browse/item` is `forward`
(`pt-forward`, 240 ms), the browser's Back is `back` (`pt-back`, 240 ms); `/browse → /browse?sort=price` is `none`, the
same element (a mark set on it survives) and no animation; after each move the new h1 has focus and `scrollY` is 0;
under reduced motion every move is `none` with no animation, and focus and scroll still move.

Not mounted in the shop layout yet: the rebuilt layout wraps its page content in `PageTransition route={pathname + search}`.
