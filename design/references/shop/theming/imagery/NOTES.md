# shop/theming/imagery

Photo treatment, placeholders, illustration style

Status: 4 references saved, each opened and checked: design only, no page around it.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-m2-aspect-ratios.png (1520x760) | https://lh3.googleusercontent.com/VoBz_lg0Fh9t9YeWa4v1EvMfBqXtnXkgOKA5Wc51sU6pFDHhKkWPfrfFHPeMwtd4G4LQ5B9eSZKQNjXOsQH0gV02HpQYADd4eSK5og=w2128-v0 | Material Design 2 (Google), Spacing methods: aspect ratios figure, from m2.material.io/design/layout/spacing-methods.html | 2026-10-30 | yes, design only: the spec's own figure, six outlined frames labelled 16:9 to 2:3 on a grey canvas, downloaded as the image file |
| ref-02-wolt-blurhash-placeholder.png (2502x2602) | https://github.com/woltapp/blurhash/raw/master/Media/WhyBlurHash.png | Wolt, BlurHash README figure (github.com/woltapp/blurhash) | 2026-10-30 | yes, design only: the README's own figure, two phone screens side by side ("Turn this... / Into this!"), grey placeholders on the left and colour-blur placeholders on the right; the phone frames are part of the figure, no web page around it |
| ref-03-atlassian-spot-illustrations.png (3690x1253) | https://atlassian.design/assets/4a72207a2517/static/color-spots-light-39ba4729c3f9f493e5ed6cfff701969f.png | Atlassian Design System, Illustrations: spot illustration uses, from atlassian.design/foundations/illustrations | 2026-10-30 | yes, design only: the docs' own figure, four spot illustrations (clarify state, encourage action, inspire next steps, celebrate moments) on a white card, downloaded as the image file |
| ref-04-m2-empty-state-illustration.png (1520x1120) | https://lh3.googleusercontent.com/u0VJN5pHU9axp_Li5xXMSIaRoR5DBhqQxICZ9cZL4d30f503SUmtIYyOM_jCXyr3iqME98I5LahzNLGzzAHh2X5uAkiMw0C_Q8-D=w2128-v0 | Material Design 2 (Google), Imagery: informational imagery in an empty state, from m2.material.io/design/communication/imagery.html | 2026-10-30 | yes, design only: the spec's own figure, one phone screen with an empty state (illustration, "Get started", body, one button) on a grey canvas, downloaded as the image file |

Tried and not used: Gestalt's Image docs (gestalt.pinterest.systems/web/image) render their
placeholder demos blank to a headless browser; M2 imagery's square do/don't figures are 720-751 px,
under the 1000 px floor; polaris.shopify.com/design/imagery now redirects to shopify.dev with no
figures; ibm.com/design/language/photography is gone; GitLab Pajamas' illustration figures are
281 px SVG thumbnails.

## What the real data says (measured 2026-10-31, local DB and API)

- An item has **one** photo, `Item.imageUrl` (nullable), uploaded as sent: jpg, png or webp, any
  size, any aspect (`server/src/utils/upload.ts` never resizes). Served relative, `/media/items/...`.
- **217 of 224 local items have no photo**, and the 7 that do are 1 x 1 px seed pixels. So the
  no-photo state is the *common* case, not an edge case, and there are no real photos to design on:
  the harness uses photo-like fixtures we generate ourselves (`qa/fixtures/imagery/make_photos.py`),
  never a downloaded photo (README: licensing).
- Categories in use: `Clothing`, `Accessories`, `Shoes`, `Tech` (`client/shop/lib/unithrift-mocks.ts`).
- The kiosk takes its own photos on drop-off (`CameraCapture`, USB cameras, 4:3 landscape).

## What we take

