# Listing photos (at least 3, mandatory) and an optional video

Owner request, 2026-11-07: "Also change Photos, also add a video in the Main View of the Listings. They will shuffle through the
images. Images should be mandatory, at least 3. Video is only optional."

Status: API BUILT AND TESTED 2026-11-10 (session 16); shop sell form, gallery, item page and kiosk item screen in progress.

## As built (2026-11-10)

- Migration `20261110160000_listing_media`: `items.imageUrls JSON NULL`, `items.videoUrl VARCHAR(191) NULL`; backfill
  `imageUrls = [imageUrl]`. `imageUrl` stays and is always the first photo, so every older reader (admin, receipts, cards) works.
- `POST /api/items` (server/src/services/listingMediaService.ts): repeated `images` fields (the legacy single `image` counts as the
  first photo), optional `video`. Checked in this order, so a refusal stores no file and charges nothing: role (403), fields (400
  with fieldErrors, unchanged), photos: fewer than 3 = 400 "Add at least 3 photos of the item (N added)", more than 8 = 400, a
  non-photo = 400 "Listing photos must be jpg, png or webp", a photo over MAX_FILE_SIZE_MB = 400, a video not mp4/webm/mov = 400,
  a video over 50 MB = 413 (multer's limit). Then the service (hold, slot, debit) exactly as before.
- GET responses carry `imageUrls` and `videoUrl` (additive).
- Tests: `qa/tests/api-audit/listing-media.spec.ts` (5 cases: 0/2/1-legacy refused with nothing charged or stored; 3 photos in
  order and served back byte for byte; 8 photos + a video served as video/mp4; 9 / a PDF / a wrong video type / an 11 MB photo
  refused with nothing charged; 401 / 403). Every test that lists an item now goes through `qa/tests/_listing-media.ts`
  (`withPhotos`, `appendPhotos`: three generated PNG swatches). Full API audit: all pass (388 tunneled; item-edit,
  lockers-camera-test and stock 14/14 on the server: tunneled runs from the dev PC see the server's clock about a second behind,
  which trips `createdAt >= since` audit lookups; run audit-row specs with `npm run on-server`).

## What exists today (measured 2026-11-07)

- `Item.imageUrl String?` is one photo. `POST /api/items` takes `upload.single('image')` (multer, memory storage, jpg/png/webp,
  `MAX_FILE_SIZE_MB`), stores through `saveItemImage` -> `saveMedia` (server/src/utils/upload.ts, storage.ts).
- Readers of `imageUrl`: shop `item-photo`, `item-card`, `shop-item`, `shop-listings`, `shop-history`, `receipt-summary`,
  `shop-refunds-new`; kiosk `item-photo`, `buy-browse`, `buy-item`, `buy-confirm`, `welcome/slides`; admin `monitor` and its api client.
- Writers in tests: `world.listItem` (qa/tests/works/_works.ts), `qa/tests/visual/_kiosk-fixture.ts`, `kiosk-sell-flow.spec.ts`,
  `seed-dev-fixtures.ts`.

## Plan

1. **Schema (additive migration):** `Item.imageUrls Json?` (ordered array of URLs; `imageUrl` stays and is always the first photo,
   so every existing reader and the admin keep working) and `Item.videoUrl String?`. Backfill: `imageUrls = [imageUrl]` where set.
2. **API, tested first** (`qa/tests/api-audit/`): `POST /api/items` accepts `images` (3 to 8 files) and `video` (optional, mp4 or
   webm, own size limit) beside the old `image`. **Owner-directed contract change** (the same kind of carve-out as manual payments):
   a listing with fewer than 3 photos is refused with 400 and a message that says so. Cases: 0, 2, 3, 8, 9 images; a non-image file;
   a video too large; a wrong video type; seller-only; the money invariant (nothing charged on a refusal). `GET` responses carry
   `imageUrls` and `videoUrl` (additive).
3. **Tests that list items** all need three photos now: change `world.listItem`, the kiosk fixture and the sell-flow specs to attach
   three small generated images by default (one place each), and the seed.
4. **New component `components/media-gallery/` (shop, kiosk copy):** needs its own `design/references/components/media-gallery/`
   with at least two real, checked, single-design references (CLAUDE.md §1.1) before code. It auto-advances through the photos and
   the video as one slide, pauses on touch or hover, has dots and arrows, a muted inline video with a play control, reduced motion =
   no auto-advance. States: one slide, many, video slide, loading, broken image.
5. **Shop:** `/sell` details step gets a multi-photo picker (at least 3, up to 8, previews, remove, reorder by choosing the first)
   and an optional video; validation text says "Add at least 3 photos". `/items/[id]` main view uses the gallery. Re-gate
   pages/shop-sell and pages/shop-item (390, 768, 1440).
6. **Kiosk:** `/buy/item/[id]` uses the gallery at touch scale; browse rows keep the first photo. Re-gate pages/kiosk-buy-item-id.
7. **Admin** keeps its look; its item review may show the first photo only (unchanged). Full admin suite must still pass.
8. Deploy after backing up the live DB (there is a migration), then verify a real listing end to end on the live shop.
