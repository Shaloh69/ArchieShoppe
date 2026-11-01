# shop/components/tabs-segmented

Tabs, segmented controls

Status: 4 references saved and checked; built (`client/shop/components/tabs/`); works 6/6; 48 baselines read; GATED, gate PASS 9/9 (first run).

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-m3-primary-secondary-tabs.png (1352x600) | https://lh3.googleusercontent.com/idzlIeuy-TH2VM7D0-YvIt28GrEONuzYVwq1Ov4RBs_p3MNmu4Ji52Zx-_b5-AtLHAGyXOiXeTMrQtrkiTwGcyThOwwaKtQc8NbP-UNUpDG_=s0 | Material Design 3 (Google), Tabs guidelines: primary and secondary tabs | 2026-11-01 | yes, design only: M3 figure on its dotted canvas: primary tabs (short pill indicator under the label, label tinted) above secondary tabs (a full-width line under the chosen one), both on a hairline; the "1" "2" are the figure's own type markers |
| ref-02-m3-icon-tabs.png (1352x600) | https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Fm2k0hhto-1.png?alt=media | Material Design 3 (Google), Tabs guidelines: primary tabs with icons and labels | 2026-11-01 | yes, design only: M3 phone mock: three primary tabs with icon over label (Video chosen, tinted, short indicator) under an app bar, on a hairline |
| ref-03-m3-segmented-single-multi.png (1352x600) | https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Flw7mz9ev-3.png?alt=media | Material Design 3 (Google), Segmented buttons guidelines: single and multi-select | 2026-11-01 | yes, design only: M3 figure: a single-select segmented button (Small checked, tonal fill, check) and a multi-select one ($, $$ checked); outlined pill with dividers |
| ref-04-govuk-tabs.png (2760x732) | https://design-system.service.gov.uk/components/tabs/default/index.html | GOV.UK Design System, Tabs: default example | 2026-11-01 | yes, design only: GOV.UK tabs example cropped to .govuk-tabs: "Past day" open as a white tab joined to its bordered panel (heading and a table), the others grey underlined links |

Ruled out while choosing (2026-11-01): M3's Travelr screen (a browser window and a map around a
small segmented button), its 656 px tab figures (under 1000), its anatomy diagrams (callouts);
Apple HIG's segmented-control and tab-view images (stylised tinted thumbnails, or the whole macOS
Calendar window); eBay Playbook has no tabs or segmented page at the slugs tried. The scrapped HeroUI
tabs on /history and /wallet never count.

## What the real app needs (measured 2026-11-01: the code and the API)

- **Tabs** switch between panels of different content on one page:
  - Orders: Purchases / Sales, from `GET /api/orders/my/purchases` and `GET /api/orders/my/sales`
    (today /history, HeroUI Tabs, kept in React state only: a reload goes back to Purchases).
  - Wallet: Top up / Cash out (today HeroUI underlined Tabs).
  The chosen tab must survive a reload and a shared link: it lives in the URL (`?tab=sales`).
  A buyer-only account has no Sales tab (a buyer cannot sell).
- **Segmented control**: one setting with 2 to 4 values that changes how the same content is shown.
  Browse's view: Grid / List (shop/components/item-card already draws a tile and a row); also in the
  URL (`?view=list`).

## What we take

