# shop/elements/status-pill

Order/item/refund status

Status: 3 references saved, each opened and checked: design only, no page around it.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-govuk-tag-status-table.png (1920x1344) | https://design-system.service.gov.uk/components/tag/coloured-tags/index.html | GOV.UK Design System (GDS), Tag: coloured tags showing status in a table | 2026-10-31 | yes, design only: the example page's body is the example: an "Application / Status" table, seven rows, tinted tags Urgent (red), New (blue), Finished (green), Waiting on (yellow); no site chrome |
| ref-02-carbon-status-icons.png (1216x604) | https://s3.us-south.cloud-object-storage.appdomain.cloud/cxp-prod-payload-cms/status_indicator_1.png | Carbon Design System (IBM), Status indicators pattern: common status icons | 2026-10-31 | yes, design only: Carbon's own figure, a 4 x 2 grid of status glyphs (in progress •••, cancelled slash, failed ×, add +, info i, unknown ?, warning !, done check); one figure, not a thumbnail grid; nothing else |
| ref-03-primer-statelabel-variants.png (2178x723) | https://primer.style/product/components/state-label/ | Primer (GitHub), StateLabel: issue and pull request status variants | 2026-10-31 | yes, design only: the "Status variants" example box alone (its own rounded edge shows): two labelled rows of pill StateLabels, each an icon then a word (Draft dashed circle, Open, Closed, Merged, Unavailable); no site nav, code or page around it |

Ruled out while choosing (2026-10-31): Shopify's Polaris Badge previews (shopify.dev; the Polaris
React docs now redirect there): small badges in a mostly empty 490 px box, and the icons preview
caught the site's sticky nav; Carbon's "shape indicator paired with a label" figure: a dark product
mock where the status is one small line in a side panel (captured, looked at, deleted); Atlassian's
Lozenge examples: a few 20 px lozenges in a wide empty box, never a full-resolution design.
`npm run ref` refused GOV.UK's `/components/tag/` as a "tag" listing; its URL check now skips the
segment right after `/components/` (a component's name), everything else is still checked.

## What the real app needs (measured 2026-10-31, the Prisma schema, the API and the local DB)

Every status the shop shows a person, by where it comes from (DB counts today in brackets):

- **Order** (`OrderStatus`; `GET /api/orders/my/purchases`, `/my/sales`, `/:id`): HELD (0),
  COMPLETED (42), REFUND_REQUESTED (1), REFUNDED (82), PARTIAL_REFUND (0), CANCELLED (5). HELD is
  paid, item in the locker, the buyer has a pickup code: what it means depends on who looks.
- **Item** (`ItemStatus`; `GET /api/items/my/listings`): DRAFT (0), ACTIVE (1), PENDING (3: bought,
  the order claims it, `orderService` sets it, waiting for pickup), SOLD (59), REMOVED (161).
- **Refund** (`RefundStatus`; on the order as `refund`, `GET /api/refunds/:id`): REQUESTED (5),
  PROCESSING (0), APPROVED (72), PARTIAL_APPROVED (0), DENIED (6).
- **Top-up** (`paymongo_payments.status`, a string; `GET /api/wallet/payments`): pending, paid
  (370), rejected (43), plus PayMongo-era rows still in the DB: failed (17), expired (5),
  review (3). Manual top-ups only write pending → paid | rejected
  (`manualTopUpService`, docs/decisions/manual-money-only.md).
- **Cashout** (`CashoutStatus`; `GET /api/wallet/cashouts`): PENDING (5), PROCESSING (in the enum,
  never written today), PAID (1), DENIED (3; the money goes back as CASHOUT_RETURN).

The scrapped shop: `history/page.tsx` mapped order statuses to emoji, a coloured dot and coloured
text ("🔒 In Locker", "❌ Cancelled" in red); `wallet/page.tsx` mapped transaction types to old
Tailwind status colours. No shared pill, no icons, red for a cancellation that is not an error,
and nothing for item, refund, top-up or cashout statuses.

## What we take

- ref-01 (GOV.UK, tags in a status table): **a status is a short word on a tinted ground with dark
  text of the same hue**, no outline, sentence case (GOV.UK dropped capitals for reading), small
  corners, sitting in its own column of a list. GOV.UK's guidance with it: colour only where it
  helps; a finished thing does not need to shout. Ours: **finished-and-fine is neutral** (paper
  ground) with a check; colour marks what is live, waiting or refused. In a purchase history of 42
  completed and 82 refunded orders, the one that is ready for pickup is the one in colour.
- ref-02 (Carbon, status glyphs): **a status is never colour alone: each carries a glyph from a
  small fixed vocabulary**, one meaning per glyph: in progress (•••), cancelled (slash), failed (×),
  unknown (?), done (check). Ours adds those meanings to the icon map (`in-progress`, `cancelled`,
  `unknown`; done and failed are the map's `success` and `error`), plus the map's `locker`, `hold`
  and `refund` and `sell` where the status is about those things.
- ref-03 (Primer StateLabel): **icon first, then the word, inside one shape**; a draft is a dashed
  circle; **the label is the state in the reader's terms** (Open, Merged), and the same object can
  read differently by context (issue vs pull request). Ours: an order that is HELD reads "Ready for
  pickup" to its buyer and "Awaiting pickup" to its seller. Primer's large size with bold fills: our
  `bold` emphasis on a detail page's title.

## What we deliberately do not take

- ref-01: GOV.UK's square corners and its blue "New" (a status is not "new" here; new things are
  `discovery`'s job on listings, not a status); red "Urgent" (critical means refused or failed here,
  nothing else).
- ref-02: Carbon's shape indicators (diamond, hexagon) and the add (+) glyph: no status here means
  "add"; one glyph inside the pill is enough, a second shape would be noise.
- ref-03: **full pill corners**. In this shop full pills are things you press (chips, applied
  filters) or counts; a status is not pressable, so it takes `radius-tight` (4 px), a price-tag
  label's corners, never mistaken for a chip. Primer's solid fills by default and its purple
  "done": ours is subtle (tinted) by default, bold only on a detail page's title, and done is
  neutral. Its white text on a light green: our bold fills use each role's `on-*` text (dark on
  caution), checked at 4.5:1.

