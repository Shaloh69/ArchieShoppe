# shop/elements/price

Price + service-fee line

Status: 3 references saved, each opened and checked: design only, no page around it.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-apple-pay-summary-items.png (536x1162) | https://developer.apple.com/tutorials/images/com.apple.HIG/payment-sheet-ios@2x.png | Apple Human Interface Guidelines, Apple Pay: payment sheet summary items | 2026-10-31 | yes, design only: Apple's own figure, an in-app payment sheet dimmed except its summary rows (Subtotal, Gift Wrap, Coupon -$2.00, Shipping, Taxes, a rule, "Pay Food Truck $54.48" in bold), the same total also at the top of the sheet; the sheet is the figure's content, no docs site around it |
| ref-02-ebay-price-variants.jpg (1776x780) | https://images.prismic.io/ebayevo/aB48widWJ-7kR2J-_item-tile_I11798-33291-4525-11340-3626-50811.png?auto=format%2Ccompress&w=3840&fit=max | eBay Evo design system (Playbook), Item tile: price variants | 2026-10-31 | yes, design only: the figure alone, eight white cards on grey each holding one price treatment with its caption (Price, discounted, STPD + discounted, range, MAP "See Price" x3, base unit price "EUR 53,66 / (EUR 30,66 / kg)") |
| ref-03-ebay-tile-anatomy.png (1776x998) | https://images.prismic.io/ebayevo/Z6cIQpbqstJ9-Y1b_item-tile_I3995-305883-4330-42163.png?auto=format%2Ccompress&rect=0%2C0%2C1776%2C998&w=3840&fit=max | eBay Evo design system (Playbook), Item tile: anatomy, the price in its tile | 2026-10-31 | yes, design only: the anatomy figure alone, one tile (a walnut night stand) with 13 numbered callouts; (7) "$300.00" bold under the title and condition, (8) the struck-through "$350.00" beside it |


Ruled out while choosing (2026-10-31): Sky UI's Price docs (live examples, but every amount is a
`£XX.XX` placeholder at small size inside the docs page); Airbnb's total-price announcement (no
figure of the breakdown, only photos); Paddle's and VTEX's order-summary docs (text only).
Apple's plain "food truck" sheet (`apple-pay-sheet@2x.png`) shows one total, nothing ref-01 lacks.
Our scrapped UI never counts.

## What the real app needs (measured 2026-10-31, the code, the API and the local DB)

- The API serves, for every item (`GET /api/items`, `GET /api/items/:id`): `price` (what the
  seller listed, a decimal **string**), `serviceFee` and `displayPrice` (numbers), from
  `server/src/utils/money.ts priceWithFee`: whole centavos, the fee rounded up to the next
  centavo, `displayPrice = price + serviceFee` exactly. An order is charged that same sum
  (`orderService`), and the seller is paid `price` when the sale completes. `GET
  /api/config/platform-fee` serves `feePct` (8 locally; an admin may set 0 to 50).
- Every listing in the local DB is a whole peso (230 items), but at 8 % a total often has
  centavos: ₱99 is ₱106.92. 4 of 136 orders hold a non-whole amount.
