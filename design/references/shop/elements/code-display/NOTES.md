# shop/elements/code-display

Pickup / seller code

Status: 4 references saved, each opened and checked: design only, no page around it.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-govuk-panel-reference.png (1980x720) | https://design-system.service.gov.uk/components/panel/default/index.html | GOV.UK Design System, Panel: confirmation with a reference number | 2026-11-01 | yes, design only: the Panel example alone, a green box with "Application complete" and "Your reference number HDJ2123F", the number bold on its own line; no docs page around it |
| ref-02-carbon-snippet-copied.png (1152x648) | https://s3.us-south.cloud-object-storage.appdomain.cloud/cxp-prod-payload-cms/code-snippet-usage-4.png | Carbon Design System (IBM), Code snippet: copy button and its feedback | 2026-11-01 | yes, design only: Carbon's own figure, a grey multi-line code snippet with its copy button pressed and the "Copied to clipboard" tooltip under it, "Show more" at the bottom; white figure margin only |
| ref-03-apple-boarding-pass.png (686x1006) | https://developer.apple.com/tutorials/images/com.apple.HIG/wallet-passes-types-airline-boarding@2x.png | Apple Human Interface Guidelines, Wallet: airline boarding pass | 2026-11-01 | yes, design only: the pass alone, a blue airline boarding pass (notches at the perforation, "SFO" and "NRT" as giant letters, small-caps labels over BOARDS / TERM / GATE / GROUP / SEAT, a QR code) |
| ref-04-apple-pickup-details.png (536x1162) | https://developer.apple.com/tutorials/images/com.apple.HIG/wallet-ot-status-pickup-details@2x.png | Apple Human Interface Guidelines, Wallet order tracking: ready for pickup | 2026-11-01 | yes, design only: Apple's figure of an order screen on iPhone (the phone's status bar is part of the figure): "Ready for Pickup", "Today from 9:00 AM - 2:00 PM", a black "Barcode" button, the pickup place, the items; no docs site around it |

Ruled out while choosing (2026-11-01): Carbon's inline snippet figure (`code-snippet-usage-6`:
a mocked product page with a sidebar around it), Carbon's single-line snippet (`usage-9`, a
terminal command, nothing ref-02 lacks), Apple's other passes (the boarding pass already has the
labelled-field row). Our scrapped UI never counts.

## What the real app needs (measured 2026-11-01: the code, the API and the local DB)