- ref-01 (M3 primary and secondary tabs): **labels in a row on a hairline, the chosen one marked by a
  bar under it.** Ours: the secondary style (a bar the tab's full width, 3 px, ink), equal widths on a
  phone, hugging their labels from 768; the chosen label ink and semibold, the others paper-11.
- ref-02 (M3 icon tabs): **a tab may carry an icon above or before its label, and a count.** Ours: an
  optional leading glyph from the icon map and a count badge after the label ("Sales 3").
- ref-04 (GOV.UK tabs): **the tab list is links to sections, and the open panel is joined to its tab
  and titled.** Ours: `role="tablist"` with `aria-controls`, the panel `role="tabpanel"` labelled by
  its tab; arrows move and select (automatic activation), Home / End; without JavaScript the URL's
  `?tab=` still opens the right panel (each tab is also a real link).
- ref-03 (M3 segmented button, single select): **an outlined pill split by dividers, the chosen
  segment filled with a check.** Ours: radios in a fieldset drawn as one pill (`radius-pill`, paper-8
  outline); the chosen segment paper-12 ink with a light check (as the chip), equal widths.

## What we deliberately do not take

- ref-01: M3's short pill indicator of primary tabs (one tab style is enough) and its lilac tint.
- ref-02: icons stacked over labels (a phone's bottom bar does that, shop/components/nav).
- ref-03: the multi-select row (a segmented control here is always one value; several values are
  chips), the tonal lilac fill.
- ref-04: GOV.UK's grey folder tabs and the bordered panel box (ours: a hairline under the row, no
  box), its stacked list of links on a phone (ours stay a row, scrolling sideways if they must).

## Our states to design

- Tabs: 2 and 3 tabs; with an icon; with a count; chosen, rest, hover, focus-visible, active,
  disabled; the row overflowing at 390 (scrolls sideways, the chosen tab scrolled into view).
- The panel: loading, empty ("No sales yet"), error with Try again, populated.
- Segmented: 2 and 3 segments; each segment's rest, hover, focus-visible, active, chosen, disabled.
- Widths: 390, 768, 1440.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On the harness's live cells, against the real API and DB, signed in as a throwaway seller who has
bought one item and sold one (two throwaway accounts, one listing each, one order each way):
1. **Tabs show the right list**: Purchases lists exactly `GET /api/orders/my/purchases`, Sales
   exactly `/my/sales` (order ids and amounts), each request made when its tab is opened.
2. **The URL keeps the tab**: choosing Sales writes `?tab=sales`; reload, back/forward and a fresh
   open show Sales.
3. **Keyboard**: Tab reaches the chosen tab only (roving tabindex); ArrowRight / Left / Home / End move
   and select; Tab then goes into the panel.
4. **A buyer-only account has no Sales tab**, and `?tab=sales` falls back to Purchases.
5. **The panel's failure**: an aborted request shows the error with Try again; Try again loads it.
6. **Segmented view**: Grid / List switches the real browse cards between tiles and rows, writes
   `?view=list`, survives a reload; arrows move the choice.

## Built (2026-11-01)

- `client/shop/components/tabs/tabs.tsx`: `Tabs` (each tab a link with `role="tab"`, roving tabindex,
  arrows / Home / End select and wrap, a modified click opens the link), `TabPanel`,
  `SegmentedControl` (radios in a fieldset, hidden under their labels), `useUrlParam` (one URL
  parameter limited to its values, pushState) and `urlWith`.
- Harness live cells: `?live=orders` (the signed-in account's purchases and sales; a buyer-only
  account gets one tab and `?tab=sales` falls back) and `?live=browse` (Grid / List on real cards).
- Works: two throwaway sellers each list one item and buy the other's. Dev React runs in Strict Mode
  (effects mount twice), so the spec asserts that Sales is never fetched before its tab opens and
  that opening it fetches it, not request counts. The live cell depends on `user?.id`, not the user
  object auth replaces after hydration.
- Visual states use a local helper: a rest tab and an unchecked radio are not in the Tab order (by
  design), so they have default, hover and active only.

## Reference comparison (2026-11-01, review/side-by-side-*.png, read)

- ref-01 (M3 primary/secondary tabs): matches the secondary style: labels on a hairline, the chosen
  one darker with a bar its full width; ours in ink, semibold, with counts. Differs: no primary
  short-pill style, no lilac.
- ref-02 (M3 icon tabs): a glyph may sit with the label (ours before it, in a row: icons over labels
  belong to the bottom bar). At 390 two tabs fill the width as M3's three do.
- ref-03 (M3 segmented, single select): the same outlined pill with dividers and a check on the chosen
  segment; ours fills it ink (the chip's look) instead of the lilac tint; no multi-select.
- ref-04 (GOV.UK tabs): the tab list is links and the panel is labelled by its tab, as here; ours has
  no folder tabs or panel box, a hairline instead, and stays a row on a phone (scrolling if needed).
