# shop/elements/rating-stars

Seller rating input and display

Status: 6 references saved.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-fluent-rating-rest.png (1568x286) | https://fluent2websitecdn.azureedge.net/cdn/rating4.fCAngmD0.png | Fluent 2 (Microsoft), Rating: rest state, nothing chosen | 2026-11-01 | yes, design only: Fluent's "Rest" figure on its grey canvas, the caption "Rest" (part of the figure) and five empty outlined ink stars, nothing chosen |
| ref-02-fluent-rating-displays.png (1568x440) | https://fluent2websitecdn.azureedge.net/cdn/rating12.CAv6YTVl.png | Fluent 2 (Microsoft), Rating: rating display and compact display | 2026-11-01 | yes, design only: Fluent's figure on its grey canvas, two rating displays: five stars at 3.5 (three filled, one half, one pale) then "3.5 · 1,160", and the compact one, one star then "3.5 · 1,160" |
| ref-03-fluent-rating-with-value.png (1568x286) | https://fluent2websitecdn.azureedge.net/cdn/rating11.CCxFlZBv.png | Fluent 2 (Microsoft), Rating: pressed with its value | 2026-11-01 | yes, design only: Fluent's "Pressed (with value)" figure, the caption (part of the figure), three filled ink stars, two outlined, and "3 stars" in semibold beside them |
| ref-04-fluent-rating-focus.png (1568x286) | https://fluent2websitecdn.azureedge.net/cdn/rating7.H93B2-Lw.png | Fluent 2 (Microsoft), Rating: focus state | 2026-11-01 | yes, design only: Fluent's focus-state figure: the caption "Focus" (part of the figure), five ink stars, the third filled and ringed by a rounded square focus outline |

Ruled out while choosing (2026-11-01): Apple HIG's rating prompt (`ratings-and-reviews-ios-alert@2x.png`, 696x744: the largest Apple serves, under the gate's 1000 px, so replaced by ref-01; it showed the same five empty stars with "Tap a star to rate it"), Fluent's "do" figure (`rating26`, 752x440, the same reason; replaced by ref-03), Fluent's hover figures (`rating5`, `rating6`: a mouse
cursor and a pink hover blob over the star, half steps we cannot post), Fluent's sizes and shapes
(circles and squares: nothing ref-02 lacks), Fluent's 3.1 annotation figures (`rating24/25`:
redlines, not a design), Apple's intro sketch (an illustration, not UI). Our scrapped UI (history's
`StarPicker`, "★★★★" in text) never counts.

## What the real app needs (measured 2026-11-01: the code, the API and the local DB)

- **Posting** (`server/src/routes/reviews.ts`): `POST /api/reviews` `{ orderId, rating, comment? }`,
  `rating` an integer 1 to 5 (no halves), `comment` up to 1000 characters. 403 "Only the buyer can
  review this order"; 400 "Can only review completed orders" (an order is COMPLETED when an admin
  completes it or the hold release settles it); 409 "Order already reviewed" (one review per order,
  so a buyer with two orders from one seller reviews twice); 404 an unknown order; 400 validation.
- **Reading**: `GET /api/reviews?sellerId=` (no sign-in) returns `reviews` (newest first, each
  with its reviewer), `avgRating` (Prisma's raw average: `4.8`, `3.5`, `4.333...`; **0 when there
  are none**) and `totalReviews`. The shop shows nothing else about a seller's rating.
- The local DB: 21 reviews over 6 sellers (5 at 4.8, 5 at 3.8, 4 at 3.5, 4 at 3.0, 2 at 4.5, 1 at
  2.0); ratings 2 to 5, none at 1; 14 with a comment.
- Today: history's `StarPicker` (five ★ characters, no group, no name per star) and "★★★★ You
  reviewed this order"; the avatar harness's seller line "4.8 ★ · 5 reviews".

## What we take