- **Two codes, two owners.** Both are 6 characters from `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`
  (`server/src/utils/codeGenerator.ts`): no 0/O and no 1/I, so the code needs no mono face to be
  told apart. The kiosk takes either on a 32-key keypad into six boxes
  (`client/kiosk/components/unithrift/alpha-keypad.tsx`).
  - `personalCode` (the buyer's, on an order): `POST /api/orders/verify-personal-code` opens the
    order's locker while the order is **HELD** (the pickup, 24 h from purchase: `holdEndsAt`; then
    the hold release settles the sale) and while it is **REFUND_REQUESTED** (bringing it back).
    Any other status: the code opens nothing.
  - `sellerCode` (the seller's, on an item): `POST /api/items/verify-seller-code` opens the item's
    locker only while the item is **ACTIVE**. DRAFT: not yet; PENDING, SOLD, REMOVED: no more.
- **Who may see which.** The seller's code is only in the seller's own responses (create,
  `/my/listings`, their own detail; fixed 2026-10-26). **Found today: the buyer's code was sent to
  the seller** on `/orders/my/sales`, `/orders/:id` and `/refunds/:id`, so a seller could open the
  locker and take back a paid item. Fixed first (`db878fd`,
  docs/decisions/personal-code-hidden-from-seller.md, api-audit personal-code-exposure). The
  element never renders a code the API did not send to this reader.
- The local DB: lockers `S-01` to `S-06`; 1 REFUND_REQUESTED order, 42 COMPLETED, 88 REFUNDED;
  1 ACTIVE item, 3 PENDING, 59 SOLD.
- Today the old pages show the pickup code in a toast after buying ("use code: K7Q2MX") and as a
  mono row in history's order card (for sales too, now hidden when absent); the seller's code
  only in /sell's success state.

## What we take

- ref-03 (Apple boarding pass): **a code you carry to a machine reads like a ticket**: one card,
  notches at a perforation splitting the code from its details, the code as the biggest thing on
  it, and **small-caps labels over short values in a row** (GATE G9, SEAT 17C). Ours: a paper
  ticket, notches cut out with a mask (any page colour shows through), a dashed perforation, the
  code at the top, then LOCKER `S-03` and OPEN UNTIL `Mon 2 Nov, 3:00 PM` as labelled fields.
- ref-01 (GOV.UK Panel): **the code is bold, on its own line, under a plain label naming it**
  ("Your reference number" / HDJ2123F). Ours: "Pickup code" (or "Return code", "Drop-off code")
  as the label, then the six characters in Figtree 700, tabular, letter-spaced, in two groups of
  three (`K7Q 2MX`): read in two glances, typed in two goes. The gap is spacing, not a space: a
  copy is `K7Q2MX`.
- ref-02 (Carbon code snippet, copied): **copying answers at the button that did it**, then goes
  back. Ours: "Copy code" with the copy glyph becomes "Copied" with a check for 2 s, announced in a
  polite live region. If the browser refuses the clipboard, the code is selected and the button
  says "Press Ctrl+C to copy".
- ref-04 (Apple pickup details): **"ready for pickup" goes with when and where**. Ours: the line
  under the ticket says what the code does now, in words: "Opens locker S-03 at the kiosk until
  Mon 2 Nov, 3:00 PM."

## What we deliberately do not take

- ref-03: the QR code and the airline's blue. The kiosk has a keypad and no scanner, so a QR would
  promise something the hardware cannot do (G5). The ticket stays on our paper.
- ref-01: GOV.UK's full-width green panel: green says "success" and a pickup code is a working
  credential, not a celebration; and centred text. Left aligned, like the fields under it.
- ref-02: the tooltip as the only feedback (it does not show on a tap, the shop's main input), the
  grey code-block look and a monospace face (our charset already has no 0/O or 1/I).
- ref-04: the black full-width "Barcode" button: there is nothing to scan.
- Hiding the code behind "Show": the code is only ever sent to its owner, on their own screen, and
  the moment they need it is at the kiosk with their phone in one hand.

## The element to build (shop only)

`client/shop/components/code-display/` (`code-display.tsx`, `code-display.css`).

| Export | What | Notes |
|---|---|---|
| `CODE_CHARSET`, `isCode(s)` | the server's charset, a 6-char check | a malformed code is never drawn as a ticket |
| `CodeChars` | the six characters, 3 + 3 | `size` md (28 px) · lg (40 px); screen readers hear them one by one |
| `CodeTicket` | the ticket | `code`, `role` pickup · return · dropoff, `state` live · waiting · late · closed, `slotId?`, `until?`, `note`; the copy button unless closed |
| `CopyCodeButton` | copy with its feedback | idle, copied, failed (select + hint) |
| `CodeInline` | a code in a row ("Code K7Q 2MX") | lists of orders and listings |
| `CodeTicketSkeleton` | loading | the ticket's box, still bars |
| `orderTicket(order, now)` | an order (the buyer's) to ticket props | `null` without a `personalCode` (the seller's view); HELD pickup, REFUND_REQUESTED return, else closed with why |
| `listingTicket(item)` | an item (the seller's) to ticket props | `null` without a `sellerCode`; DRAFT waiting, ACTIVE drop-off, else closed with why |
| `formatDeadline(iso)` | "Mon 2 Nov, 3:00 PM" | en-PH, `Asia/Manila` (campus time, whatever the phone says) |

## Our states to design

- Pickup (live) with locker and deadline; pickup past its deadline but not yet settled (late),
  return (live), drop-off (live), drop-off waiting (DRAFT), closed (completed, refunded,
  cancelled, sold, removed): the characters muted, no copy button.
- Sizes md, lg; at 390 px the code and both fields fit (the fields wrap under each other).
- Copy button: rest, hover, focus-visible, active, copied, failed.
- `CodeInline`; the skeleton.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

1. **Buyer, against the local API and DB** (`?live=purchases`, signed in as a throwaway buyer): a
   throwaway seller lists an item and the buyer buys it. The ticket shows the order's
   `personalCode` from the DB, its `slotId` and its `holdEndsAt` in Manila time; "Copy code" puts
   exactly the 6 characters on the clipboard, and that text is accepted by
   `verify-personal-code` (with `open: false`: no locker moves) for this order. The buyer's page
   never contains the item's `sellerCode`. The buyer asks for a refund: after a re-read the same
   code is a return ticket. An admin approves it: the ticket is closed ("Refunded") and the API
   now refuses the code.
2. **Seller** (`?live=listings` and `?live=sales`, signed in as the seller): a DRAFT listing shows
   a waiting ticket with its `sellerCode`; once activated, a drop-off ticket with its locker, and
   the copied code is accepted by `verify-seller-code` (`open: false`). After the sale the listing
   ticket is closed, and the seller's sales view contains no pickup code at all (the DB's
   `personalCode` is not in the page).
3. Copy refused by the browser: the code is selected and the hint shows; keyboard: Tab reaches
   "Copy code", Enter copies.

## Reference comparison (review/side-by-side-*.png, read 2026-11-01)

- ref-03 (Apple boarding pass): **matches its intent.** A ticket with notches at a perforation
  (cut with a mask, the paper-6 outline traced around them), the code the biggest thing on it, and
  small-caps labels over short values in a row (LOCKER S-03, OPEN UNTIL Mon 2 Nov, 3:00 PM, as
  GATE G9, SEAT 17C). **Differs on purpose:** our paper, not the airline's blue; no QR (the kiosk
  has a keypad, no scanner); the code at 40 px, not the pass's 90 px airport codes, so the copy
  button fits beside it at 390 px.
- ref-01 (GOV.UK panel): **matches.** A plain label naming the thing ("Pickup code" as "Your
  reference number"), then the code bold on its own line. **Differs:** left aligned and on paper,
  not a centred green panel (a working credential is not a celebration); the code split 3 + 3.
- ref-02 (Carbon snippet, copied): **matches.** Copying answers at the button that did it, then
  goes back. **Differs:** the label changes ("Copied" with a check) instead of a tooltip, which a
  tap never shows; the code is Figtree, not a mono block; a refused clipboard selects the code and
  says how to copy it, which Carbon does not cover.
- ref-04 (Apple pickup details): **matches.** "Ready for pickup" goes with when and where: the note
  under the ticket says what the code does now ("Opens locker S-03 at the kiosk until Mon 2 Nov,
  3:00 PM."). **Differs:** no "Barcode" button; the place is a locker, not an address.

## Findings while building (2026-11-01)

- **Security: the seller received the buyer's pickup code** on `/orders/my/sales`, `/orders/:id`
  and `/refunds/:id`, enough to open the locker and take back a paid item. Fixed before the element
  (`db878fd`, docs/decisions/personal-code-hidden-from-seller.md, api-audit
  personal-code-exposure: fails on the old code, passes now). Owner told (CLAUDE.md §7.3). The old
  history page hides its pickup-code row on sales; `ApiOrder.personalCode` is optional now.
- The server's charset has no 0/O or 1/I, so the typography item's open question (a mono face for
  codes) closes with no third family: Figtree 700, tabular, letter-spaced.
- Deadlines are formatted in `Asia/Manila`: a locker closes on campus time, and the captures stay
  the same on any machine.
- A blurred drop-shadow outline vanished at the notches; four 1 px offsets draw the raised
  surface's ring around the masked shape.
- The icon map gained `copy` (Phosphor Copy); iconography baselines re-made with `=all` and diffed
  with HEAD: only the map grid changed (the cells after `pickup-code` move one place; 768 is one row
  taller).
