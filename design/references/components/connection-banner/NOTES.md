# components/connection-banner

Offline banner

Status: 2 references saved and checked.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-material-banner-offline-phone.png (1520x760) | https://m2.material.io/components/banners (figure "Do: Icons can help communicate a banner's message") | Material Design 2, Banners component docs (Google) | 2026-11-05 | yes, design only: the docs' own figure image, a phone with a top app bar ("Salads"), under it a full-width white banner with a round filled wifi-off glyph at the left, two lines "You have lost connection to the internet. This app is offline." and one text button "TURN ON WIFI" at the bottom right, a divider, then the content pushed down; the grey ground is the figure's own staging, no site chrome |
| ref-02-material-banner-offline-wide.png (1520x760) | https://m2.material.io/components/banners (figure "A banner in a wide layout appears at the same elevation as the top app bar.") | Material Design 2, Banners component docs (Google) | 2026-11-05 | yes, design only: the docs' own figure image, a desktop document window, under its menu and toolbar a one-line white strip "We can't save your edits while you are in offline mode." with "GET ONLINE" at the right, sharing the toolbar's elevation, the document below; the grey ground is the figure's own staging, no site chrome |

Both downloaded from the figure's own image URL (`lh3.googleusercontent.com/...=w2128-v0`, served at 1520 px) found with
the browser on the docs page; `npm run ref` refuses CDN URLs.

## What the real app has

- `GET /api/health` (public, exempt from the rate limiter, `server/src/index.ts`) answers `{ status: "ok", env, ts }`.
  The kiosk already polls it (`client/kiosk/hooks/use-connection-status.ts`: 15 s, two failures before "offline", the
  browser's own `offline` event trusted at once). The shop has no connection banner today; a lost connection shows up only
  as a failed request in a `StateBlock` (`components/state-block`, variant offline).
- No new endpoint is needed: the health route is the truth for "the shop can be reached".
- Two different failures, which the banner must not blur: the **device is offline** (the browser says so) and **UniThrift
  cannot be reached** (the browser is online but `/api/health` fails or is not `ok`, e.g. the API or the tunnel is down).

## What we take

- ref-01: **a full-width banner directly under the top bar that pushes the content down**, never over it: a round glyph at the
  left, one or two lines of plain text, the action as a text button at the bottom right. Ours on a phone: the same block, the
  glyph tile in the state's colour, a bold line and a detail line, "Try again" at the bottom right.
- ref-02: **from 768 the banner is one line**, text and action on one row, inside the page's column, at the top bar's level
  (no shadow of its own, a rule under it). Ours: glyph, title, detail and "Try again" on one row from 768.
- Both: the message says **what you can and cannot do now** ("We can't save your edits"), not only that the network is down.

## What we deliberately do not take

- The purple, the uppercase text buttons, the Android status bar, the app content.
- "TURN ON WIFI" / "GET ONLINE": a web page cannot turn the radio on; ours is "Try again", which really checks again.
- A dismiss button: the banner is a state, not a message; it goes away by itself when the connection is back (Material's
  "pair a dismiss with an action" applies to messages someone can act on and forget, not to a live condition).
- Never: a fake "saving offline" promise. Nothing is queued; we say what waits.

## Our states to design

- **online**: nothing drawn (no space taken).
- **offline** (device): caution tone, wifi-off glyph, "You're offline", "Your wallet and listings are unchanged. Buying,
  top-ups and saving wait until you're back." + "Last reached the shop h:mm" when it was reached in this visit. Try again.
- **server** (UniThrift unreachable while the device is online): critical tone, cloud-off glyph, "Can't reach UniThrift",
  "Your connection works, but the shop isn't answering. Nothing on your account was changed." + last reached. Try again.
- **checking**: Try again pressed: the button is busy (same width), the text stays.
- **back**: positive tone, check glyph, "Back online", "You can carry on.", hides by itself after 4 s.
- Layout: phone (stacked, action under the text at the right), from 768 (one row); long text wraps; reduced motion (no
  slide, only the fade). Button: default, hover, focus-visible, active, busy.
- Announced: offline / server as `role="alert"` once, back as `role="status"`.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On `?live=connection` (the real `ConnectionBanner` polling the real local API, poll interval from `&every=`):
1. **Online**: with the API up nothing is drawn, the probe says online and shows the time it last reached `/api/health`.
2. **Device offline**: `context.setOffline(true)` shows "You're offline" at once (role alert, with "Last reached"); back
   online shows "Back online", which hides by itself.
3. **UniThrift unreachable**: `/api/health` aborted (browser still online) shows "Can't reach UniThrift" only after two
   failed checks, not one; a health answer that is not ok (500) counts as a failure too.
4. **Try again**: while still down it sends a real request (counted), is busy while it runs and the banner stays; once the
   route answers again, Try again turns it to "Back online" without waiting for the next poll.
5. **In the flow**: the banner sits under the top bar and pushes the content down (the content's top moves by the banner's
   height); Try again is reachable by Tab.

## Reference comparison

Side-by-sides: `review/side-by-side-ref-01-material-banner-offline-phone.png` (390), `review/side-by-side-ref-02-material-banner-offline-wide.png` (1440); current captures at 390, 768, 1440 in `review/`. Read 2026-11-05.

- **ref-01 matches in intent:** a full-width block directly under the top bar, the content pushed down below a rule; a round glyph at the left, a wifi-off glyph for offline, two lines of plain text, the one action at the bottom right.
- **ref-01 deliberately differs:** the band is tinted by state (caution for offline, critical for "can't reach", positive for back) instead of white, so the cause reads before the words; a bold line plus a detail that says what is safe and what waits, and when the shop was last reached; "Try again" (an outline button that really checks) instead of "TURN ON WIFI"; no purple, no uppercase.
- **ref-02 matches in intent:** from 768 one row at the top bar's level with a rule under it: glyph, text, action at the right, inside the page's column (1200 px, aligned with the top bar's content).
- **ref-02 deliberately differs:** a glyph tile is kept on the wide row (ref-02 has none) so phone and desktop read as one component; the text is two lines (title + detail) rather than one sentence; "Back online" has no action and closes by itself.

Works (`qa/tests/works/shop/components-connection-banner.works.spec.ts`, 5/5 against the real local API's `GET /api/health`, no new endpoint): online draws nothing and records the real check's time; `setOffline(true)` shows "You're offline" at once with role alert and "Last reached", back online shows "Back online" (role status, no action) which hides by itself; an aborted health check shows "Can't reach UniThrift" only after two failures (none at the first), and a 500 counts as a failure; Try again sends one real request, is busy (`aria-disabled`) while it runs, keeps the banner while still down, and clears it within 3 s (before the 6 s poll) once the shop answers; the content's top moves down by exactly the banner's height, the banner sits under the top bar, and Try again is reachable by Tab.

Not mounted in the shop's layout yet: like the other Phase 5D components, it goes under the top bar when the pages are rebuilt on `components/nav`; the kiosk keeps its own `kiosk-connection-guard` until the kiosk pages are rebuilt (INDEX: kiosk reuses `components/connection-banner/`).
