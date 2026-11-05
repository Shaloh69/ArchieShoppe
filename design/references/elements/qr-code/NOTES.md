# elements/qr-code

QR block: the kiosk shows a QR a phone scans to open the shop (sign up, top up, see an order) instead of typing a URL on
the touchscreen. Kiosk only: the shop runs on the phone itself.

Status: references saved and checked by eye 2026-11-06.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-antd-qrcode-status.png (1365x1200) | https://ant.design/components/qr-code | Ant Design, QRCode component: status demo (active, expired, loading, scanned) | 2026-11-05 | yes, design only: three QR cards from the status demo, cropped to the demo (the caption strip under it trimmed): loading (faded code, spinner on it), expired (faded code, "QR code expired" + Refresh on it), scanned (faded code, "Scanned"); each a white card with a hairline border and a quiet radius |
| ref-02-antd-qrcode-icon.png (1127x1127) | https://ant.design/components/qr-code | Ant Design, QRCode component: with icon demo | 2026-11-05 | yes, design only: one active QR code cropped to its own card: black modules on white, a generous quiet zone inside a hairline-bordered rounded card, a brand mark in a cleared centre |

## What we take

- ref-01: a QR's states drawn on the code itself: loading (faded code + spinner), expired (faded code + reason + Refresh),
  scanned (faded code + a word). The code keeps its place, so the layout never jumps.
- ref-02: the active code on a plain white card with a generous quiet zone (scanners need it) and a small mark in a
  cleared centre (error-correction level high enough for it).

## What we deliberately do not take

- Ant's blue and its Refresh link style: our palette and `elements/button` at kiosk scale.
- A coloured or gradient code: black on white scans best under the kiosk's lights and on cheap phone cameras.

## Our states to design

Active (code + one line saying what it opens, the short URL under it for people who cannot scan); loading (the target URL not
known yet); unavailable (no public URL configured: says so, never shows a dead code); reduced motion. At least 320 px square
at kiosk scale with a 4-module quiet zone.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

The code decodes (a Playwright test decodes the rendered canvas/SVG with a QR decoder) to exactly the configured shop URL for
that screen; the printed short URL matches it; with no URL configured the unavailable state shows and no code is drawn.

## Reference comparison

Verdict (2026-11-06, `review/side-by-side-ref-0*.png` and `current-1080x1920.png` read): takes ref-02's active code (black on
white, a quiet zone inside a hairline-bordered rounded card, a mark in a cleared centre) and ref-01's idea that a state is
drawn where the code sits so the layout never jumps (loading keeps the card and shows a still plate). Differs on purpose: no
expired/refresh or scanned states (the kiosk's codes are fixed shop URLs, nothing expires or is polled), an unavailable
state instead (no URL configured: no code drawn, says to ask the attendant), a caption with what scanning does and the short
URL under the card, our palette. Works: each rendered code is decoded by jsQR from its screenshot (centre mark included) to
exactly its URL, and the configured cell to the kiosk's own NEXT_PUBLIC_SHOP_URL.
