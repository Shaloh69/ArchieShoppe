# pages/shop-listings

/listings

Status: built from references already on disk (owner, 2026-11-05: "use whatever Reference we already have"): `pages/shop-home/`
(ref-01 Carousell, ref-02 Depop) plus the gated template items in gate.json `reuses`. No separate references.

## What the real app has

- Today (`review/before-*.png`): a title, a search box and a Status select side by side, then a wide table (min 860 px, so a phone
  scrolls sideways) with Title / Status / Price / Slot / actions, and a details panel for the selected row showing the seller code,
  plan name, plan end date and slot status.
- API: `GET /api/items/my/listings` (the seller's items with `status`, `price`, `slotId`, `sellerCode` on own drafts,
  `subscriptionEndsAt`), `POST /api/items/:id/activate` (DRAFT to ACTIVE), `DELETE /api/items/:id` (REMOVED, slot released).

## What we take

- Carousell: "Manage listings" as a list of item rows, each with its photo, price and status and the actions on the row itself.
  Depop: the seller's numbers above the list.
- `pages/shop-home`: the page frame (the new shop nav, the paper background, the section rhythm).
- `components/tabs-segmented`: the status tabs with their counts, kept in the URL (`?status=`).
- `elements/status-pill`: each listing's status, in the seller's words.
- `elements/code-display`: the drop-off code ticket inside each row.
- `components/modal`: the Unlist confirm dialog.
- `components/state-block`: signed out, nothing listed, no match, and failed to load.
- `loading/skeletons`: the list skeleton while the listings load.
- `elements/price`: every amount (`formatPeso`).

## What we deliberately do not take

- Boost / promote buttons, views and likes analytics, bulk edit (nothing in the data or the product).

## Our states to design
Signed out (log-in gate); loading (list skeleton); failed (offline / error variant, Try again); nothing listed (Sell an item);
populated (stats + tabs + rows); a tab or search with no match (filtered, Clear filters); Unlist confirm dialog; toasts after
Make live and Unlist.

## Works check (CLAUDE.md §1.2)

`qa/tests/works/shop/pages-listings.works.spec.ts` against the real API and DB: signed out is the log-in gate; a seller with nothing
listed sees the empty state; the rows, the tab counts and a draft's drop-off code are the API's; Make live turns the DRAFT row
ACTIVE in the DB; Unlist asks first, then the item is REMOVED and its locker slot released; a status tab filters through the URL.

## Rebuilt, not restyled (CLAUDE.md §1.2)

- Before: `review/before-390x844.png`, `before-768x1024.png`, `before-1440x900.png`.
- Layout change: from a search + select bar over a sideways-scrolling table with a separate details panel, to three stat tiles,
  status tabs with counts, and one card per listing that carries its own photo, facts, plan line, drop-off code and actions.
- New content: the numbers (how many are for sale and what they are worth, drafts waiting for a drop-off, sold or awaiting
  pickup); the locker time left on each plan in days ("3 days of locker time left", "Locker plan ends today"); "is what you
  receive" beside each price; the drop-off code on the row itself; Make live for a draft.
- Evidence: `review/before-after-<viewport>.png` side by side, read, verdict below.

## Reference comparison

Verdict (2026-11-06, `review/before-after-*.png`, `current-*.png` and the signed-in baselines in
`design/baselines/redesign/shop/pages-listings.visual.spec.ts/` read at 390 / 768 / 1440): follows the shop-home refs' intent
(Carousell's manage-listings rows with photo, price, status and the actions on the row; Depop's seller numbers on top). compare
runs signed out, so its "after" is the new log-in gate; the old page showed an empty table to anyone. Signed in, the search +
select bar over a sideways-scrolling table is replaced by three stat tiles, status tabs with counts in the URL, and one card
per listing with its plan days left, "is what you receive", the drop-off code as the kiosk ticket, Make live and Unlist (asks
first). Differs on purpose: no boosts, views or bulk edit. Full-page captures at 390 draw the fixed tab bar mid-page.
Route switched 2026-11-06 (`app/(rebuilt)/listings`); old `shop-visual` "listings" entry re-baselined on the frozen list.

## Phase 5E E5.3 (2026-11-08): stock (several identical units in one locker)

Built from this page's own pieces and the template (CLAUDE.md §1 rule 2a); docs/decisions/locker-stock.md. Item page: "N in stock"
under the price (the palette's positive step 11), and in the buy dialog a quantity stepper (elements/button outline "−"/"+",
the count between, "N in stock · ₱X each") with "2 × ₱X = ₱Y" under the breakdown; single-unit listings unchanged. Sell form: a
"How many" short field after Price (1..999, its error like the others) and "Units" on the review. My listings: a stocked row shows
"N in stock", Restock and "Count what is there" (template FormDialogs with their errors) and "At the locker since the last count"
(the openings, an open shortfall report in the caution tone). Works: buying a quantity from the picker (the DB order has it, the
stock went down), listing 6 units, restock / a short count (a report) / the openings. Visual: new stocked states; the sell details
step's three states re-taken and read (only the new field moved); every other baseline unchanged.

## Phase 5E E8.4 (2026-11-10): Edit listing and Add stock

DRAFT and ACTIVE rows gain "Edit" (components/modal's FormDialog with the sell form's fields: title, description, price with the ₱
prefix and the fee hint, category, condition; prefilled; field errors in place) and a single unit still for sale gains "Add stock"
(the restock dialog: it becomes a stocked listing, 1 + the units added). Bought, sold and removed rows offer neither. New visual
state `shop-listings-edit`; the populated baselines moved by the new buttons, re-taken after reading.

## Phase 5E E11.4 (2026-11-10): why an admin did not approve a listing

A removed listing an admin rejected says why, in the same "Reason:" line style the wallet uses for a refused request (E11.2):
"**Not approved:** <the admin's reason>". The seller also gets a LISTING_REVIEWED notification with it (components/notification-item:
its own glyph). New state captured: listings not approved (the Removed tab). Works: `pages-listings.works.spec.ts` (an admin rejects
through the real API; the seller's row shows the reason; no Edit on it).


## Phase 5E E11.22 (2026-11-11, session 19): a rental that ended with the item inside

docs/decisions/pickup-clock-and-collection.md. A listing whose locker rental ended with the item still inside (API
`awaitingCollectionSince`) reads "Collect it" in its pill (status-pill's `statusMeta` case, outside STATUS_MAP so the gated element
harness is unchanged) and carries the page's caution note ("Your locker rental ended with it inside, so it is off sale. Collect it
from locker S-04 at the kiosk with your code by <the API time + 7 days>; after that an admin may take it to the counter. Or renew
the locker to put it back on sale.", linking /lockers). Its code ticket is shown open as the "Collection code" (code-display),
since the code opens the locker to take it back. Built only from the page's own pieces and the template (CLAUDE.md §1 rule 2a):
the E5.3 report note's caution 3/11, elements/status-pill, elements/code-display. Works: a real drop-off and a real collect through
the seller code with a board on /ws/esp, the rental ended through the admin expiry endpoint. Visual: "listings awaiting
collection" (Removed tab) at 390/768/1440 + reduced motion.
