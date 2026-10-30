# shop/elements/select

Select / dropdown

Status: 5 references saved, each opened and checked: design only, no page around it.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-govuk-select-default.png (1920x450) | https://design-system.service.gov.uk/components/select/default/index.html | GOV.UK Design System (Government Digital Service), Select: default example | 2026-10-30 | yes, design only: the example page's body, which holds only the example: "Sort by" above a closed select reading "Recently updated" with its chevron; white margin, no site chrome |
| ref-02-govuk-select-error.png (1920x675) | https://design-system.service.gov.uk/components/select/error/index.html | GOV.UK Design System (Government Digital Service), Select: error example | 2026-10-30 | yes, design only: the example page's body: label, hint, the bold red error "Select a location", the red-bordered select, the error bar on the left; no site chrome |
| ref-03-chrome-customizable-select-triggers.png (1418x788) | https://developer.chrome.com/blog/a-customizable-select/select-examples.png | Chrome for Developers (Google), Adam Argyle, 'A customizable select' blog: select-examples figure | 2026-10-30 | yes, design only: the blog's own figure, downloaded as the image file: four styled select buttons (a status dot, an avatar, a label inside, plain) on a pale canvas, nothing else |
| ref-04-shadcn-select-open.png (1065x1120) | https://ui.shadcn.com/view/new-york-v4/select-demo | shadcn/ui (shadcn), Select demo (new-york-v4 view page), opened | 2026-10-30 | yes, design only: the view page renders the component alone; crop is the trigger plus its open list (item-aligned over the trigger), the first row highlighted, scroll-up arrow, card shadow; white around it |
| ref-05-radix-select-open-popper.png (1057x1092) | https://www.radix-ui.com/themes/docs/components/select | Radix Themes (WorkOS), Select docs: Position example (popper), opened | 2026-10-30 | yes, design only: the docs' live example box with its code block, pager and the rest of the page hidden (`--hide`), clipped to the trigger and its open list below it: "Apple" checked and highlighted, "Orange"; only the example box's own border behind it |

Tried and not used: a first Radix crop whose code block showed through around the open list, and a
second whose docs pager ("Previous", "Segmented Control") showed under it; both deleted. Chrome's
`parser-render-example.png` (three browser windows with their tabs and toolbars around the demo).
`qa/scripts/capture-reference.ts` gained `--click` (open the list first) and `--with` (clip to the
trigger and its portalled list) for these captures.

## What the real app needs (measured 2026-10-31, the scrapped shop and the API)

- Five selects, every list short (3 to 6 options): category on sell (`Clothing`, `Accessories`,
  `Shoes`, `Tech`, a free string in the API, `max(100)`, 224 local items use exactly these four);
  condition on sell (the API's enum `NEW`, `LIKE_NEW`, `GOOD`, `FAIR`, shown as "Brand new",
  "Like new", "Good", "Fair"); cashout method on wallet (Prisma `CashoutMethod`: `GCASH`, `MAYA`,
  `BANK`); status filter on listings; browse sort (the API's `sortBy`: `newest`, `price_asc`,
  `price_desc`), today a row of pills.
- All are HeroUI `Select` today: a custom listbox in a portal, on a phone too, where the OS picker
  would be the better control.
- `GET /api/items?category=&sortBy=` filters and sorts browse (`itemService.browseItems`).

## Direction (Opus, 2026-10-31)

**A real `<select>`, not a custom listbox.** On a phone (most of the shop's use) the OS picker
is the right control: big targets, the wheel on iOS, the system sheet on Android, no portal to
position, nothing to trap focus. It submits with the form, `selectOption` drives it, every screen
reader knows it. Where the browser supports the customizable select (`appearance: base-select`,
Chromium 135+; Playwright's Chromium 151 does, probed 2026-10-31: styled, keyboard works, the
open list is in screenshots) the open list is drawn as a paper card; elsewhere (Safari, Firefox)
the closed field is still ours and the list is the OS's. No JavaScript listbox, no second
component system.

Out of scope here: the nav's account menu is a menu of actions, not a value; it is part of
`shop/components/nav`. Filtering a long list by typing (a combobox) has no use in the shop yet.

## What we take

- ref-01 (GOV.UK default): **a select is a field**: label above, the value on the left, a chevron
  on the right, the same box as a text input, so a form of inputs and selects reads as one column.
  From the same guidance: a select always has a real chosen value or a first "Choose…" option the
  form refuses, and the list is short.
- ref-02 (GOV.UK error): **the error sits between the label and the field, bold, in the danger
  colour, and the field's edge turns that colour**, exactly as our text field does (the shared
  `Field` shell). "Choose a category", not "Category is required".
