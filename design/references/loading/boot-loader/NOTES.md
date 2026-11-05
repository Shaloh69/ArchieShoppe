# loading/boot-loader

First load

Status: 2 references saved and checked.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-dribbble-lollypop-ecommerce-loading-frames.png (1600x966) | https://dribbble.com/shots/13663624-Loading-Screen-Animation-for-E-commerce-Popshot-by-Lollypop | Dribbble shot 13663624, Loading Screen Animation for E-commerce (Lollypop Design Studio); 12 frames of its video (cdn userupload 28003388 large-*.mp4) at 1.08 s steps over 0-13 s, drawn into one sheet | 2026-11-05 | yes, design only: video frames only, each labelled with its time; a white card on warm paper, "WHILE YOU ARE WAITING..." at the top with a typing ellipsis, one thin line drawing in the middle that changes object (sofa, armchair, bed, table, lamp over sofa), the category name below in a serif ("Sofas", "Beds", "Tables", "Home Decor") rolling up into the next (mid-roll at 3.25 s and 8.67 s), "STARTING AT $100" and a short colour bar per category; the loop is about 6.5 s for four categories. The video's last 3 s (the studio's end card) are left out of the sheet |
| ref-02-dribbble-rota-launch-frames.png (1600x966) | https://dribbble.com/shots/3983501-Launch-screen-animation | Dribbble shot 3983501, Launch screen animation (Arcangelo Fiore, ROTA shift manager); 12 of its GIF's 483 frames, evenly spaced, each labelled with its time from the GIF's own frame delays, drawn into one sheet | 2026-11-05 | yes, design only: GIF frames only; black, then the "ROTA" wordmark and a photo fade up together (0.9-2.7 s), then the first screen "My Shifts" replaces it at once (3.5 s) and its content builds in: the card frames first, then their text and avatars, then the status marks (4.4-6.2 s), then it holds |

ref-01 drawn from the shot's own video in the browser (`qa/.frames.mjs`: video.currentTime stepped onto a canvas; ffmpeg
is not installed), ref-02 from the shot's own GIF with System.Drawing (frame delays read from the GIF). Rejected after
looking: Dribbble 14005553 (neon gradient waves, no loading content), 4253918 (a photo splash with a letter-by-letter
wordmark: the photo is the design, we have none to show before the API answers).

## What the real app has

- Today `client/shop/app/loading.tsx` renders the old design-system `BootLoader` (Phase 5B, scrapped design) for route
  suspense. Route loading is the next item, `loading/page-loading`; this item is the **first load**: the moment between the
  shell arriving and the shop being able to say who you are and show data.
- What "ready" really means, from the code: the API answers `GET /api/health` (`{ status: "ok" }`, public), and the
  session read in `contexts/auth-context` (`useAuth().loading`) has finished (signed in or not). Nothing else is needed
  before the first page draws.
- The API is self-hosted and can be slow to answer after a restart (Phase 6); a first load that takes long must say so,
  and one that cannot reach the API must say that, not spin forever.

## What we take

- ref-01: **while it waits, the screen shows the shop, not a spinner**: a short line at the top ("Opening the shop…" with a
  typing ellipsis), one line drawing in the middle that changes between the shop's own categories (the icon set's
  clothing, books, shoes, gadgets, supplies, bags at xl duotone), the category name below it rolling up into the next,
  about 1.1 s per category, a thin colour bar under the name. On warm paper, centred.
- ref-02: **the handoff**: when the shop is ready the loader goes at once (a 200 ms fade, no exit choreography), and the
  page's own content builds in behind it; the loader never holds a ready page back to finish its loop.

## What we deliberately do not take