- ref-02 (Fluent rating displays): **a rating is shown with its number and its count, read
  together**: five stars, then "3.5 · 1,160"; and **a compact form**, one star then the same
  text, for tight rows. Ours: `4.8 · 5 reviews` beside the stars (the word "reviews": on a campus a
  bare "5" next to a rating reads as a score), and the compact `★ 4.8 · 5` in cards. The stars show
  the average to the nearest half (ref-02's half star), the number shows it to one decimal.
- ref-03 (Fluent, with its value) and ref-02: **the input says its value beside it** ("3 stars"),
  and (Fluent's accessibility guidance on the same page) **marigold stars are fine only with the
  value written out**; ref-01 and ref-03 show **the input's empty stars outlined** while ref-02's
  display empties are pale fills. Ours: the shop's own
  marigold (`tag-9` fill), the value always in text beside the stars (so the stars are decoration
  to a screen reader, and their low contrast carries nothing alone), input empties outlined, display
  empties `tag-4`. The input says its value beside it, as "3 stars" does: "Good · 4 of 5".
- ref-01 (Fluent rest): **five empty outlined stars, nothing chosen until the person chooses.**
  Ours: the input starts empty with "Choose a star" beside it (the line where ref-03 puts the
  value); no default rating (a default would post a rating nobody gave).
- ref-04 (Fluent focus): **each star is its own focus stop with a ring around that star**. Ours: the
  five stars are a real radio group (one Tab stop, the arrows move the choice, the browser's own
  keyboard), the 2 px `paper-12` ring around the focused star, as the checkbox and radio ring.

## What we deliberately do not take

- ref-01/02/03/04: Fluent's grey canvas; half steps in the input, and hover half-fills (the API takes whole stars); the count
  without a noun; ink stars (ref-02's black: our filled star is marigold so a rating reads at a glance
  as a rating, not a toggle).
- Fluent's marigold examples' edges at 1.7:1. Our filled star keeps the marigold fill but gets a `tag-8` edge
  (3:1 on paper, the palette's interactive step), so the shape holds without the text too; input
  empties are edged `paper-10`, as the radios are.
- Zero stars for "no reviews": `avgRating` is 0 when nobody has reviewed, and five empty stars would
  read as a terrible seller. No reviews shows "No reviews yet" and no stars.

## The element to build (shop only)

`client/shop/components/rating/` (`rating.tsx`, `rating.css`).

| Export | What | Notes |
|---|---|---|
| `RATING_WORDS`, `ratingWord(n)` | Poor, Fair, Okay, Good, Great | 1 to 5 |
| `formatRating(avg)` | `"4.8"`, `"5.0"`, `"4.3"` | one decimal, half up |
| `starSteps(avg)` | 0..5 in halves | the stars' fill |
| `Stars` | five display stars | `value`, `size` sm 16 · md 20 · lg 28; `aria-hidden` (the text says it) |
| `RatingSummary` | stars + "4.8 · 5 reviews" | `avg`, `count`, `variant` full · compact, `size`; 0 reviews: "No reviews yet"; heard "Rated 4.8 out of 5, 5 reviews" |
| `RatingValue` | one review's stars + word | "Good", heard "4 out of 5 stars, Good" |
| `RatingInput` | the input | a fieldset of five radios, `legend`, `hint`, `error`, `value`/`onValueChange`, `disabled`, `name`; 44 px per star; hover previews |
| `RatingSkeleton` | loading | still bars the size of a summary |

## Our states to design

- Display: 0 reviews, 1 review at 5.0, 2.5, 3.5, 4.3 (stars at 4.5), 4.8 (stars at 5), every
  size; compact at every count; one review's value (1 to 5 with its word).
- Input: empty, chosen (4: Good), a hover preview over a chosen value, focus-visible on the chosen
  star, pressed, error ("Choose a star rating"), disabled (while posting); at 390 the five 44 px
  targets and the value fit on one line.
- Loading: the skeleton.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

1. **The seller's rating is the API's** (`?live=seller&seller=<id>`, every seller who has reviews in
   the local DB): the summary's number is `avgRating` to one decimal, its count `totalReviews`, the
   filled stars the nearest half; a seller with none shows "No reviews yet" and no stars.
2. **A buyer reviews, once per order** (`?live=review&order=<id>&seller=<id>`, signed in as a
   throwaway buyer): a throwaway seller lists two items, the buyer buys both. Before the order is
   COMPLETED, posting is refused by the API and the form says why; no row. An admin completes both.
   Posting with no star chosen is stopped in the form with no request. Four stars by keyboard (the
   arrows) and a comment: one `reviews` row with rating 4, the comment, this buyer and this seller,
   and the summary reads `4.0 · 1 review`. Posting the same order again: 409, said in the form, still
   one row. The second order at one star by a click: the summary reads `2.5 · 2 reviews` and draws
   two and a half stars, equal to the API.
3. **Only the buyer**: the seller signed in on the same order is refused (403), said in the form,
   no row.
4. Keyboard: one Tab stop for the stars, the arrows choose, then the comment, then "Post review".

## Reference comparison (review/side-by-side-*.png, read 2026-11-01)

- ref-02 (Fluent rating displays): **matches its intent.** Five stars then the number and the count
  read together (`4.8 · 5 reviews` as `3.5 · 1,160`), a half star at x.5, and the compact form with
  one star (`★ 4.8 · 5`). **Differs on purpose:** marigold, not ink; the count says "reviews" in
  the full form; nobody reviewed is "No reviews yet", never five empty stars.
- ref-03 (Fluent, with its value): **matches.** The value written beside the chosen stars, the
  empties outlined. **Differs:** marigold with a `tag-8` edge (3:1, the shape holds alone), not ink,
  and the value is a word and a scale, "Good · 4 of 5", not "3 stars".
- ref-01 (Fluent rest): **matches.** Five outlined stars, nothing chosen. **Differs:** our 32 px
  stars in 44 px targets (Fluent's are smaller), edged `paper-10` as the radios, with "Choose a
  star" beside them where ref-03 puts the value.
- ref-04 (Fluent focus): **matches.** The ring goes around the focused star alone, a rounded square
  (the checkbox and radio ring, `paper-12`, 2 px offset). **Differs:** the group is one Tab stop and
  the arrows choose (native radios), so an empty group's focus lands on the first star.

## Findings while building (2026-11-01)

- The star drawing first sat above the invisible radio, so a pointer on the radio's centre hit the
  SVG (a click still reached it through the label, Playwright's `check()` did not): the radio is the
  top layer now (`z-index: 1`), and the label's hover preview still works.
- With nothing chosen, Tab lands on the first star (the browser's radio-group rule), so the empty
  input's states are captured on star 1 and the chosen input's on star 4.
- `avgRating` is Prisma's raw mean (`4.333…`): one decimal for the number, halves for the stars, both
  rounded through thousandths so a float like 4.3499… still rounds half up.
- History's old `StarPicker` and "★★★★" text stay until `shop/pages/history` is rebuilt.
