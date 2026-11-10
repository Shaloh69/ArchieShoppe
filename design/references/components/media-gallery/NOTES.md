# components/media-gallery

The listing's photos (at least 3) and optional video, shown as one gallery on the item page (shop) and the kiosk item screen.
Phase 5E E11.3, owner 2026-11-07 ("They will shuffle through the images. Images should be mandatory, at least 3. Video is only
optional"), docs/decisions/listing-photos-video.md.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-shopify-dawn-mobile.png (1080x1260) | https://theme-dawn-demo.myshopify.com/products/studio-denim | Shopify, Dawn theme (product media slider, mobile) | 2026-11-10 | yes, design only (viewed 2026-11-10: the slider, zoom button, 1/8 counter and arrows; no page chrome) |
| ref-02-shopify-ride-thumbnails.png (1742x2240) | https://theme-ride-demo.myshopify.com/products/sally-fitzgibbons | Shopify, Ride theme (product media gallery, thumbnail layout, desktop) | 2026-11-10 | yes, design only (viewed 2026-11-10: the main photo and a rail of five thumbnails under it, the first outlined as selected; no header, product info or page around it) |
| ref-03-shopify-sense-video-slide.png (1190x674) | https://theme-sense-demo.myshopify.com/products/natural-vegan-lip-balm-lemon-lime | Shopify, Sense theme (product media gallery, video slide with poster + play control) | 2026-11-10 | yes, design only (viewed 2026-11-10: one video slide, its poster frame with a round light play button in the centre, rounded corners; nothing around it) |

## Status

2026-11-10 (session 16): ref-02 (Ride, thumbnail rail) and ref-03 (Sense, video slide) captured headless with `npm run ref
--selector=media-gallery ...` and checked by eye; the earlier refused tries are kept below for the record. Found by probing 13
Shopify theme demos' products.json for a thumbnail layout (`product--thumbnail*`: Ride, Refresh, Crave, Publisher, Trade) and a
video media item (Sense's lip balm). Session 15's refused tries: Dawn desktop (a stacked grid whose lower images were still lazy
blanks: deleted), Flowbite carousel docs (`#default-carousel` stays hidden: the visible demo is framed), Embla examples (a headless
load showed no carousel), Allbirds products.json (blocked), Dawn media viewer (the zoom toggle did not open it headless).

## What we take

- ref-01 (Dawn, mobile): **one big slide at a time, the photo on a quiet plate**, and under it **a counter ("1/8") between a
  previous and a next arrow**, the previous arrow dimmed on the first slide. Swiping moves between slides on a phone.
- ref-02 (Ride, desktop): **a thumbnail rail under the main slide**, every photo as a small square, **the selected one outlined**,
  pressing one shows it. The rail is how a buyer on a wide screen sees at a glance that there are several photos.
- ref-03 (Sense): **the video as one more slide**, shown as its first frame with **a round light play button in the centre**;
  the slide keeps the gallery's rounded corners. Pressing play plays it inline, muted at first, with the browser's controls.

- From the gated template (rule 2a): every slide and thumbnail is theming/imagery's frame (`ItemPhoto`: the paper plate, the
  fade-in, "No photo yet" and "Photo unavailable"), the arrows are theming/iconography's `back` and `next` glyphs, and colours,
  radii, shadows and durations are the design-system tokens.

## What we deliberately do not take

- The zoom button and full-screen media viewer (ref-01): a 3:4 slide on a phone is already the full width; a zoom viewer is a
  second component with its own focus trap, not needed for three to eight photos.
- Dark stage (ref-02 sits on the Ride theme's black): ours is the template's paper (`bg-paper-3` frame from theming/imagery).
- The YouTube/Vimeo embed path behind ref-03 (Shopify loads an external player): ours is the seller's own uploaded file in a
  plain `<video>`, served from /media like the photos.
- Stacked (all photos in a column) layouts, Sense's 2x2 grid: the owner asked for one main view the buyer "shuffles through".

## Our states to design

- Slides: 0 photos (the imagery "No photo yet" plate, no controls: older listings), 1 photo (no controls), 3 photos, 8 photos
  (the rail scrolls sideways on a phone), photos + a video (the video is the last slide, its thumb carries a play glyph).
- A slide loading (the imagery frame's paper, the photo fades in), a broken photo ("Photo unavailable" plate).
- Video slide: waiting (poster + play button), playing (native controls, auto-advance stopped), ended.
- Controls: the counter "2 / 4", previous disabled on the first, next disabled on the last; thumbnail selected, hover,
  focus-visible.
- Motion: auto-advance every 5 s ("They will shuffle through the images", owner 2026-11-07), paused while the pointer is over
  the gallery, while it holds focus, after any press or swipe (the buyer took over), and while the video plays; never in reduced
  motion or QA mode. Slides cross-fade (opacity, 240 ms, the template's ease); reduced motion: instant.
- Kiosk copy at touch scale: bigger arrows (64 px targets), thumbs as 88 px squares (four fit the item screen's 400 px photo
  column), the frame square (1:1) beside the price as the screen's photo was, no hover state.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

`qa/tests/works/shop/components-media-gallery.works.spec.ts`, on the harness and on a real listing made through the API with
three photos and a video (`withPhotos`, real /media files): next and previous move the slide and the counter, the first and last
disable their arrow; a thumbnail shows its photo and is marked current; arrow keys move within the gallery; a swipe moves; the
video slide plays the real uploaded file when its play button is pressed (`video.paused === false`) and auto-advance stops;
auto-advance moves on its own when motion is allowed and does not in reduced motion; each photo shown is the listing's own
(src equals the API's imageUrls, in order). Pages using it: pages-item-id (shop) and kiosk pages-buy-item-id.

## Reference comparison

Read 2026-11-10 (`review/side-by-side-ref-01/02/03` and the harness baselines at 390, 768 and 1440):
- Matches ref-01 (Dawn, mobile): one large slide at a time on a quiet plate, the counter ("1 / 3") between a previous and a next
  arrow under it, the previous arrow dimmed on the first slide and next on the last; swiping moves it on a phone.
- Matches ref-02 (Ride, desktop): a row of square thumbnails under the slide, the current one outlined (ours in ink at 2px with
  the rest slightly faded, Ride's in white), pressing one shows it; with eight photos the row scrolls sideways and keeps the
  current one in view.
- Matches ref-03 (Sense): the video is one more slide, its first frame with a round light play button in the centre, the slide's
  rounded corners kept; pressing it plays the seller's own file inline, muted, with the browser's controls.
- Deliberately different: the template's warm paper instead of Ride's black stage; no zoom button or full-screen viewer (ref-01);
  the counter and the rail together (Dawn has only the counter on a phone, Ride only the rail): a buyer needs both the count and
  the overview; the video's thumbnail is the category glyph with a small play mark (no second video element just for a thumb);
  it moves on its own (the owner's "shuffle through the images"), which none of the three does, and stops the moment the buyer
  touches it. Kiosk copy: square frame beside the price, 64px arrows, 88px thumbnails.