- ref-01: "STARTING AT $100" (no price is known before the API answers, and a typed price would be invented, G5), the serif
  display face (ours is the shop's title face), the white card on a separate ground (ours is the page itself), furniture.
- ref-02: the black screen and the stock photo, the wordmark fade from black (a first load on a phone should not start
  dark), the in-app content build (that is the page's own `motion/list-entrance`).
- Never: a progress percentage we cannot measure, a fake minimum duration (the loader shows only while really waiting; with
  everything ready at once it never appears).

## Our states to design

- **opening** (0-8 s): wordmark, "Opening the shop…", the category roll (the category drawing is the art; the mascot is
  kept for the page states).
- **slow** (after 8 s still opening): the roll keeps going; a line under it: "Still opening. The shop server may be
  waking up." with nothing to press (it is still trying).
- **unreachable** (`/api/health` failed or not ok, after its retry): the roll stops on the bags glyph; "Can't reach the
  shop" with "Your wallet and listings are safe." and Try again (checks again at once; the browser going online also
  retries). Offline (the device has no network) says "You are offline" instead.
- **ready**: 200 ms fade-out, then the page; `data-boot` on the root says which state.
- Reduced motion: no roll and no ellipsis animation: one category drawn still, the line static; the states and the
  hand-off are the same. QA mode: frozen on the first category.
- Viewports 390 / 768 / 1440: centred column, the wordmark and the line at the same scale everywhere.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On `/harness/loading/boot-loader?live=boot` (the real `BootGate` around a stand-in page, against the real local API):
1. **Normal first load**: the gate shows `opening`, calls `GET /api/health`, waits for the session read, then `ready`
   and the stand-in page appears (signed in: with the user's name from the real session; signed out: "Signed out").
2. **Slow**: with `/api/health` held for 9 s the slow line appears after 8 s, then the page when it answers.
3. **Unreachable**: with `/api/health` answering 503 or the request failing, the unreachable state shows (offline wording
   when the browser is offline), the page never appears; Try again after the API is back reaches `ready`.
4. **Motion**: with QA mode off the category roll advances (the shown category changes within 2.5 s); under reduced
   motion it does not; the handoff happens either way.
5. **No fake wait**: when everything is already ready the page appears without the loader lingering (ready in under
   1.5 s of the health answer).

## Reference comparison

Side-by-sides: `review/side-by-side-ref-01-dribbble-lollypop-ecommerce-loading-frames.png` (1440),
`review/side-by-side-ref-02-dribbble-rota-launch-frames.png` (390); current captures at 390, 768, 1440 in `review/`. Read
2026-11-05.

Motion checked frame by frame against ref-01 (the roll's real animations paused at set times in the harness, QA mode
off): 100 ms clothing coming in (opacity 0.88, 1.2 px low); 550-1100 ms clothing held; 1200 ms clothing leaving (0.13,
8.7 px up) while books comes in (0.88): the two names cross mid-roll as ref-01's do (its 3.25 s and 8.67 s frames);
1300-2200 ms books held; the same at every 1.1 s; 6.6 s bags hands back to clothing, never an empty frame. A first pass had
a 0.3 s empty gap between categories (each faded out before the next came in); fixed by holding each until the next
starts.

- **ref-01 matches in intent:** while it waits it shows the shop: one line at the top with a typing ellipsis, one drawing
  at a time from the shop's own categories with its name below rolling into the next about every 1.1 s, a short bar under
  the name, all on warm paper, centred, nothing else on screen.
- **ref-01 deliberately differs:** no "starting at" price (nothing is known before the API answers), the shop's title
  face instead of a serif, no white card on a separate ground, icon-set duotone glyphs instead of furniture drawings; the
  loop also has a slow line and two failure states ref-01 does not need.
- **ref-02 matches in intent:** the handoff: when ready the loader goes at once (200 ms fade) and the page is already
  drawn behind it; the loader never holds a ready page back to finish its loop.
- **ref-02 deliberately differs:** no black start, no photo, no wordmark reveal from dark; the page's own content build
  is `motion/list-entrance`, not this item.

Works (`qa/tests/works/shop/loading-boot-loader.works.spec.ts`, 5/5 against the real local API): a normal first load reaches
the stand-in page with the real session (a signed-in throwaway buyer's email; "OUT" for a fresh browser) and the loader's
leaving fade is gone; a held `/api/health` shows `opening`, then `slow` with its line after 8 s and no page, then the page
once the request is let through; a 503 shows "Can't reach the shop" and no page, Try again after unrouting reaches the
page; a request failing with the browser offline (and its retry failing too) shows "You are offline", and the browser's
online event alone recovers to the page; with QA mode off the shown category changes within 3 s, under reduced motion it
stays on clothing; the page draws under 1.5 s after the held health check is answered.

Not mounted in the shop layout yet: `app/loading.tsx` keeps the old design-system BootLoader until `loading/page-loading`
and the rebuilt pages take over route and first-load states.
