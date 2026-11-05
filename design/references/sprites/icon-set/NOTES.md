# sprites/icon-set

Icon set

Status: 2 references saved and checked.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-dribbble-ecommerce-duotone-outline.jpg (1600x1200) | https://dribbble.com/shots/26404660-E-commerce-Duotone-Outline-Icons | Dribbble shot 26404660, E-commerce Duotone Outline Icons (Moon Studio) | 2026-11-05 | yes, design only: the shot's own image, 20 commerce icons on white in a 5 x 4 grid (bag, store, cart, wallet, chat, basket, money bag, coin, heart, thumbs up, coupon, star, search, shield check, card, receipt, tag, user, badge, calendar), one heavy black outline each with one pink accent detail (a dot, a $, a check, a %); no site chrome |
| ref-02-dribbble-system-outline.jpg (1600x1200) | https://dribbble.com/shots/25141089-System-Outline-Icons | Dribbble shot 25141089, System Outline Icons (Moon Studio) | 2026-11-05 | yes, design only: the shot's own image, 50 thin round-cap outline icons in warm beige on charcoal, 10 x 5, built as families from one base glyph each: sliders, alarm (plus, minus, off, snooze), alert, at, bell (minus, off, plus, ring, snooze, x), calendar (minus, plus, day, off, time), check, minus, plus, x, clock (stop, history, play, pause...); no site chrome |

Both downloaded from the shot's own CDN file (`npm run ref` finds no image on Dribbble shot pages now).

## What the real app has

- `client/shop/components/icon/map.ts` (gated with `theming/iconography`): 40 meanings → Phosphor glyphs, three of them ours
  (`glyphs.tsx`: locker door, open locker, kiosk), drawn by `<Icon name=... />` with the size/weight rules (xs bold, xl
  duotone, `selected` = fill). The iconography harness draws every key of that map, so its keys stay as they are.
- What the pages still to be built need and the map does not have (read from INDEX.md's rows and the API): sign out
  (nav), add / edit / delete (listing-id edit and withdraw), show / hide password (auth, auth-forgot), email and lock
  (auth fields), upload photo (sell), calendar (locker plan expiry, `planExpiresAt`), clock and history (order hold
  `holdEndsAt`, history), help (shop and kiosk `/help`), call an attendant (kiosk help → admin alerts), QR (kiosk), star
  (reviews, seller-id), home (nav), settings, open elsewhere (external link), try again (state blocks), location (the
  locker bank), cash out (wallet), withdraw (a listing), notifications off (notifications).

## What we take

- ref-01: **one sheet per domain, every glyph on the same grid and stroke, with one accent detail inside**: our xl
  duotone already puts one 20 % back layer under the strokes; the catalogue groups the commerce meanings (bag, store,
  wallet, saved, receipt, tag, star, search, calendar) the way ref-01 lays out its sheet, and draws each group's sheet in
  every weight.
- ref-02: **families built from one base glyph and a modifier** (bell, bell-off; calendar, calendar-plus; clock,
  clock-history): ours adds meanings as families of a base already in the set (notifications / notifications-off, time /
  history, edit / add / delete), so a new meaning looks related to its base, never a new drawing style. ref-02's **warm
  thin line on a calm ground** is the shop's paper-12 regular line on paper.

## What we deliberately do not take

- ref-01: the hot pink, the 2x-heavy black stroke (ours is Phosphor's 16/256 regular), the money-bag and $ glyphs (pesos,
  and our money meanings are wallet, top-up, cash out), a shield-check (it would read "verified": items are
  "photographed on drop-off").
- ref-02: the charcoal ground, the alarm and snooze families (no alarms in the system), meanings we have no use for
  (at-sign, sliders as a duplicate of filter).
- Never: two meanings drawn with one glyph, an icon font, emoji as icons, a PNG icon.

## Our states to design

- **Catalogue**: every meaning, grouped (Navigate, Shop, Money, Locker and kiosk, Status, Actions, Account and help,
  Categories), each cell with the glyph, its meaning name and the pages that use it.
- **Weights**: the catalogue in regular, bold, fill (selected) and duotone (xl), one at a time, chosen by a segmented
  control.
- **Search**: a search field over the catalogue that matches a meaning or a word in its use; no match shows the
  filtered state block ("Nothing matches", Clear).
- **Copy**: each cell's button copies the `<Icon name="…" />` call; a toast says "Copied".
- Sizes xs..xl are iconography's; the catalogue draws md, the duotone view xl.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

No backend. On `/harness/sprites/icon-set?live=icons` (the same catalogue with the search and copy live):
1. **The set is whole**: every meaning in `map.ts` plus `set.ts` appears exactly once in the catalogue, and every group
   cell is a real meaning (no stray names), each rendering an SVG with drawn paths in regular, bold, fill and duotone.
2. **One meaning, one glyph**: no two meanings render the same SVG markup.
3. **Search**: typing "pass" finds show/hide (password), "plan" finds calendar, a word with no match shows the filtered
   state and Clear brings everything back; the count line agrees with the cells shown.
4. **Weights**: switching the segmented control redraws every cell in that weight (`data-weight`).
5. **Copy**: a cell's copy button puts `<Icon name="calendar" />` on the clipboard and shows the toast.
6. The gated iconography harness still draws exactly its 40 meanings (the 24 new ones live in `set.ts`; 64 in all).

## Reference comparison

Side-by-sides (1440): `review/side-by-side-ref-01-dribbble-ecommerce-duotone-outline.png`,
`review/side-by-side-ref-02-dribbble-system-outline.png`; current captures at 390, 768, 1440 in `review/`. Read 2026-11-05.

- **ref-01 matches in intent:** the commerce meanings laid out as one sheet per domain on one grid and one stroke; at xl
  each glyph carries one quiet accent layer inside (our duotone's 20 % back layer, in the icon's own ink), and bag,
  store, wallet, heart, star, search, receipt, tag, user and calendar all have a meaning here.
- **ref-01 deliberately differs:** no pink and no heavy black outline (Phosphor's 16/256 regular in paper-12); no $ or
  money bag, no shield-check (it would read "verified"); every cell carries its name and use, since the set is a
  working index, not a showcase.
- **ref-02 matches in intent:** the new meanings are families of a base already in the set (notifications /
  notifications-off, time / history, edit / add / delete, show / hide), all drawn in one thin round-cap line, warm ink
  on a calm ground.
- **ref-02 deliberately differs:** paper instead of charcoal; no alarm, snooze or at families; the families are grouped by
  where the system uses them, not by base glyph.

Works (`qa/tests/works/shop/sprites-icon-set.works.spec.ts`, 5/5): the live catalogue draws 64 meanings, each once, each
with drawn SVG parts and the chosen `data-weight` in regular, bold, fill and duotone; no two meanings render the same
markup; "pass" finds show, hide and password (count line "N of 64 meanings match"), "plan" finds only calendar, "locker
slot" only locker, "zebra" shows "Nothing matches" and Clear empties the field and brings back 64; a copy cell (mouse and
Enter) puts `<Icon name="calendar" />` / `<Icon name="qr" />` on the real clipboard and toasts "Copied"; a blocked
clipboard toasts "Could not copy"; the gated iconography map still draws exactly 40 meanings and no new one.