- **Found: the shop rounds money to the whole peso.** `lib/unithrift-format.ts peso()` uses
  `maximumFractionDigits: 0`: a ₱106.92 total reads "₱107" on browse, on the item page and on
  "Buy now · ₱107", while the wallet is charged ₱106.92; a balance of ₱1,234.50 reads "₱1,235".
  The price element always prints centavos (`formatPeso`), and `peso()` now does the same (one
  formatter for money; the old pages' baselines re-made and their diffs read).
- Where prices show today: browse cards (`displayPrice`, "incl. service fee" without the amount),
  the item page ("incl. ₱60.00 fee" and a second "Includes ₱60.00 platform fee": two names for one
  fee), "Buy now · ₱810", /sell (the seller's price only: a seller never sees what buyers pay),
  wallet and orders (amounts paid). The tooltip element added the fee card (`FeeBreakdown`, in its
  harness); it moves here.

## What we take

- ref-02 (eBay price variants): **the price is one bold figure with its cents, nothing else
  competing in its line**: "$285.00", tabular, the currency sign at the figure's size. And the
  "base unit price" card: **a second, muted line under the price qualifies it** ("(EUR 30,66 /
  kg)"). Ours: the total in Figtree 700 with `tabular-nums`, and under it "incl. ₱60.00 service
  fee" in `body-sm` `paper-11`, the fee named with its amount, never "incl. fees".
- ref-03 (eBay tile anatomy): **in a tile the price sits under the title and its condition, bold
  and a step larger than the title**, left aligned with them. Ours: the `md` size (19 px, 700) in a
  card under a 16 px title; the fee line plain text in a card (the card is a link: no button in it).
- ref-01 (Apple summary items): **the breakdown is rows, label left and amount right, muted, then
  a rule, then the total in bold named for what happens** ("Pay Food Truck"), and **the same total
  is the headline above**: the rows add up to it. Ours: "Item price, to Ivy T." / "Service fee, 8
  %" / rule / "You pay", amounts right-aligned in tabular figures; the headline total and the "You
  pay" row are the same number from the same field.

## What we deliberately do not take

- ref-02: struck-through prices, "% off", ranges and "See Price": second-hand items have one
  price, no discounts and no minimum advertised price. If a seller lowers a price the new one is
  simply the price.
- ref-02: "EUR 53,66" (a code before the figure, comma decimals): the shop is en-PH, "₱810.00".
- ref-03: the "GREAT PRICE" signal: nothing in the API can back that claim (G5: never overstate).
- ref-01: Apple's grey summary panel and SF type; the coupon and taxes rows (there are none here).
  Our rows sit on the card's paper with a `paper-6` hairline rule.
- Shrinking the centavos or the ₱ sign (common in shops): neither reference does, and at 16 px a
  superscript ".92" is hard to read; the whole figure stays one size.

## The element to build (shop only)

`client/shop/components/price/` (`price.tsx`, `price.css`). `FeeBreakdown` moves here from the
tooltip harness, as `PriceBreakdown`.

| Export | What | Notes |
|---|---|---|
| `formatPeso(n)` | "₱1,234.50" | en-PH, always two decimals; `lib/unithrift-format peso()` uses it |
| `Price` | one amount | `amount`, `size` sm (16/600) · md (19/700, a card) · lg (title-3 size, 700, the item page), `tone` default · muted, `label` ("Paid") |
| `PriceTag` | the buyer's price: the total, then the fee line | from an `ApiItem`'s `price` / `serviceFee` / `displayPrice`; `fee`: `"tip"` (the line opens the breakdown), `"text"` (a card), `"none"`; a zero fee reads "No service fee" |
| `PriceBreakdown` | the rows (ref-01) | `price`, `fee`, `total`, `pct?`, `seller?`, `payLabel` ("You pay" / "Paid") |
| `SellerPrice` | the seller's view of their own listing | "You get ₱750.00", then "Buyers pay ₱810.00 with the ₱60.00 service fee" |
| `PriceSkeleton` | loading | the same box as the size it stands for, a bar for the fee line |

## Our states to design

- `Price`: sm, md, lg; muted; with a label ("Paid ₱810.00"); a long amount (₱108,000.00, the
  most a listing can cost: ₱100,000 + 8 %) at 390 px.
- `PriceTag`: fee as text, as a toggletip (rest, hover, focus-visible, open), none; centavos
  (₱106.92); zero fee; loading skeleton at each size.
- `PriceBreakdown`: 8 %, centavos, zero fee, paid (an order).
- `SellerPrice`: a listing; zero fee.
- In context: an item tile (title, condition, `PriceTag` md with the text line).

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

- `formatPeso` prints 0, 0.5, 7.92, 106.92, 1234.5 and 108000 as "₱0.00", "₱0.50", "₱7.92",
  "₱106.92", "₱1,234.50", "₱108,000.00"; amounts compute `tabular-nums`.
- **The real ones, against the local API and DB:**
  1. A throwaway seller lists an item at ₱99 with the fee at 8 %. The live cell (`?live=item`)
     reads `GET /api/items/:id`: the headline "₱106.92", the line "incl. ₱7.92 service fee", the
     breakdown ₱99.00 + ₱7.92 = ₱106.92, the seller view "You get ₱99.00"; each equals the API
     and the DB's `items.price`. An admin sets the fee to 0: after a re-read, "₱99.00" and "No
     service fee". Fee back to 8 %; a buyer buys it: the order's amount and the wallet debit are
     the headline's ₱106.92, to the centavo. The fee is restored whatever happens.
  2. Every ACTIVE listing the API serves (`?live=list`): each tag's headline is
     `formatPeso(displayPrice)`, its line `formatPeso(serviceFee)`, and price + fee = total in
     whole centavos.
  3. The toggletip variant opens on a click and Enter, closes on Escape, and its rows are the
     tag's own numbers.

## Reference comparison (review/side-by-side-*.png, read 2026-10-31)

- ref-01 (Apple summary items): **matches its intent.** Rows with the label left and the amount
  right, muted, a hairline rule, then the total in the strongest weight named for what happens
  ("You pay" / "Paid", Apple's "Pay Food Truck"); the headline above the rows is the same number
  (the fee card: ₱810.00 over "You pay ₱810.00"; the works spec checks they are one field).
  **Differs on purpose:** on the card's paper, not a grey panel; three rows, not five (no coupon,
  shipping or tax here); the seller's name in the first row, so it says who the item price goes to.
- ref-02 (eBay price variants): **matches.** One bold figure with its cents at one size, nothing
  else in its line; and the "base unit price" shape, a muted qualifier under it, which is our fee
  line. **Differs:** no struck-through, "% off", range or "See Price" treatments (second-hand
  items have one price); "₱810.00" in en-PH, not "EUR 53,66"; three sizes rather than one.
- ref-03 (eBay tile anatomy): **matches.** In a tile the price sits under the title and the
  condition, left aligned, bold and a step larger than the 16 px title (19 px). **Differs:** no
  "GREAT PRICE" signal (nothing in the API backs it); the fee line under the price takes the place
  of eBay's struck-through price, and is plain text because the tile is the link.

## Findings while building (2026-10-31)

- **The shop rounded money to the whole peso** (`lib/unithrift-format.ts peso()`,
  `maximumFractionDigits: 0`): ₱106.92 read "₱107" on browse, the item page and "Buy now", while
  the wallet is charged ₱106.92; balances too. `peso()` now prints the centavos, like
  `formatPeso`. The old Phase 5 shop suite (scrapped pages, `maxDiffPixelRatio: 0.02` on live
  data) still passes 12/12; its baselines were re-made, compared with HEAD and put back: the large
  diffs were the local DB's churn (browse had 4 listings in the baseline, 1 now), not this change,
  and those pages are being rebuilt.
- The fee card's rows moved from the tooltip harness into this element and are muted now (ref-01):
  9 tooltip baselines re-made with `=all`, each differing from HEAD only in the two rows (1,819
  pixels, a 288 x 36 box).
- React's strict effects read twice on a dev mount, so a "reads = 3" wait passed one click early
  and read the previous fee; the works spec waits for one more read than it saw before the click.
- `npm run ref` refused the eBay image URLs for the CDN's `q=100` (quality) parameter, taken for a
  search query; the same images without it are identical.
