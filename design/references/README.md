# design/references: what every new piece of UI is built from

Owner ruling, 2026-10-30: the existing design is scrapped. Every page, component, element,
sprite, loading screen, animation and the theme itself is redesigned from references kept
here. This file is the rule for what counts as a reference; `CLAUDE.md` §1.1 makes it
binding, and `INDEX.md` lists every item that needs references and its status.

The previous `design/templates/` folder was deleted the same day: it held screenshots of
Dribbble *search result* pages, thumbnail grids of other people's work, which cannot be
built from. Nothing like that goes in here.

## Layout

**One overall template, one flat tree (owner, 2026-11-04, supersedes the per-app sets of
2026-10-30).** There is no `shop/`, `kiosk/` or `admin/` folder: the shop's items are the template
for the whole system, and the kiosk and the new admin pages use its tokens, elements and
components. An item with no shop equivalent (a keypad, a photo comparison) sits in the same kind
folder and names its app in `gate.json` (`"app": "kiosk"`). A page carries its app as a prefix.
An item built from already-gated template items says so in `gate.json`
(`"reuses": ["components/modal"]`) and needs no reference images of its own. Record:
`docs/decisions/one-template-shop-kiosk-revamp.md`.

```
design/references/
  README.md                   this file
  INDEX.md                    every item, status (Refs / Built / Works / Gated), work order
  theming/<topic>/            palette, typography, spacing-radius-shadow, iconography, imagery
  elements/<name>/            button, text-input, status-pill, code-display, ...    (kiosk-only: qr-code)
  components/<name>/          nav, modal, toast, form-layout, state-block, ...
                              (kiosk-only: keypad, screen-header, overlay, camera-capture,
                               locker-unlock, idle-prompt; admin-only: event-timeline,
                               photo-compare, alert-feed)
  sprites/<name>/             mascot, icon-set, empty-state art, ...    (kiosk-only: attract-art, instruction-art)
  loading/<name>/             boot loader, page loading, skeletons, ...
  motion/<name>/              page transitions, top-up success, ...     (kiosk-only: unlock and capture countdowns, ...)
  pages/<app>-<route>/        one folder per page, the app as the prefix: shop-home, kiosk-welcome,
                              admin-orders; [id] routes as item-id, / as home
```

An item that exists in the shop is never repeated for the kiosk or admin: they use the shop's, at
their own scale. `INDEX.md` marks such rows **—** and says what covers them.

Folder names are kebab-case; a route's folder is its path with `/` as `-` (kiosk
`/buy/item/[id]` -> `pages/kiosk-buy-item-id/`, shop `/` -> `pages/shop-home/`).

## What goes in an item's folder

```
pages/shop-browse/
  ref-01-<short-source>.png     a reference image (see "What counts" below)
  ref-02-<short-source>.png     at least two, so no single design gets copied whole
  ref-03-....mp4|.gif|frames/   motion: a video, a GIF, or a numbered frame strip
  NOTES.md                      required, see below
  review/                       filled in when the item is built: side-by-sides, see CLAUDE.md §1.2
```

`NOTES.md` per item, every time:

```
# <item>
| File | Source URL | Author / product | Captured | Checked |
| ref-01-... | https://... | ... | 2026-10-30 | yes, design only |

## What we take
- ref-01: the two-column layout, the 24 px gutter, the price-first card hierarchy
- ref-02: the filter chips and their selected state
## What we deliberately do not take
- ref-01: its dark theme, its brand colours
## Our states to design (from this app's real behaviour)
- loading, empty, error, populated; [component] hover, focus-visible, active, disabled
## Works check
- the real actions it must be proven to do, e.g. "Save -> appears on /saved, survives reload"
## Rebuilt, not restyled (existing pages only)
- Layout change from today's page, and the new content added; before/after captures in review/
```

## What counts as a reference

A reference is **one specific design, at full resolution, cropped to that design**:
- the image from a single Dribbble/Behance shot page (the shot itself, not the page around it);
- a screen of a real product or a published UI kit (Mobbin, a Figma Community file's frame,
  a design system's own docs page showing the component);
- for motion, a recording or a frame strip of the actual animation, with its timing noted.

It is **not**:
- a search results page, gallery, collection or "related shots" grid (that is what the
  deleted `design/templates/` held);
- a thumbnail, or anything under ~1000 px on its long side for a full page;
- our own current UI;
- a capture that shows the page AROUND the design: the site header or navigation, a search
  bar, sidebars, cookie banners, comments, "more by this designer" or related-shots strips.

**Always check every reference by opening the image and looking at it** (owner, 2026-10-30:
"ALWAYS CHECK THE TEMPLATES if those Template Images ONLY SHOW THE IMAGE EXAMPLES, not the
Main Page like the earlier renditions"). `npm run ref` saves the file and writes its NOTES.md
row with `NOT YET` in the **Checked** column; after viewing it, set that cell to `yes, design
only` or delete the file and capture it again cropped tighter. `npm run gate` fails while any
reference is not checked.

Every item needs at least **two** references, and its `NOTES.md` must say what is taken
from each. The code that implements it names its folder in a comment
(`// Reference: design/references/pages/shop-browse/`).

## Licensing

References are study material for layout, hierarchy, spacing and motion. Do not copy
artwork, logos, photos or illustrations into the product; sprites and illustrations we ship
are our own (the mascot already is).
