# shop/elements/avatar

User avatar + fallback

Status: 5 references saved, each opened and checked: design only, no page around it. Built and gated 2026-10-31 (gate PASS 9/9).

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-radix-avatar-sizes.png (2190x480) | https://www.radix-ui.com/themes/docs/components/avatar | Radix Themes (WorkOS), Avatar docs: Size example | 2026-10-31 | yes, design only: the docs' live example box alone (its own rounded edge shows), eight photo avatars stepping from 24 to 80 px, rounded-square corners growing with size; no code, nav or page around it |
| ref-02-radix-avatar-fallback.png (1824x288) | https://www.radix-ui.com/themes/docs/components/avatar | Radix Themes (WorkOS), Avatar docs: Fallback example | 2026-10-31 | yes, design only: the example box alone: three fallbacks on a soft tint, one initial "A", two initials "AB", and a filled people icon; nothing else |
| ref-03-radix-avatar-high-contrast.png (1824x480) | https://www.radix-ui.com/themes/docs/components/avatar | Radix Themes (WorkOS), Avatar docs: High-contrast example | 2026-10-31 | yes, design only: the example box alone, two rows of five "A" fallbacks, solid colour fills above and their high-contrast dark twins below |
| ref-04-shadcn-avatar-demo.png (1980x192) | https://ui.shadcn.com/view/new-york-v4/avatar-demo | shadcn/ui (shadcn), Avatar demo (new-york-v4 view page): photo, rounded, fallback, group stack | 2026-10-31 | yes, design only: the view page renders the component alone; a photo circle, a rounded-square logo, and a group of three overlapping circles with white rings (greyscale); white around it |
| ref-05-radix-card-avatar-name.png (1824x384) | https://www.radix-ui.com/themes/docs/components/card | Radix Themes (WorkOS), Card docs: opening example (avatar, name, role) | 2026-10-31 | yes, design only: the example box alone: a card with a round photo avatar, a bold name "Teodros Girmay" and a muted second line "Engineering" |

Ruled out while choosing (2026-10-31): Primer's Avatar page (primer.style/product/components/avatar):
three copies of one photo avatar, nothing about fallbacks or groups. A first ref-02 crop of Radix's
High-contrast example at 1440 wide was two-thirds empty box (looked at, deleted, re-taken at
520 px wide, now ref-03). Our scrapped UI never counts.

## What the real app needs (measured 2026-10-31, the Prisma schema, the API and the local DB)

- `User.avatarUrl` is optional. **All 438 local users have none**, so the fallback is the main
  case, not an edge one. Names are mostly "Karl C." (first name, last initial); also "System Admin",
  "Demo Seller", "Item Creation Audit", and real ones like "Shem Joshua M. Dumpor".
- The API serves a person's `{ id, fullName, avatarUrl }` on: `GET /api/auth/me` (the account),
  `GET /api/items/:id` (`seller`), orders (`seller`), `GET /api/reviews?sellerId=` (each review's
  `reviewer`, plus `avgRating` and `totalReviews`). Locally the busiest sellers have 5 reviews.
- A person sets a photo with `POST /api/users/me/avatar` (multipart field `avatar`, jpg / png /
  webp, `MAX_FILE_SIZE_MB`), stored under `uploads/profiles/` and served same-origin at `/media/...`
  through the shop's rewrite; or `PATCH /api/users/me` `{ avatarUrl }` (any absolute URL, so one can
  point at nothing: the broken-image case is real).
- The scrapped shop: HeroUI `Avatar` in the nav and on the profile and item pages, its default
  grey circle with the first letters of the name, a "✏" badge for upload, no group, no seller line.
- Found: a wrong file type on the avatar upload answers **500** ("Only image files are allowed"):
  multer's fileFilter error has no status, so the error handler calls it a server error. Existing
  behaviour, left as is (G5); the element refuses other types before any request, so a person never
  meets it. Noted for the Phase 7 API audit.

## What we take

- ref-01 (Radix sizes): **one avatar, a fixed scale of sizes**, the image filling the shape, the
  shape never stretched. Ours: five sizes on the 4 px grid, 24 / 32 / 40 / 64 / 96, each tied to a
  place (dense rows, the nav, a seller line, a profile card, the profile header).
- ref-02 (Radix fallback): **the fallback is first-class: initials, up to two, on a soft ground;
  and an icon when there is no name to take letters from.** Ours: first letter of the first word
  and of the last word ("Shem Joshua M. Dumpor" → "SD", "Karl C." → "KC", "Admin" → "A"); a name
  with no letters at all (empty, digits, an emoji) gets a person glyph.
