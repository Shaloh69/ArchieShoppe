# components/media-gallery

The listing's photos (at least 3) and optional video, shown as one gallery on the item page (shop) and the kiosk item screen.
Phase 5E E11.3, owner 2026-11-07 ("They will shuffle through the images. Images should be mandatory, at least 3. Video is only
optional"), docs/decisions/listing-photos-video.md.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-shopify-dawn-mobile.png (1080x1260) | https://theme-dawn-demo.myshopify.com/products/studio-denim | Shopify, Dawn theme (product media slider, mobile) | 2026-11-10 | yes, design only (viewed 2026-11-10: the slider, zoom button, 1/8 counter and arrows; no page chrome) |

## Status (2026-11-10, session 15)

ref-01 captured and checked. A second reference is still needed before any code (a thumbnail strip or a video slide). Tried and
refused: Dawn desktop (a stacked grid whose lower images were still lazy blanks: deleted), Flowbite carousel docs (`#default-carousel`
stays hidden: the visible demo is framed), Embla examples (a headless load showed no carousel), Allbirds products.json (blocked),
Dawn media viewer (the zoom toggle did not open it headless). Next to try: a real product page with a thumbnail rail in a headed
capture, or a design system's carousel docs image as a direct image URL.

## What we take

## What we deliberately do not take

## Our states to design

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

## Reference comparison
