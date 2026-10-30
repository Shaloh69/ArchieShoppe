# shop/theming/typography

Type families, scale, weights

Status: 3 references saved, each opened and checked: design only, no page around it.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-govuk-responsive-type-scale.png (1620x826) | https://design-system.service.gov.uk/styles/type-scale/ | GOV.UK Design System (GDS), Type scale: Responsive behaviour, large screens | 2026-10-30 | yes, design only: the large-screen type-scale table alone |
| ref-02-bricolage-specimen-hero.png (2806x1352) | https://ateliertriay.github.io/bricolage/ | Bricolage Grotesque specimen, Mathieu Triay (Atelier Triay) | 2026-10-30 | yes, design only: the specimen hero; the site's floating nav buttons were in the first crop, so it was deleted and re-cropped with them hidden. The photo edge at the bottom is the hero's own collage |
| ref-03-figtree-tabular-figures.png (2880x504) | https://www.erikdkennedy.com/projects/figtree.html | Figtree specimen, Erik D. Kennedy | 2026-10-30 | yes, design only: the tabular-figures section; the first crop caught its scroll animation half-drawn and was deleted and re-taken with --settle. The rotated word at the right edge is the section's own title |

## What we take

- ref-01 (GOV.UK responsive type scale): the structure. A small named scale where every
  point has a stated use ("used by"), a font size AND a line height, and **two sizes per
  point: large screens and small screens** (GOV.UK switches at its 640 px tablet breakpoint;
  the small-screen table on the same page shrinks the big points, e.g. 48 -> 32, 36 -> 27,
  and keeps body at 16 and up). Ours switches at Tailwind's `md` (768 px). Line heights in
  px tied to each size, tight for headings (48/50), open for body (19/25).
- ref-02 (Bricolage Grotesque): the display face. A characterful grotesque with ink-trap
  "French attitude, British" heaviness that reads as a hand-set thrift-shop sign next to the
  marigold `tag` colour; variable `opsz` (12-96), `wght` (200-800) and `wdth` (75-100), so
  one family covers the hero, page titles and card titles. Taken: heavy weights (700-800)
  for display and titles, tight leading, the slightly condensed width at the largest size.
- ref-03 (Figtree): the UI and body face, and how numbers behave. A friendly, open
  geometric sans that stays clear at 12-16 px in forms and lists, and its **tabular
  figures**: every price, balance, fee and count in the shop is set with
  `font-variant-numeric: tabular-nums`, so columns of pesos line up (the ref's
  proportional -> monospace numbers comparison).

## What we deliberately do not take

- ref-01: GOV.UK's typeface (GDS Transport, theirs only), its 19 px body (ours is 16 px:
  denser product UI, still >= 16 so mobile browsers never zoom into form fields), and its
  80 px "exceptional" point.
- ref-02: the specimen's tan background and the collage photography (palette and imagery
  are their own items); the 75 % width extreme and the 200 weight (too thin for UI); never
  for body copy or anything under 18 px.
- ref-03: the specimen's dark navy theme and its dollar sign (the shop shows pesos, from
  the existing formatter); Figtree's 300 and 900 weights.
- The scrapped pairing (Fraunces display, Inter body, JetBrains Mono) is not reused.
- No third (mono) family here: the pickup/seller code's face and spacing (0/O, 1/I
  readability) are decided by `shop/elements/code-display` with its own references.

## The scale to build (small screens < 768 px / large screens >= 768 px; size / line height in px)

| Token | Use | Family, weight | Small | Large |
|---|---|---|---|---|
| `display` | Landing hero, empty-state headline (rare) | Bricolage 800 | 40/42 | 64/64 |
| `title-1` | Page title | Bricolage 800 | 32/36 | 44/48 |
| `title-2` | Section heading | Bricolage 700 | 26/30 | 32/36 |
| `title-3` | Card title, dialog title | Bricolage 700 | 21/26 | 24/30 |
| `title-4` | Small heading, list group label | Figtree 700 | 18/24 | 19/25 |
| `body-lg` | Lead paragraph, price on item detail | Figtree 400/600 | 18/27 | 19/29 |
| `body` | Body text, inputs, buttons | Figtree 400/500/600 | 16/24 | 16/24 |
| `body-sm` | Secondary text, labels, table cells | Figtree 400/500 | 14/20 | 14/20 |
| `caption` | Timestamps, meta, legal; never below 12 | Figtree 500 | 12/16 | 12/16 |

Families as tokens `--font-title` (Bricolage Grotesque) and `--font-text` (Figtree), loaded
through `next/font/google` (`Bricolage_Grotesque`, `Figtree`: both present in this Next's
font list, checked), additive beside the old fonts until the last old page is rebuilt.
Token names checked free in the scrapped layer (it has `--text-xs..5xl`, `--font-display`,
`--font-sans`, `--font-mono`; none of the names above).

## Our states to design

- Token layer: no interaction states. The harness `/harness/theming/typography` shows each
  token as a real sentence in its family and weight, with its size/line height printed,
  at 390, 768 and 1440 (so both the small and the large column are captured), a
  paragraph of body text, and a price column in tabular figures vs proportional.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

- Both families really load in the running shop (`document.fonts.check` for each, and the
  computed `font-family` of each sample resolves to it; no silent fallback to system-ui).
- At 390x844 every token's computed `font-size`/`line-height` equals the small column; at
  1440x900 the large column (768 too: large).
- No text token computes below 12 px; `body` (inputs) is >= 16 px at every viewport.
- Price samples compute `font-variant-numeric: tabular-nums`, and their digits measure the
  same advance width (a column of different prices lines up).
- Shop-only: admin and kiosk do not define `--font-title`; the old visual suite still passes.

## Reference comparison

Read 2026-10-30, `review/side-by-side-ref-0N-*.png` at 1440x900 (390 and 768 captures beside them).

- **ref-01 GOV.UK, matches the intent.** Same structure: a short named scale where each point
  has a use, a size AND a line height, tight on headings and open on body, and a second
  column for small screens (the harness at 390 shows the stepped-down sizes: display 40,
  title-1 32, against 64 and 44 at 1440). Differs on purpose: our own families, a 16 px body
  rather than 19, no 80 px point, nine points rather than their seven.
- **ref-02 Bricolage, matches the face, differs in weight and width.** The harness display and
  titles carry the same ink-trapped, slightly quirky grotesque letterforms (the `g`, `y`, `f`
  and `a` match) and read as a shop sign beside the marigold. Differs on purpose: the specimen
  is the 800 weight at the extreme condensed width and 200 px; ours stays at `wdth` 100 and
  64 px at most, so titles stay legible and narrow screens do not wrap every word. `opsz` is
  on, so the 64 px display is visibly tighter than the 21 px card title.
- **ref-03 Figtree, matches the intent, honestly subtle.** Body and UI text is Figtree at
  400 to 700 and the prices are set with `tabular-nums` (measured: `1111` and `8888` advance
  the same width under `tnum`, and differ by more than 1 px proportionally). Looking at the
  figures column, Figtree's proportional digits are already close to even, so the visible gain
  is small; the guarantee is that a column of prices cannot drift if the face is swapped.
  Differs on purpose: pesos not dollars, light theme not navy, no mono variant here.
- Nothing is kept from the scrapped trio (Fraunces, Inter, JetBrains Mono); they stay loaded
  only for the pages not rebuilt yet.