- ref-03 (Radix high contrast): **soft and solid are two emphases of one avatar.** Ours: everyone
  else is soft (manila), **you are solid (ink)**: your own avatar in the nav and on your own reviews
  reads at a glance as you.
- ref-04 (shadcn): **people are circles**; **a group overlaps with a ring of the surface colour**
  so each edge stays clear. Ours: `AvatarStack`, overlapping 15 % rather than shadcn's quarter (its
  photos can lose an edge; our initials cannot lose a letter), at most three, then a "+N" circle, the whole stack
  one image to a screen reader ("Reviewed by Ana V., Karl C., Rhea V. and 2 others").
- ref-05 (Radix card): **avatar, then a bold name over a muted second line**, the avatar's centre
  on the two lines' centre. Ours: `PersonLine`, the seller on an item page ("Karl C." /
  "4.6 ★ · 5 reviews") and a reviewer on a review.

## What we deliberately do not take

- ref-01 / ref-02 / ref-03: **rounded squares** for people. Here every account is a person, so
  every avatar is a circle; a rounded square would read as a brand or a shop (shadcn ref-04 uses it
  for exactly that).
- ref-02 / ref-03: **a colour per person** (Radix's blue, cyan, orange, pink). The shop's palette
  gives each hue one meaning (`positive` is ready, `critical` is refused, `discovery` is new); a
  red or green avatar would say something about a person it does not mean. Every fallback is the
  shop's own manila (`tag-4` ground, `tag-12` letters, 10.0:1; self is `paper-1` on `paper-12`, 14.1:1; "+N" is `paper-11` on
  `paper-3`, 5.45:1), like a hand-lettered name tag; the
  letters tell people apart.
- ref-04: greyscale photos in the group (a person's photo is never filtered, as item photos are
  not: imagery NOTES), and the logo.
- ref-05: the card around it: `PersonLine` is a line, the page decides whether it sits in a card.

## The element to build (shop only)

`client/shop/components/avatar/` (`avatar.tsx` + `avatar.css`):

