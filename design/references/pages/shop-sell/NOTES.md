# pages/shop-sell

/sell

Status: built from references already on disk (owner, 2026-11-05: "use whatever Reference we already have"): `pages/shop-home/`
(ref-01 Carousell: a plain listing form, one primary action per step; ref-02 Depop: the listing preview idea) plus the gated
template items in gate.json `reuses` (stepper, form-layout, text-field, select, choice, code-display, state-block, price).
No separate references.

## What the real app has

- Today (`review/before-*.png`): a four-step card wizard with emoji step icons, plan cards, a review card and a gradient code block.
- API: `GET /api/lockers/plans`, `GET /api/lockers` (free slots), `POST /api/items` (multipart: `data` JSON + `image`; debits the
  plan price from the wallet, assigns a slot, returns `sellerCode`, status DRAFT), `PATCH /api/users/me/role` (buyer to seller),
  `PATCH /api/items/:id/activate` (done from My listings).

## What we take

- Carousell: short form, labelled fields, a clear total before paying. Depop: a photo is optional and shown back.
- `pages/shop-home`: the page frame (the new shop nav, the paper background, the section rhythm).
- `components/stepper`: the step strip of the flow.
- `components/form-layout`: the form column, labels, hints and the error summary.
- `elements/text-input`: every text field, with its inline error.
- `elements/select`: the category / option pickers.
- `elements/checkbox-radio-switch`: the choice cards and toggles.
- `elements/code-display`: the six-character codes in their boxes.
- `components/state-block`: the empty, error and not-found states.
- `elements/price`: every amount, with the fee toggletip where a fee applies.

## What we deliberately do not take

- shipping options, "boost" upsells, category trees (the API has four categories).

## Our states to design
Loading plans; signed out (log-in gate); buyer account (Become a seller); details (empty); field errors (ErrorSummary with links);
plan step (cards, free-locker line, error when none chosen); review (rental vs the real wallet, "Left after paying" or "Still needed"
with a Top up link, Pay disabled when short); created (drop-off ticket); API refusal shown in the form; plans failed (Try again).

## Works check (CLAUDE.md §1.2)

`qa/tests/works/shop/pages-sell.works.spec.ts` 6/6 against the real API and DB: the log-in gate; a buyer becomes a seller (role in
the DB); empty details send nothing and the plan step wants a plan; the whole flow creates a DRAFT item with a slot and the code
shown, and takes exactly the plan price from the wallet; a short wallet cannot pay and no item exists; an API refusal is said in the
form and the step stays.

## Rebuilt, not restyled (CLAUDE.md §1.2)

- Before: `review/before-390x844.png`, `before-768x1024.png`, `before-1440x900.png`.
- Layout change: from a single card with emoji step badges to the gated stepper above one focused form section per step, with
  field-level errors gathered in an ErrorSummary, a price-vs-wallet review and the code shown as the kiosk ticket.
- New content: free lockers right now; how many days each plan lists the item for, beside its price, with "Best value" on the plan the API highlights; the wallet balance, what is left after paying (or what is
  still needed with a Top up link); a photo preview; the "Become a seller" action in place of a dead end; the drop-off code as a
  ticket that says when it opens the locker.
- Evidence: `review/before-after-<viewport>.png` side by side, read, verdict below.

## Reference comparison

Verdict (2026-11-06, `review/before-after-*.png`, `current-*.png` and the seller-state baselines in
`design/baselines/redesign/shop/pages-sell.visual.spec.ts/` read at 390 / 768 / 1440): follows the shop-home refs' intent
(Carousell: a short labelled form and a clear total before paying; Depop: the optional photo). compare runs signed out, so its
"after" is the new log-in gate: the old page showed the whole form to anyone and failed only on submit. Signed in, the old
single card with numbered circles and a two-column field grid is replaced by the gated stepper (a labelled rail at 768 and up,
segments with "n of 4" on a phone), one focused section per step, plan cards with days, price and the API's "Best value",
a "Check and pay" receipt that sets the rental against the real wallet and what is left, and the drop-off code as the kiosk
ticket with its locker. Differs on purpose: no shipping, boosts or category trees. In full-page captures at 390 the fixed tab
bar is drawn at the viewport's bottom edge over the form; that is the capture, not the layout.
Route switched 2026-11-06: `app/(rebuilt)/sell/page.tsx`; old `shop-visual` "sell" entry re-baselined on frozen fixtures and a
frozen wallet (read, passed twice without an update).

## Phase 5E E2.3 (2026-11-08): sell into a locker you already rent

The locker step now starts with "Choose a locker" when the seller rents any (GET /api/subscriptions/mine): one card per locker
("Locker S-03 · 6 days left · replaces UCLM Intramurals Jersey (sold)", "… empty", or disabled with "… has an open order") and
"Rent a new locker", which shows the plan cards as before. Reusing charges nothing: the review says "Check and save", the locker
and its end date, what it replaces, "To pay now ₱0.00", and the button reads "Save and get my code". ?locker=<id> (from My
lockers) preselects it. Built from the step's own RadioGroup cards and review list (CLAUDE.md §1 rule 2a); the card's visible
line is `meta` (the cards do not show `hint`). Works: listing into a rented locker charges nothing and lands in that locker;
replacing the listing in it is free and takes the old one off the locker. Visual: "my lockers" and "review my locker" states
at every viewport; the earlier baselines unchanged (the seller's lockers are frozen to none for them).

## Phase 5E E5.3 (2026-11-08): stock (several identical units in one locker)

Built from this page's own pieces and the template (CLAUDE.md §1 rule 2a); docs/decisions/locker-stock.md. Item page: "N in stock"
under the price (the palette's positive step 11), and in the buy dialog a quantity stepper (elements/button outline "−"/"+",
the count between, "N in stock · ₱X each") with "2 × ₱X = ₱Y" under the breakdown; single-unit listings unchanged. Sell form: a
"How many" short field after Price (1..999, its error like the others) and "Units" on the review. My listings: a stocked row shows
"N in stock", Restock and "Count what is there" (template FormDialogs with their errors) and "At the locker since the last count"
(the openings, an open shortfall report in the caution tone). Works: buying a quantity from the picker (the DB order has it, the
stock went down), listing 6 units, restock / a short count (a report) / the openings. Visual: new stocked states; the sell details
step's three states re-taken and read (only the new field moved); every other baseline unchanged.

## Phase 5E E11.3 (2026-11-10): listing photos (3 to 8) and an optional video

Owner 2026-11-07: "Images should be mandatory, at least 3. Video is only optional." The details step's one optional photo became
a photo picker in the template's dashed file box (top-up proof, refund evidence): chosen photos as 1:1 tiles (theming/imagery),
the first marked Cover, Make cover and Remove on each, an Add tile while under 8 that says how many more are needed; then one
optional video with a preview and Remove. Under 3 photos, a non-photo, a photo over 10 MB or a wrong video type is refused on
the field in the template's field-error style (icon + words, "Error:" for screen readers) and in the error summary, with nothing
sent; the API's own photo/video refusals land on the same field. The review lists "3 photos and a video". New states captured:
photos and video chosen. Works: `pages-sell.works.spec.ts` (13: under 3 refused, the chosen cover and the video reach the listing
byte for byte). components/media-gallery shows them to buyers.