- ref-01 (M2 aspect ratios): **a small fixed set of frame ratios, chosen from a standard list,
  each with one job**, and the photo fills its frame instead of the frame following the photo.
  Ours, all from ref-01's list: **3:4** for an item's photo (cards and the item page: phone cameras
  shoot 3:4 portrait natively, so a seller's photo is cropped least, and clothing hangs tall),
  **1:1** for thumbnails in rows (orders, receipts, wallet lines), **4:3** for the kiosk's own
  drop-off photo (the USB cameras' native ratio, so it is never cropped).
- ref-02 (Wolt BlurHash): **the frame is there before the photo**: the placeholder holds the exact
  final box (no layout shift), carries a colour rather than a grey hole, and the photo arrives by
  fading in over it, not by popping. Ours: the frame is drawn at its ratio from the first paint on
  warm `paper-3`, the photo fades in over 240 ms on `load` (instant under reduced motion and QA mode).
- ref-03 (Atlassian spots): **spot illustrations are flat, few-colour, and their colour says what
  they are for**: "clarify state" is grey only, "encourage action" adds one accent on the thing to
  act on, "celebrate" uses full colour plus burst lines; overlapping shapes darken where they cross.
  Ours: three registers, `clarify` (paper inks only: empty, nothing found, offline), `encourage`
  (plus marigold on the object to act on), `celebrate` (marigold and positive green, burst lines);
  overlaps by `multiply`.
- ref-04 (M2 empty state): **the composition**: one spot illustration above a short heading, one
  or two lines of body, one action, centred in the column; the illustration is never wider than
  the text. Ours: spot, `type-title-3`, `type-body-sm` in `paper-11` at most 36ch, one action.

## What we deliberately do not take

- ref-01: 16:9, 3:2 and 2:3 (no image in the shop needs them; a banner later picks its own).
  M2's pink outlines.
- ref-02: **the per-image BlurHash itself.** It needs a hash stored per photo (a new nullable
  column, computed at upload). With 97 % of items photo-less and every photo served from the same
  machine, a warm plate plus a fade covers it; if photos load slowly over the tunnel once real ones
  exist, `shop/components/item-card` may add it as an additive field. Wolt's cool grey plate.
- ref-03: Atlassian's people figures (the mascot is its own item, `shop/sprites/mascot`), its blue
  and purple, "inspire next steps" as a separate register (folded into `encourage`).
- ref-04: M2's purple dog, gradients inside the illustration, the tinted page behind the empty
  state, all-caps button text.
- **No filter, grade or vintage overlay on a seller's photo, ever.** The "vintage paper" feel is
  in the frame, the mat and the illustrations, never in the photo: a buyer judges an item's
  condition by it (the same honesty as G5's "Photographed on drop-off", not "Verified").
- **No stock photo or drawing standing in for a real item.** An item without a photo says so.
- No hover zoom on photos (the scrapped cards had `hover:scale-105`); hover belongs to the card.

## The tokens and rules to build (shop only, new names only; `--aspect-*` and `--spacing-spot-*` checked free)

`packages/design-system/themes/shop-imagery.css`:

| Token | Value | Use |
|---|---|---|
| `--aspect-item` (`aspect-item`) | 3 / 4 | item photo in cards and on the item page |
| `--aspect-thumb` (`aspect-thumb`) | 1 / 1 | thumbnails in rows |
| `--aspect-capture` (`aspect-capture`) | 4 / 3 | the kiosk's drop-off photo |
| `--spacing-spot-sm` / `-md` / `-lg` | 112 / 160 / 224 px | spot illustration sizes |

**Item photo** (`client/shop/components/imagery/item-photo.tsx`, `ItemPhoto`):

- the frame has its ratio from the first paint, `paper-3`, `overflow: hidden`, radius from the
  caller (default `rounded-card`, `rounded-control` for a thumb);
- `fit="cover"` (cards, thumbs: centred crop) or `fit="contain"` (the item page: the whole photo
  on the `paper-3` mat, so nothing of the item is cut off);
- a 1 px inset hairline in `paper-12` at 10 % over the photo (`.photo-hairline::after`), so a white
  product shot keeps its edge on white or beige paper; pointer-events none;
- states: `loading` (plate, `aria-busy`), `loaded` (fades in 240 ms ease-out), `none` (no photo),
  `broken` (the URL failed: the `<img>` is removed, never a browser broken-image icon);
- `none` and `broken`: the category glyph (`Clothing` TShirt, `Shoes` Sneaker, `Tech` DeviceMobile,
  `Accessories` Backpack, anything else Tag) in duotone at `icon-xl`, `paper-11`, and the caption
  "No photo yet" / "Photo unavailable" in `type-caption`; in a thumb, the glyph only at `icon-md`,
  the caption moves to the accessible name;
- alt text is the item's title; the `none`/`broken` plate has `role="img"` and an `aria-label`
  like "Denim jacket, no photo yet".

**Drop-off print** (`CapturePrint`): the kiosk's own photo, presented as a photo print so it reads
as taken by the locker, not by the seller: 4:3, a `paper-1` mat (8 px, 32 px at the bottom), the
caption in the bottom margin (Camera `icon-xs` bold, "Photographed on drop-off", the date in
`tnum`), `shadow-raised`. Never "Verified".

**Spot illustrations** (`Spot`, the style; the full art set is `shop/sprites/empty-state-art`):

- inline SVG on a 160 x 160 canvas, decorative (`aria-hidden`); the heading beside it carries the meaning;
- line: `paper-12`, 3 units (3 px at md), round caps and joins (the icons' family);
- fills: `paper-4` body, `paper-6` shade; accent `tag-9` (encourage, celebrate); `positive-9`
  (celebrate only); fills sit offset by (+4, +3) from the line, like a two-colour print slightly
  out of register: the vintage-paper note;
- accent and celebrate inks `mix-blend-mode: multiply` so overlaps darken (ref-03);
- one specimen drawn here, a locker compartment in the three registers: empty (clarify), the open
  door in marigold (encourage), the door open with a parcel and burst lines (celebrate).

## Our states to design

Token layer plus three small pieces, so the harness `/harness/theming/imagery` shows: the three
ratios with their jobs (as ref-01); `ItemPhoto` in `loading`, `loaded`, `none`, `broken`, at card
and thumb size, in `cover` and `contain`, over the fixture photos (a well-lit 3:4 shot, a 4:3
landscape, a white product on white, a 9:16 phone screenshot); the hairline on and off over the
white product; the fallback glyph for every category; the drop-off print; the spot specimen in its
three registers at sm/md/lg; and an empty-state composition (as ref-04).

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

- **A real photo, end to end**: a works seller lists an item *with a photo* through the real API
  (`POST /api/items`, multipart `image`); `GET /api/items/:id` returns its `imageUrl`; the harness's
  live cell (`?item=<id>`) renders it in `ItemPhoto`: the image actually loads (naturalWidth equal
  to the fixture's), alt is the title, the frame is 3:4 (measured), `object-fit: cover`, computed
  `filter: none` on the photo (no treatment touches it).
- **A real item without a photo** (listed without `image`) renders the `none` plate with its
  category glyph and "No photo yet", and its accessible name.
- **Broken**: a URL that 404s ends in `broken`: no `<img>` left, "Photo unavailable" shown.
- **Loading -> loaded**: with the photo request held, the frame already has its final size
  (measured) and `aria-busy="true"`; released, it reaches `loaded` and the frame does not change
  size (no layout shift).
- `contain` shows the whole photo: the rendered image box fits inside the frame on both axes.
- Tokens compute: `--aspect-item` 3 / 4, `--aspect-thumb` 1 / 1, `--aspect-capture` 4 / 3,
  spot sizes 112 / 160 / 224 px, and the frames measure those ratios.
- The captions reach 4.5:1 on `paper-3`; the fallback glyph reaches 3:1 (measured in the browser).
- Spot inks: `clarify` uses no marigold or green (every fill computed from paper inks only);
  `celebrate` uses both; line stroke 3 at md, round caps.
- Reduced motion: the photo appears without a transition.
- Additive: the scrapped shop suite passes. Shop-only: admin and kiosk do not define `--aspect-item`.

## Reference comparison

Read 2026-10-31, `review/side-by-side-ref-0N-*.png` at 1440x900 (390 and 768 captures beside them).

- **ref-01 M2 aspect ratios, matches the method.** "Frames" draws our three ratios as outlined
  frames with their labels, as M2's figure does, and every photo of every shape (3:4, 4:3, 1:1,
  9:16) sits in the same 3:4 frame (measured in the works spec). Differs on purpose: three ratios
  instead of six, marigold on paper instead of pink on grey, and each frame captioned with its job.
- **ref-02 Wolt BlurHash, matches the intent, not the technique.** The loading cell holds the
  exact final frame on warm paper (measured: no size change when the photo arrives) and the photo
  fades in. It is a flat plate, not a per-image colour blur: that needs a stored hash (NOTES above).
  It is closer to Wolt's "Turn this..." than its "Into this!", and that is the honest gap.
- **ref-03 Atlassian spots, matches the system.** Clarify is paper inks only, encourage adds one
  marigold object (the door), celebrate adds green and burst lines like the trophy's; flat fills,
  no gradients; the works spec reads every fill to prove the registers. Differs on purpose: our
  spots carry an ink outline with round caps (the icons' family) where Atlassian's are outline-free
  shapes, and the fills sit out of register for the paper-print note.
- **ref-04 M2 empty state, matches.** Spot above a short heading, two lines of muted body, one
  action, centred and no wider than the text. Not taken: the purple, the tinted page, the caps.
- Honest weak spots: at spot-sm the out-of-register offset (2.8 px) reads more as a blur than a
  print; spots below md should rarely be used. The specimen is one drawing; whether the style
  carries a whole set is proven by `shop/sprites/empty-state-art`, not here.