## The element to build (shop only)

`client/shop/components/status-pill/` (`status-pill.tsx` + `status-pill.css`):

| Export | What | Notes |
|---|---|---|
| `StatusPill` | `<span class="status-pill">` glyph + word | `kind: "order" \| "item" \| "refund" \| "topup" \| "cashout"`, `status` (the API's raw value), `viewer?: "buyer" \| "seller"` (orders), `size: "sm" \| "md" \| "lg"`, `emphasis: "subtle" \| "bold"`; an unmapped value draws neutral with the unknown glyph and the value in words, never blank |
| `statusMeta(kind, status, viewer)` | `{ label, tone, icon }` | the single map, exported so a page's filter or sort reads the same words |

Tones are the palette's roles; `neutral` is paper:

| Tone | Subtle | Bold |
|---|---|---|
| positive, caution, critical, notice | ground step 3, text step 11, 1 px inset edge step 6 | fill step 9, text `on-<role>` |
| neutral | ground `paper-3`, text `paper-11`, inset edge `paper-6` | fill `paper-12`, text `paper-1` |

| Size | Height | Text | Glyph | Inline padding |
|---|---|---|---|---|
| sm (dense rows) | 20 px | `type-caption` 600 | 12 px | 6 px, 4 px between |
| md (default) | 24 px | `type-body-sm` 500, 13 px | 14 px | 8 px, 4 px between |
| lg (a detail page's title) | 32 px | `type-body-sm` 600 | 16 px | 12 px, 6 px between |

The map (label, tone, glyph):

| Kind | Status | Label | Tone | Glyph |
|---|---|---|---|---|
| order | HELD, buyer | Ready for pickup | positive | locker |
| order | HELD, seller | Awaiting pickup | caution | hold |
| order | COMPLETED | Completed | neutral | success |
| order | REFUND_REQUESTED | Refund requested | caution | refund |
| order | REFUNDED | Refunded | neutral | refund |
| order | PARTIAL_REFUND | Part refunded | neutral | refund |
| order | CANCELLED | Cancelled | neutral | cancelled |
| item | DRAFT | Draft | neutral | draft |
| item | ACTIVE | For sale | positive | sell |
| item | PENDING | Awaiting pickup | caution | hold |
| item | SOLD | Sold | neutral | success |
| item | REMOVED | Removed | neutral | cancelled |
| refund | REQUESTED | Requested | caution | hold |
| refund | PROCESSING | Being checked | notice | in-progress |
| refund | APPROVED | Approved | neutral | success |
| refund | PARTIAL_APPROVED | Part approved | neutral | success |
| refund | DENIED | Denied | critical | error |
| topup | pending, review | Awaiting approval | caution | hold |
| topup | paid | Added | neutral | success |
| topup | rejected | Rejected | critical | error |
| topup | failed | Failed | critical | error |
| topup | expired | Expired | neutral | cancelled |
| cashout | PENDING | Requested | caution | hold |
| cashout | PROCESSING | Sending | notice | in-progress |
| cashout | PAID | Sent | neutral | success |
| cashout | DENIED | Denied | critical | error |
| any | anything else | the value in words ("ON_HOLD" → "On hold") | neutral | unknown |

Motion: when a pill's status changes in place (a live list re-reads the API), the new pill fades
in over 160 ms from 96 % scale; nothing on first draw, under reduced motion or the QA freeze.

## Our states to design

- Every row of the map at md, subtle; every tone bold at lg; each size of one status per tone.
- On paper-1, paper-2, paper-3 (the neutral pill keeps its edge on paper-3).
- In a list: an order row (a link) carrying a pill: rest, hover, focus-visible, active. The pill is
  not interactive itself, so these states belong to the row; the pill must stay legible on the
  row's hover layer.
- A long label at 390 px (never truncated: it wraps the row, not the pill).
- The unknown fallback.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

- A pill is text, not a control: no role, not focusable; its glyph is `aria-hidden`; what is heard
  is the word. Not colour alone: every map row has a glyph and a word, and no two rows of one kind
  share both tone and glyph unless they also mean the same thing.
- Contrast in the browser: every tone's text on its ground 4.5:1 (subtle and bold) on paper-1/2/3;
  the neutral subtle edge 3:1 against paper-3 is not required (the word carries it) but the pill
  must not vanish: its ground or edge differs from every paper.
- `statusMeta` covers every value of every enum in `server/prisma/schema.prisma` (read by the spec,
  so a new enum value without a label fails) and every top-up string in the DB.
- **The real ones, against the local API and DB:**
  1. Top-ups: a buyer asks for two top-ups; the live wallet cell lists `GET /api/wallet/payments`
     with both "Awaiting approval"; an admin approves one and rejects the other; after a re-read the
     pills are "Added" and "Rejected", the DB rows are `paid` and `rejected`, and the balance went up
     by the approved amount only.
  2. An order through its life (a refund is only possible while HELD, `requestRefund`): a seller
     lists an item, the buyer buys it; the buyer's purchases cell shows "Ready for pickup", the
     seller's sales cell "Awaiting pickup", the seller's listings cell "Awaiting pickup" for the
     item (DB: order HELD, item PENDING); the buyer asks for a refund: the order reads "Refund
     requested" and its refund "Requested"; an admin denies it: the refund reads "Denied", the order
     "Completed" and the seller's item "Sold" (DB rows each time, and the seller's payout row).
  3. A cashout: a funded buyer asks for one ("Requested"); an admin denies it ("Denied"); the DB row
     is DENIED and the balance is back.

## Findings while choosing (2026-10-31)

- **HELD is a 24 h hold, not a locker state.** The kiosk's pickup unlocks the door
  (`PERSONAL_CODE_ENTERED`) but writes no status; the order goes COMPLETED when an admin completes
  it, when the hold runs out (`releaseExpiredHolds`), or now when a refund is denied. So COMPLETED
  reads "Completed", never "Picked up" (it may never have been), and HELD reads "Ready for pickup"
  as the scrapped shop's own reading did ("waiting in the locker", `history/page.tsx`).
- **A denied refund never paid the seller** (and left the item PENDING); a late refund left the
  order REFUND_REQUESTED; refund decisions, completion and refund requests raced. Fixed and
  API-tested before this item's code (`fca101a`, `docs/decisions/refund-deny-settles-sale.md`).
  Without it, works check 2 would show the seller's item "Awaiting pickup" forever.

## Reference comparison (review/side-by-side-*.png, read 2026-10-31)

- ref-01 (GOV.UK status tags in a table): **matches its intent.** Each status is a short
  sentence-case word on a tinted ground with dark text of its own hue, in its own column of a list
  ("In a list": four order rows, the pill at the row's end). Colour is spent where GOV.UK spends it:
  "Ready for pickup" and "Refund requested" are tinted, "Completed" and "Refunded" are quiet
  paper. **Differs on purpose:** a glyph before every word (ref-02); 4 px corners, not square; a
  1 px inset edge so a neutral pill keeps its shape on paper-3; no blue "New" (not a status here).
- ref-02 (Carbon status glyphs): **matches.** The glyphs carry Carbon's meanings: ••• in progress
  ("Being checked", "Sending"), the slash for cancelled, removed and expired, × for refused and
  failed, ? for an unmapped value ("On hold"), the check for done. **Differs:** Phosphor's circled
  forms (the shop's icon family) instead of Carbon's bare strokes; no + (no status means add); the
  shop's own meanings (locker, hourglass, return arrow, price tag) where a status is about those.
- ref-03 (Primer StateLabel): **matches.** Glyph first, then the word, in one shape; a dashed circle
  for a draft; the same object read in the reader's terms (a held order is "Ready for pickup" to its
  buyer and "Awaiting pickup" to its seller); a large bold version on a detail title ("Order for the
  Casio calculator"). **Differs:** tight corners, not Primer's full pills (full pills are pressable
  chips here); subtle by default, bold only on a title; done is quiet paper, not Primer's purple.

## Findings while building (2026-10-31)

- The Icon's size is a Tailwind utility (`size-icon-xs`), which outranks `@layer components`; the
  glyph-size rule (12/14/16 px by pill size) is unlayered on purpose. Measured by the works spec
  (glyph boxes 12, 14, 16).
- The harness's row links took the old global link colour (brown titles) until given `text-paper-12`;
  their ring needed `focus-visible:outline-solid` (Tailwind 4's `outline-none` sets
  `--tw-outline-style: none`, which `outline-2` alone inherits): the works spec caught it ("none").
- Pills are not controls, so their hover, focus-visible and active states are the row's: captured on
  the first order row (`shop-elements-status-pill-row-*`).
