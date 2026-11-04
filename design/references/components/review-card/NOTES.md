# components/review-card

Seller review

Status: 2 references saved and checked.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-dribbble-review-section.png (1504x1128) | https://dribbble.com/shots/23998538-Review-section-UI | Dribbble shot 23998538, Review section UI | 2026-11-04 | yes, design only: the one shot's own image, a wide and a narrow "Reviews" card on a plain grey ground: the average large with stars and the count, a bar per star level, category chips, then reviews (avatar, name, "4 months ago", the score and stars on the right, the text, photo thumbs) and "Read all reviews"; no site chrome |
| ref-02-dribbble-service-rating-review.png (2400x1634) | https://dribbble.com/shots/22402184-Service-Rating-Review | Dribbble shot 22402184, Service Rating & Review (Mercy Sawe) | 2026-11-04 | yes, design only: the one shot's own image, two phones on a plain green ground: "Write Review" (five empty stars, Save Rating, a review box, Save Review) and "My Reviews" (service, provider, stars with the number, the date right, the text, thumbs); no site chrome |

## What the real app has (measured 2026-11-05: `server/src/routes/reviews.ts`)

- `GET /api/reviews?sellerId=` (public) `{ reviews[], avgRating, totalReviews }`; each review `{ id, orderId, rating (1..5),
  comment?, createdAt, reviewer { id, fullName, avatarUrl } }`, newest first. 400 without sellerId.
- `POST /api/reviews` (auth) `{ orderId, rating: int 1..5, comment?: ≤1000 chars }`: **201 `{ review }`**; 404 no order; 403
  "Only the buyer can review this order"; 400 "Can only review completed orders"; 409 "Order already reviewed";
  400 validation.
- No item on a review (the response has no order), no photos, no edit or delete route.

## What we take

- ref-01 (Review section UI): **one review = avatar, name, how long ago, the score with stars on the right, then the text;
  a summary head with the average large, stars and the count, and a bar per star level.** Ours: the review card (gated
  avatar, the reviewer's first name and initial, "3 days ago", the gated rating-stars display with the number), and a
  summary card (the average, stars, "12 reviews", five bars counted from the reviews the API returned).
- ref-02 (Service Rating & Review): **writing a review is stars first, then an optional text box, then one save.** Ours:
  a write-review form on a completed order (the gated rating-stars input, an optional comment with a 1,000-character count,
  "Post review"), and the posted review drawn as a card right after.

## What we deliberately do not take

- ref-01: category scores (Cleanliness, Staff...), photo thumbs, "Read all reviews" expansion (the list shows all; there
  are few per seller), purple.
- ref-02: edit and delete icons (the API has no route), "Save Rating" as a separate step from the text, the phone frame
  and green nav bar.
- Never: the reviewer's full surname on a public card (first name and initial only), "Verified purchase" (nothing more than
  a completed order is checked, and the card says "Bought from this seller" only because the API requires a completed order).

## Our states to design

- **Card:** with comment, without comment (stars only), a long comment (clamped to 5 lines with "Show all"), no avatar
  (initials), 1 star and 5 stars.
- **Summary:** with reviews (average, count, bars), no reviews yet ("No reviews yet").
- **Write:** empty, stars chosen, comment typed with the count, refused before sending (no stars, comment over 1,000),
  sending, refused by the API (409 already reviewed, 400 not completed, 403 not the buyer, offline) as written, posted.
- **List:** loading, failed (state-block), empty.
- Widths: 390, 768, 1440 (summary beside the list from 768).

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On the harness's live cells (`?live=reviews&seller=<id>`, `?live=write&order=<id>`), throwaway buyer and seller, a real
order completed by the admin route:
1. **Posting a review** on a completed order sends `{ orderId, rating, comment }`, the row exists in the DB with those values,
   and the posted card shows them.
2. **The list and summary read the real data:** after two reviews from two buyers, the average and count equal the API's
   `avgRating` and `totalReviews`, and the bars count each level.
3. **Refusals before sending:** no stars, and a comment over 1,000 characters, are refused in the page with no request made.
4. **The API's refusals as written, nothing created:** a second review on the same order (409), a review on a HELD order
   (400), a review by the seller (403), offline.
5. **Public cards never show the full surname** of the reviewer.

## Reference comparison (read 2026-11-05)

Side-by-sides: `review/side-by-side-ref-01-dribbble-review-section.png` (1440), `review/side-by-side-ref-02-dribbble-service-rating-review.png` (390); current captures at 390, 768, 1440 in `review/`.

- **ref-01 matches in intent:** a review is avatar, short name, "3 days ago", the score and stars on the right, then the text; the summary card has the average large, stars, the count and one bar per level (5 down to 1), the bar counts taken from the reviews the API returned. At 768 and up the summary sits beside the list; under 480 the score drops under the name so the name never truncates.
- **ref-01 deliberately differs:** marigold bars not purple, a word beside the stars ("Great") because stars alone carry nothing, no category scores, no photo thumbs, no "Read all reviews" (the list shows them all), no "Verified"; the name is first name and last initial only.
- **ref-02 matches in intent:** the write form is stars first, an optional text box, one save ("Post review"); the posted review is drawn as a card right after ("Thanks, your review is posted").
- **ref-02 deliberately differs:** no phone frame or green bar, no separate "Save Rating" step, no edit or delete icons (the API has none); a failed save is a form summary that says "Nothing was changed" with the API's own sentence.
- Long comments clamp to 5 lines with "Show all" / "Show less" (a real button, `aria-expanded`).

Works (`qa/tests/works/shop/components-review-card.works.spec.ts`, 3/3 against the real API and DB): posting writes the row and draws the card; two reviews from two buyers give summary and bars equal to the API's `avgRating`, `totalReviews` and per-level counts; no stars and over 1,000 characters are refused with zero requests; 400 (held order), 403 (seller), 409 (second review) and offline show the API's words and create nothing; the card shows "Works B." and never the full name.
