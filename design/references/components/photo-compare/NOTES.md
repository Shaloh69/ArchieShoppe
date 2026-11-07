# components/photo-compare

Drop-off vs return photo comparison

Status: 2 references saved and checked. Admin-only item (no shop equivalent), drawn in the template's style (CLAUDE.md §1 rule 2a).

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-img-comparison-slider.png (2592x980) | https://img-comparison-slider.sneas.io/ | img-comparison-slider web component (Dimah Snisarenko), demo | 2026-11-07 | yes, design only: the component alone, one frame at the demo's own size, the "A" image on the left and the blurred "B" on the right of a single vertical divider with a small left/right chevron handle; no site header, nav, docs text or page around it |
| ref-02-github-image-diff-2up.png (1874x1172) | https://docs.github.com/assets/cb-352008/images/help/repository/images-2up-view.png | GitHub, image diff 2-up view (GitHub Docs product screenshot) | 2026-11-07 | yes, design only: GitHub's image-diff box alone (the docs' product screenshot, original PNG): a file header (BIN, the path, View), the old image outlined red on the left and the new one outlined green on the right on a grey ground, "W: 533px \| H: 533px" under each, and a 2-up / Swipe / Onion Skin switch at the foot; no page chrome |

## What the real app has

- `GET /api/refunds/:id/review` (E1.2, docs/decisions/return-review.md): `dropOffPhoto {id, url, createdAt}` (the item's
  PLACEMENT capture, the one the comparison used), `returnPhotos [{id, url, createdAt, comparison}]`, `comparison` (the vision
  service's VerificationResponse stored on the refund: `decision` APPROVED / PENDING / RETRY / REJECTED, `confidence` 0-100,
  `message`). Any of the three may be missing: a return with no photo, an item dropped off before the cameras worked, the vision
  service down.

## What we take

- ref-02 (GitHub 2-up): **two frames side by side on a quiet ground, the earlier one on the left, each with a caption under
  it, and a switch between views at the foot.** Ours: "Dropped off" (left) and "Returned" (right), each frame the template's
  photo plate (theming/imagery: aspect-capture, photo-hairline), the date and time under each instead of pixel sizes; the
  switch is the template's SegmentedControl (components/tabs-segmented) with "Side by side" and "Slider".
- ref-01 (img-comparison-slider): **one frame, the two photos stacked, a single vertical divider with a handle that drags
  (and moves with the arrow keys) to reveal one over the other.** Ours: the same divider, a round handle in paper-12 with two
  chevrons, role="slider" with aria-valuenow, arrows move 5 %, Home/End to the edges.
- The comparison verdict above the frames, in words and the palette's tones: APPROVED "Looks like the same item" (positive),
  PENDING "Unsure: check by eye" (caution), REJECTED "Looks different" (critical), RETRY "Photo unusable" (caution), with the
  confidence as a whole percent and the service's message.

## What we deliberately do not take

- ref-02: red and green outlines on the frames (here red/green would read as a verdict on each photo, which they are not: the
  verdict is one line for the pair), the file header and "View" button, the pixel sizes, the Onion Skin mode (two photos from
  different moments rarely line up; side by side and the slider cover it).
- ref-01: its full-bleed hero size and yellow artwork; the handle's bare chevrons without a disc (too faint on a photo).
- Never "Verified": the vision score is advice to the admin, who decides (G5).

## Our states to design

- Both photos with a comparison (each verdict tone); both photos, no comparison ("No automatic comparison: check by eye");
  no return photo ("Returned without a photo" when the return was marked, otherwise "Not returned yet"); no drop-off photo;
  neither; a photo URL that fails to load (the plate's broken state); several return photos (a row of thumbnails under the
  Returned frame picks which one is compared).
- Modes: side by side (stacks to one column under 768 px), slider (divider at 50 %, dragged, keyboard-moved).
- Focus-visible on the switch, the handle and the thumbnails; reduced motion: no transition on the divider.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

- Harness `/harness/components/photo-compare` shows every state; the works spec switches modes, drags the handle and moves it
  with the keyboard (aria-valuenow changes, the top photo's clip follows), picks another return thumbnail.
- On the page (pages/admin-refund-id): the real drop-off and return captures from the local API render (image naturalWidth > 0).

## Reference comparison

Read 2026-11-08 (`review/side-by-side-ref-01-img-comparison-slider.png`, `review/side-by-side-ref-02-github-image-diff-2up.png`).

- **ref-02 (GitHub 2-up), matches its intent:** the earlier photo on the left and the later on the right on a quiet ground,
  equal frames, a caption under each, the view switch under the pair. Deliberately different: our frames are the template's
  capture prints (paper mat, raised shadow, 4:3) instead of red/green outlines, the captions carry who/when ("Dropped off",
  "Nov 4, 10:10 AM") instead of pixel sizes, and the switch is the template's segmented control with two modes, not three.
- **ref-01 (img-comparison-slider), matches its intent:** one frame, the two photos stacked, a thin vertical divider with a
  chevron handle at 50 % that drags and moves with the keyboard. Deliberately different: the handle is a 44 px paper-12 disc
  (the bare chevrons vanish on a photo), each side is labelled ("Dropped off" / "Returned") because the admin must know which
  is which, and the frame keeps the capture print's 4:3 instead of a hero banner.
- Ours adds what neither has: the one-line verdict above the pair, toned and worded (never "Verified"), the missing and broken
  photo states, and the return-photo thumbnails.
