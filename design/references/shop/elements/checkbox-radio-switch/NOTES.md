# shop/elements/checkbox-radio-switch

Checkbox, radio, switch

Status: 5 references saved, each opened and checked: design only, no page around it.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-govuk-radios-hint.png (1920x1044) | https://design-system.service.gov.uk/components/radios/hint/index.html | GOV.UK Design System (Government Digital Service), Radios: hint example | 2026-10-30 | yes, design only: the example page's body: the question as a heading legend, its hint, two large empty radios each with a label and a hint under it; white margin, no site chrome |
| ref-02-govuk-checkboxes-error.png (1920x1116) | https://design-system.service.gov.uk/components/checkboxes/error/index.html | GOV.UK Design System (Government Digital Service), Checkboxes: error example | 2026-10-30 | yes, design only: the example page's body: legend, hint, the bold red error, three large empty checkboxes (one with an item hint), the error bar on the left; no site chrome |
| ref-03-radix-radio-cards.png (2190x300) | https://www.radix-ui.com/themes/docs/components/radio-cards | Radix Themes (WorkOS), RadioCards docs: opening example | 2026-10-30 | yes, design only: the docs' live example box alone: three cards (8-, 6-, 4-core CPU with RAM under each), the first checked with a heavier blue edge; only the box's own border around them |
| ref-04-radix-switch-alignment.png (2190x378) | https://www.radix-ui.com/themes/docs/components/switch | Radix Themes (WorkOS), Switch docs: Alignment example | 2026-10-30 | yes, design only: the docs' live example box alone: three switches, on, at three sizes, each with "Sync settings" beside it; only the box's own border |
| ref-05-shadcn-checkbox-demo.png (1440x636) | https://ui.shadcn.com/view/new-york-v4/checkbox-demo | shadcn/ui (shadcn), Checkbox demo (new-york-v4 view page) | 2026-10-30 | yes, design only: the view page renders the demo alone, cropped to its column: unchecked, checked with a description, disabled, and a whole row as a checked card in a tint; nothing else |

## What the real app needs (measured 2026-10-31, the scrapped shop and the API)