| Export | What | Notes |
|---|---|---|
| `Avatar` | a circle: the photo, or the initials, or the person glyph | `name`, `src?` (the API's `avatarUrl`), `size: "xs" \| "sm" \| "md" \| "lg" \| "xl"` (24/32/40/64/96), `self?` (ink, not manila), `busy?` (an upload is running: a turning ring, `aria-busy`), `label?` (standalone: `role="img"` + the name; default decorative, `aria-hidden`, because a name always sits next to it) |
| `initials(name)` | "SD", "KC", "A", or "" | letters only (`\p{L}`), upper-cased by locale; "" means the glyph |
| `AvatarStack` | up to `max` (3) avatars overlapping by a quarter, then "+N" | `people: {id, fullName, avatarUrl}[]`, `total?` (the API's count when the list is a page), `label` ("Reviewed by") → one `role="img"` name |
| `PersonLine` | avatar, name, detail | `person`, `detail?` (a node), `size` sm or md |

States of one avatar (`data-state`): `none` (no `src`: initials), `loading` (a `src`, not arrived:
initials under it, nothing moves), `loaded` (the photo fades in over the initials, 160 ms; none
under reduced motion or the QA freeze), `broken` (the photo failed: the initials stay, never a
broken-image icon), `nameless` (no letters: the glyph). The photo keeps a 1 px inset hairline
(`paper-12` at 12 %) so a white photo still has an edge on paper-1.

Sizes: initials in the title face (Bricolage) 700, about 0.42 of the circle: 10 / 13 / 16 / 26 /
40 px; one initial a touch larger than two. The glyph at 0.5 of the circle.

## Our states to design

- Every size: photo, two initials, one initial, the glyph; soft and self.
- Each `data-state`: none, loading (a photo that never arrives in the harness, frozen), loaded,
  broken, nameless, busy.
- A stack of 2, of 3, of 5 (+2), of 12 with a paged list (+9 from `total`); on paper-1, -2, -3
  (the ring takes its surface's colour).
- `PersonLine` at sm and md, a long name wrapping at 390 px (the avatar stays centred on the text
  block, as Radix's card does, and is never squashed).
- In a control (the avatar is never a control itself): the nav's account button carrying a `self`
  avatar, and the profile's "Change photo" control: rest, hover, focus-visible, active, disabled
  (while busy).

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

- A decorative avatar is `aria-hidden` with an `alt=""` photo; a labelled one is `role="img"` with
  the name; a stack is one image named with its people and the rest counted.
- `initials` on every real shape of name in the DB (two words, an initial with a dot, three and
  four words, one word) and the edge cases (spaces, an emoji, digits, accented letters "Élise Ñ."
  → "ÉÑ"); no two-letter fallback is ever three letters.
- Sizes: 24 / 32 / 40 / 64 / 96 px square and round at every size; never squashed in a narrow line.
- Contrast: initials on manila and on ink 4.5:1 or better; the "+N" too.
- **The real ones, against the local API and DB:**
  1. Upload: a throwaway buyer signed in; the live cell reads `GET /api/auth/me` and shows their
     initials ("WB" for "Works Buyer", self, `none`); a PNG chosen through "Change photo" goes to
     `POST /api/users/me/avatar` (one request); the avatar ends `loaded` with that photo (the
     image's natural size is the file's), the DB row's `avatarUrl` is that URL, and it is served
     same-origin. A `.gif` is refused in the browser with a message and no request.
  2. Broken: `PATCH /api/users/me` with an `avatarUrl` that 404s; after a re-read the avatar is
     `broken`, shows "WB", and no `<img>` is visible.
  3. Renamed: `PATCH /api/users/me` `{ fullName: "Élise Ñuñez" }`; after a re-read the
     initials are "ÉÑ" (DB `fullName` agrees).
  4. A real seller: the DB's seller with the most reviews and one of their items; the live cell
     reads `GET /api/items/:id` and `GET /api/reviews?sellerId=`: `PersonLine` shows the seller's
     DB name and initials, "N reviews" equals the DB count, and the stack names the first three
     reviewers (DB, newest first) and counts the rest.

## Reference comparison (review/side-by-side-*.png, read 2026-10-31)

- ref-01 (Radix sizes): **matches its intent.** One avatar on a fixed scale (24 / 32 / 40 / 64 /
  96), the photo filling the shape and never stretched; every row of the harness (photo, two
  initials, one initial, the figure, yourself) steps through the same five sizes. **Differs on
  purpose:** circles, not Radix's rounded squares (every account is a person); five sizes, not
  nine, each tied to a place in the shop.
- ref-02 (Radix fallback): **matches.** Initials and the figure are first-class, on a soft ground
  with dark letters of the same family: "AV", "A", the figure for "🙂 123". **Differs:** manila
  (`tag-4` / `tag-12`) for everyone instead of Radix's blue; the figure is one person (Phosphor
  User, filled), not a group; letters in the title face (Bricolage), not the text face.
- ref-03 (Radix high contrast): **matches.** Soft and solid are two emphases of one avatar: the
  "yourself" row and the account button are solid ink with paper letters, everyone else soft.
  **Differs:** no colour per person (ten hues in the reference; the palette keeps hues for meaning).
- ref-04 (shadcn demo): **matches.** People are circles; a group overlaps with a ring of the
  surface colour, and on paper-2 and paper-3 the ring takes that paper, so the overlap reads as a
  cut, not a white halo. **Differs:** 15 % overlap, not a quarter (initials keep both letters);
  "+N" after three; photos never greyscaled; no rounded-square logo.
- ref-05 (Radix card): **matches.** Avatar, then a bold name over a muted detail line, the avatar
  centred on the text block; a long name wraps beside an avatar that stays 40 x 40. **Differs:**
  no card around it (the page decides), and a smaller name (body 16 / 600) than the docs' heading.

## Findings while building (2026-10-31)

- **The visual comparison is blind to near-paper changes.** Playwright's per-pixel `threshold`
  (0.2, YIQ) counts a `paper-4` halo on `paper-1`, and white letters turned light grey, as unchanged
  pixels, so plain `--update-snapshots` (mode "changed") silently kept the old hover and active
  baselines and the suite passed against them. Found by reading the montage of the state captures;
  baselines re-made with `--update-snapshots=all` and read again. Rule for every item after this:
  make baselines with `=all` and look at them; a passing compare is not proof a subtle state changed.
- The first "Change photo" hover dimmed the whole avatar (`brightness-95`), which on an ink avatar
  only greys the letters: replaced by a paper halo around the circle (`paper-4`, pressed `paper-5`),
  the account button's hover circle grown to fit.
- The shop's TS target predates the regex `u` flag: `\p{L}` is built with `new RegExp` at runtime.
- An upload's file under `server/uploads/profiles/` is deleted by the works spec after it checks
  the bytes served; a 9 MB `0f802bcad66b15b7435b2c27.png` there dates from 2026-09-24 (an older
  test), not from this item, and was left alone.
- The first works run timed out at page load and account setup (a cold dev compile of the harness
  with eight workers); the same spec passed 9/9 in 8.7 s straight after, and alone.
