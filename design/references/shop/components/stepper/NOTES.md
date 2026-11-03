# shop/components/stepper

Sell flow steps

Status: built (client/shop/components/stepper/, harness /harness/components/stepper); works 5/5, visual 18 baselines read; gate pending.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-carbon-progress-horizontal.png (2032x58) | https://react.carbondesignsystem.com/iframe.html?id=components-progressindicator--default&viewMode=story | Carbon Design System (IBM), Progress indicator: horizontal | 2026-11-04 | yes, design only: Carbon's progress indicator cropped by selector: a hairline rail with the finished part filled, five labelled steps, one glyph per state (complete: check in a ring; current: half-filled ring; incomplete: dashed ring; invalid: error mark; disabled: pale dashed ring), long labels truncated with an ellipsis |
| ref-02-uswds-step-indicator.png (1024x290) | https://designsystem.digital.gov/components/step-indicator/ | U.S. Web Design System (USWDS), Step indicator | 2026-11-04 | yes, design only: USWDS step indicator cropped by selector: five segment bars (done dark, current blue, to do grey) with their labels under them, the current one bold, and the heading line "3 of 5 Supporting documents" with the step number in a filled circle |

Ruled out while choosing (2026-11-04): Carbon's vertical story (its selector never rendered in a
headless browser; a vertical list suits a long timeline, which is `order-timeline`'s job, not a
four-step form), GOV.UK's task list (a list of tasks in any order, ours is strictly one after
another). A third reference was not needed: the two cover the two widths the stepper ships at
(Carbon's labelled rail for 768 and up, USWDS's segments with a "step n of N" line for a phone).

## What the real app needs (measured 2026-11-04: `client/shop/app/(main)/sell/page.tsx` and the API)

- The sell flow has **four steps**: Item details, Subscription plan, Review & confirm, Seller code.
  The first three are filled in and can be gone back to; the fourth is the result (the item exists,
  its seller code is shown) and cannot be gone back from: nothing to edit once `POST /api/items`
  succeeded.
- Today the indicator is emoji (📋 📦 ✅ 🔑) over a progress bar, and the page checks a step only when
  Next is pressed (a toast says what is missing). Step 1 needs a title, a description and a price
  above 0; step 2 a plan; step 3 submits `POST /api/items` (multipart: a `data` JSON field and the
  `image` file), which answers the item with its locker slot.
- The same component also serves the refund request (order, reason, review) so it takes a list of
  steps, not the sell flow's four.

## What we take

- ref-02 (USWDS): **segments plus a "Step 2 of 4" line.** On a phone there is no room for four
  labels in a row, so the stepper is four bars across the width (done ink, current ink with the
  bar longer by its label, to do paper-6) and one line under them: the step number in a filled
  circle, "of 4", the step's name as a heading. Ours: `Stepper` renders `<ol>` of bars below 768
  with that line.
- ref-01 (Carbon): **a labelled rail with a glyph per state, from 768.** Ours: the four labels in a
  row on a hairline rail, a done step drawn as the check in a filled ring, the current as a ring
  with the number, a to-do step as a dashed ring, a step with a refused field as the error mark.
  Long labels truncate with an ellipsis and keep the full name in `title`.
- Both: **the current step is announced, not just drawn.** `aria-current="step"` on the current
  item and the whole control is a `nav` with an `aria-label`; the done glyph carries a visually
  hidden "Completed" so a state is never colour or glyph alone.

## What we deliberately do not take

- ref-01: Carbon's blue and its tiny 14 px labels; the half-filled ring for the current step (ours
  shows the step number, the number is the one thing a phone line also says); the disabled style
  for steps not yet reached (ours: a to-do step is a to-do step, not "disabled": it is simply not
  there yet and pressing it does nothing).
- ref-02: USWDS's blue and its heading-level "3 of 5" line as a page heading (ours is a
  `p`: the page already has its `h1`); the centred variant.
- Neither: clickable steps that jump ahead. Only a **done** step is a button (going back keeps
  what was typed); a to-do step is not interactive, because skipping step 1 would let a listing
  be submitted without a title.

## Our states to design

- A step: done, current, to do, with an error (a refused field on a step already visited), and the
  last step reached.
- The line under the bars (phone): "Step 2 of 4", the step name, with and without a hint.
- Done steps as buttons: hover, focus-visible, active, and the disabled ones (to do, current).
- Labels long enough to truncate; two steps (the refund flow) and four steps.
- Widths: 390 (segments + line), 768 and 1440 (rail with labels).
- Motion: the bar fills in 160 ms when a step is done; none under `prefers-reduced-motion`.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On the harness's live cell (`/harness/components/stepper?live=sell`), a three-step listing form
(Item, Plan, Review) built from `Stepper`, `form-layout` and the gated fields, posting the real
`POST /api/items` as a throwaway seller:
1. **Moves only forward when the step is valid**: Next on an empty Item step sends nothing, shows
   the error summary, keeps step 1 current; filling it (title 3-200, description 10-2000, price
   above 0 up to 100000) moves to step 2 and step 1 becomes done.
2. **Going back keeps the input**: from step 2, pressing the done "Item" step returns to step 1
   with every field as typed; pressing a to-do step does nothing (not a button, not focusable).
3. **Submits for real**: on Review, Submit sends one `POST /api/items`; the DB has an item row
   for this seller with that title and price, status active, and a locker slot assigned; the
   stepper ends on its last step and says "Listed".
4. **The API's refusal**: a 400 (forced through the route) is shown in the error summary, the
   stepper stays on Review and the DB has no new item.
5. **Keyboard and announcement**: Tab reaches only done steps and the actions; the current step
   has `aria-current="step"`; the "Step n of N" text follows the step.

## Reference comparison (review/side-by-side-*.png, read 2026-11-04)

`gate.json` `compareAt` puts Carbon (ref-01) beside the 1440 capture and USWDS (ref-02) beside 390.

- ref-01 (Carbon progress indicator): **matches its intent.** A labelled row, one glyph per state
  (a check for done, a ring for the current one, a dashed ring for to do, the error mark for a
  refused step), long labels cut with an ellipsis. **Differs on purpose:** the hairline between steps
  fills with ink once the step before it is done (Carbon's is one rail on top); the current step is
  an ink ring with its number rather than a half-filled circle; done is a filled ink ring, not blue;
  there is no "disabled" step style, a step ahead is simply a to-do step.
- ref-02 (USWDS step indicator): **matches.** On a phone one bar per step across the width and under
  them "n of N" with the step's name, the number in a filled circle. **Differs:** the labels are not
  repeated under every bar (four of ours do not fit 390), only the current step's is shown in the
  line; the current bar is thicker and in full ink while the done ones are the softer ink, so the
  place shows without colour; a refused step's bar is red; the finished state replaces the number
  with a check and says "All 4 steps done".
- Looked at and fixed while reading: the current bar looked the same as the done bars (made thicker,
  done made softer); the refused step's bar was covered by the done fill (now red).

## Works result (qa/tests/works/shop/components-stepper.works.spec.ts, 2026-11-04)

5/5 against the real API and DB: Next stays and says what is wrong (empty step, a price over
100,000, no plan) with zero POSTs and no item row; going back keeps the input and only a done step
is a button; the API's refusal is shown, the stepper stays on Review and no row exists; the last
step creates the real item (row, price, locker slot, id shown) and finishes the stepper; the current
step is `aria-current`, announced as "Step 2 of 3: Locker plan", and the done step is the only tab
stop.