- The scrapped shop has no checkbox, radio or switch element at all. Where it chose one of a few
  things it hand-built a `role="radiogroup"` of cards (register's "I want to…" buyer / seller) or a
  list of plan cards with its own state (sell's subscription plan).
- Register: `role` is the API's `z.enum(['BUYER', 'SELLER'])` (`authService.registerSchema`).
- Sell: five locker plans from `GET /api/lockers/plans` (1 Week ₱149, 2 Weeks ₱279, 1 Month ₱549
  `highlight: true`, 2 Months ₱999, 3 Months ₱1,399); the chosen id goes to `POST /api/items` as
  `subscriptionPlanId`, the row keeps it with `subscriptionEndsAt`, and the plan's price leaves the
  seller's wallet in the same transaction (`itemService.createItem`).
- No user boolean exists to back a "setting" switch (the schema's booleans are `isVerified`, a
  plan's `highlight` and a kiosk slide's `active`, none the shop's user sets). The shop's real on/off
  views: My listings (`GET /api/items/my/listings` returns every status, REMOVED included) and the
  browse filters (`condition` is one of the four enum values per request).

## What we take

- ref-01 (GOV.UK radios with hint): **a group is a fieldset whose legend is the question**, the hint
  under it, then the options in a column; **each option is a large control with its label beside it
  and its own hint under the label, and the whole row is the target**. Radios for one choice of a few
  that the person should see all of at once.
- ref-02 (GOV.UK checkboxes, error): **the group's error sits between the legend (and hint) and the
  options, bold, in the danger colour**, the same place as every field's error; **square boxes for
  "any of these", round ones for "one of these"**, so shape alone says which.
- ref-03 (Radix RadioCards): **a radio can be a card** carrying a title and a quieter line under it,
  side by side, **checked by a heavier edge**: ours for the locker plan (name, days, price) and the
  register role, where each choice needs a sentence.
- ref-04 (Radix switch alignment): **a switch is a pill track with a round thumb, the label beside
  it at the size of the text**, for something that takes effect at once, without a submit.
- ref-05 (shadcn checkbox): **checked is a solid fill with a light check**, a description under the
  label in the quieter ink, a disabled row faded, and **a whole row can be a card that tints when
  checked**.

## What we deliberately do not take

- ref-01, ref-02: GOV.UK's 40 px controls and heavy black edges (ours are 20 px in a 44 px row: the
  row is the target, not the box); the heading-size legend (ours is the field label's size, as every
  field); the red bar down the group.
- ref-03: Radix's blue edge as the only sign of the checked card: ours adds the radio itself in
  the card's corner, so the choice is not carried by colour or weight alone (WCAG 1.4.1); the
  three-across row at phone width (ours stack in one column under 640 px).
- ref-04: three switch sizes (one size here, the shop has no dense settings list); blue; the switch
  for anything that waits for a submit (that is a checkbox).
- ref-05: shadcn's blue tint for the checked card and its 16 px box; "Accept terms and conditions"
  (the shop has no terms step; we do not invent one).
- Marigold for checked: the palette keeps marigold for tags, never for a control's state (palette
  record); checked is ink, the button's primary.

## The element to build (shop only)

`client/shop/components/choice/` (one file per control, one look):

| Export | What | Notes |
|---|---|---|
| `Checkbox` | `<input type="checkbox">` + label + optional hint | `indeterminate` prop (shown as a dash, `aria-checked="mixed"` by the browser) |
| `CheckboxGroup` | `<fieldset>` + `<legend>` + hint + error + its checkboxes | error between legend and options; every box `aria-describedby` the error |
| `RadioGroup` | `<fieldset>` of `<input type="radio">` sharing a `name` | `options: { value, label, hint?, meta?, tag? }[]`, `variant: "list" | "cards"`; arrow keys by the browser |
| `Switch` | `<input type="checkbox" role="switch">` + label | takes effect on change; `aria-checked` by the browser from `checked` |

| Part | Value |
|---|---|
| Row | min-height 44 px, the label is the target (`<label>` wraps), 12 px between control and text, `type-body` ink; hint `type-body-sm` `paper-11` |
| Checkbox | 20 px, `rounded-tight` 4 px, 2 px `paper-10` edge on `paper-1`; checked `paper-12` fill with a `paper-1` bold check; indeterminate the same fill with a dash |
| Radio | 20 px circle, 2 px `paper-10` edge; checked a 2 px `paper-12` edge and a 10 px `paper-12` dot |
| Card (radio `cards`) | `rounded-control` 10 px, 1 px `paper-8` edge, `paper-1`, 12 px 16 px padding, the radio in the top-right corner; checked a 2 px `paper-12` edge (inset shadow, nothing moves) and `paper-2` ground; title `type-body` 600, meta `type-body-sm` `paper-11`, the price `tnum`; `tag` (a plan's `highlight`) a small marigold `tag-4` label |
| Switch | track 40 x 24 px, `rounded-pill`; off `paper-5` with a 1 px `paper-10` edge, thumb 18 px `paper-1` with `shadow-raised`; on `paper-12` track, thumb moved 16 px; the label beside it |
| Hover | the control's edge `paper-12` (the row is the target, so the whole row's hover moves the edge) |
| Focus | the button's 2 px ink ring at 2 px offset around the control (a card rings the card) |
| Error | the group's message between legend and options; every box's edge `critical-9` |
| Disabled | `paper-3` control, `paper-6` edge, label `paper-9`, no hover |

Motion: the check and dot fade in 120 ms; the switch's thumb slides 120 ms; nothing under reduced
motion or the QA freeze.

## Our states to design

- Checkbox: unchecked, checked, indeterminate, with hint, disabled (both), error group; hover,
  focus-visible, active.
- Radio list: none chosen, one chosen, with hints, disabled option, error group.
- Radio cards: the five real plans with one chosen and the `highlight` tag; the two register roles;
  at 390 stacked.
- Switch: off, on, disabled off and on; hover, focus-visible, active.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

- Each group is a `group` (fieldset) named by its legend; each control is named by its label and
  described by its hint and the group's error.
- Clicking anywhere on a row (or card) toggles or chooses; the row is at least 44 px tall.
- Keyboard: Tab enters a radio group once (on the chosen radio, or the first), arrows move and
  choose, Tab leaves; Space toggles a checkbox and a switch; the ring shows on keyboard focus.
- Indeterminate reads as mixed; a switch reads as a switch with its on / off state.
- Contrast in the browser: the control's edge at least 3:1 on paper-1 and paper-2, the label and
  hint at least 4.5:1, the check on its fill at least 4.5:1.
- **The real ones, against the local API and DB:**
  1. Register as a seller: the role radio group set to "Sell" (by arrow keys) posts
     `POST /api/auth/register`, and the `users` row has `role = SELLER`. Throwaway deleted.
  2. List with a plan: the plan cards set to "2 Weeks" post `POST /api/items`; the row's
     `subscriptionPlanId` is that plan's id, `subscriptionEndsAt` is 14 days on, and the seller's
     wallet balance is exactly ₱279 lower (`GET /api/wallet/balance` before and after).
  3. A condition filter: checking "Like new" and "Good" shows a total equal to the DB's count of
     ACTIVE items in those two conditions (one `GET /api/items?condition=` per box, summed).
  4. "Show removed listings": a seller with one ACTIVE and one REMOVED listing sees 1 row with the
     switch off and 2 with it on, equal to the DB's rows for that seller.

## Reference comparison (review/side-by-side-*.png, read 2026-10-31)

- ref-01 (GOV.UK radios with hint): **matches its intent.** The group is a fieldset whose legend is
  the question, its hint under it, the options in a column, each with its own hint under its label,
  and the whole row is the target (measured 44 px or more, clicked by its text in the works spec).
  **Differs on purpose:** 20 px controls with a 2 px `paper-10` edge rather than GOV.UK's 40 px
  black rings; the legend at the field-label size, not a heading.
- ref-02 (GOV.UK checkboxes, error): **matches.** Square boxes for "any of these"; the group's
  error sits between the hint and the options, bold, in the danger colour, read as "Error: …" in
  every box's description; the boxes' edges turn brick. **Differs:** no red bar down the group; a
  disabled option keeps its quiet edge in an error group (it cannot be the fix).
- ref-03 (Radix RadioCards): **matches.** Choices that need a sentence are cards side by side with a
  title and a quieter line, the checked one with a heavier edge: the five real plans (days, price,
  the API's `highlight` as "Recommended") and buy / sell. **Differs:** ink, not blue; the radio
  itself sits in each card's corner so the choice is never carried by edge weight alone; the card
  takes `paper-2` when checked; under 640 px the cards stack (current-390x844.png).
- ref-04 (Radix switch): **matches.** A pill track with a round thumb and the label beside it, for
  something that takes effect at once ("Show removed listings" filters the seller's real listings
  without a submit). **Differs:** one size; ink track on, `paper-5` off with a `paper-10` edge.
- ref-05 (shadcn checkbox): **matches.** Checked is a solid fill with a light check, a description
  under the label in the quieter ink, disabled rows faded. **Differs:** ink, not black or blue; a
  20 px box; no "accept terms" (the shop has no such step); the tinted whole-row card is our radio
  card, not a checkbox variant.

## Findings while building (2026-10-31)

- `choice.css` first sat outside any cascade layer, so its `position: relative` beat Tailwind's
  `absolute` on the card's corner radio (utilities are layered). It now lives in
  `@layer components`, where a utility on the element wins, as intended.
- Keyboard focus enters a radio group on its checked radio (or the first, if none): the visual
  states capture each group's checked radio.
- An error-group rule outranked the disabled look (specificity): fixed with `:not(:disabled)`. The
  change was under the 0.5 % tolerance, so the new baselines were force-rewritten and the crop read.
- Every live lookup in the works spec is scoped to its live cell: the harness shows the same
  legends and labels again further down.