- ref-03 (Chrome customizable triggers): **the closed select can carry a leading mark** that
  says what the value is (the status dot): ours is an optional leading icon (the cashout method's
  wallet, the sort's arrows); and a calm chevron on the right in the quieter ink.
- ref-04 (shadcn open): **the open list is a card**: a radius one step rounder than the field, a
  soft overlay shadow, a small inner padding, **rows with their own rounded highlight in a tint**
  (not a solid colour), at least the field's height so a thumb can hit them.
- ref-05 (Radix popper open): **the list opens below the field, its left edge on the field's,
  at least as wide**, with a gap of a few pixels, and **the chosen row is marked with a check**
  on the left, separate from the highlight, so "chosen" and "where the keyboard is" never look alike.

## What we deliberately do not take

- ref-01, ref-02: GOV.UK's square 2 px black box, its heavy type and the red bar down the form
  group (the same reasons as the text field: the border, colour and icon carry the error in a
  358 px column).
- ref-03: the avatar and the label inside the field (our label is always above); Chrome's solid
  triangle (ours is the `caret-down` from our icon set, line weight matching the type).
- ref-04: the list laid over the trigger (item-aligned) and its scroll arrows: our lists are 3 to
  6 rows and open below; shadcn's grey.
- ref-05: the solid blue highlight with white text (a blue that is not in the palette; ours is a
  `paper-4` tint with ink text, and the check, not the colour, says which is chosen); Radix's
  32 px trigger.
- A custom JavaScript listbox (HeroUI, Radix, Headless UI), a multi-select, type-to-filter.

## The element to build (shop only)

`client/shop/components/select/select.tsx`, using the text field's `Field` shell (now exported):

| Export | What | Notes |
|---|---|---|
| `Select` | `<select>` in a field box | `options: { value, label }[]`, `placeholder` (a first empty "Choose…" option, disabled and hidden from the list once a value is chosen), `size`, `icon`, plus every `<select>` attribute |

| Part | Value |
|---|---|
| Height | `sm` 36 / `md` 44 / `lg` 52, the text field's and the button's |
| Box | the text field's: `paper-1`, 1 px `paper-8`, `rounded-control`; hover `paper-10`; focus 2 px `paper-12` edge + the 2 px ink ring at 2 px offset; error 2 px `critical-9`; disabled `paper-3` / `paper-6` / `paper-9` |
| Value | `type-body` `paper-12`; the placeholder option `paper-10` (`:has(option[value=""]:checked)`) |
| Chevron | `caret-down` from the icon set, `paper-11`, drawn in the field (not the browser's arrow) |
| List (customizable select only) | `paper-1` card, 1 px `paper-6`, `rounded-card`, `shadow-overlay`, 4 px padding, 4 px below the field, at least the field's width |
| Row | min-height 40 px (44 at `lg`), `rounded-tight`, `type-body` ink; highlight (hover, keyboard) `paper-4`; the chosen row has a check on the left and weight 600; disabled row `paper-9` |

Motion: the box's border and shadow 120 ms, as the text field; the list fades and drops 4 px in
120 ms where `@starting-style` is supported, nothing under reduced motion. The chevron does not
spin: the list's position already says it is open.

## Our states to design

- At sm / md / lg: placeholder, chosen value, hover, focus (keyboard), open (list showing, the
  chosen row checked, another row highlighted), error, disabled; with hint; optional; with a
  leading icon.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

- Clicking the label focuses the select; its accessible name is the label and its description the
  hint and error; `role=combobox`, the value is announced.
- Heights 36 / 44 / 52 equal the text field's and the button's at each size.
- Contrast in the browser: label, value, hint, error, rows at least 4.5:1; the border 3:1.
- Keyboard: Tab focuses it with the ring; Space or Enter opens the list, arrows move, Enter
  chooses and closes, Escape closes and keeps the old value; focus returns to the field.
- Mouse: a click opens it, a click on a row chooses it, the field then reads the row's label.
- A required select left on its placeholder blocks the form and the field shows its error.
- **The real ones, against the local API and DB:**
  1. A sell cell posting `POST /api/items` with the chosen category and condition: the row in
     `items` has exactly the chosen `category` and the condition's enum value (`LIKE_NEW`, not
     "Like new"); the throwaway seller and item are deleted after.
  2. A browse cell: choosing sort "Price: low to high" calls `GET /api/items?sortBy=price_asc` and
     the prices it shows are ascending and equal the DB's first page in that order; choosing a
     category shows the API's `total`, equal to the DB's ACTIVE count in that category.
