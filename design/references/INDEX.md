# Reference index: every item in the redesign, per app

Each app has its own complete set; nothing is shared between shop, admin and kiosk (owner,
2026-10-30). Work order: shop, then admin, then kiosk; inside each app theming, elements,
components, sprites, loading, motion, then pages. The next item does not start until the
current one is **Gated** (`CLAUDE.md` §1.2).

**Refs** = at least two real references saved, `NOTES.md` filled in. **Built** = implemented,
citing its folder. **Works** = its real actions proven end to end against the real API (and
the hardware where it drives hardware). **Gated** = the full §1.2 gate passed, evidence in
`review/`. Every existing page (46: the rows not marked NEW) is **rebuilt with a different layout and new
content, not improved** (owner, 2026-10-30; `CLAUDE.md` §1.2, G13); its `NOTES.md` records
the layout change and the new content, with before/after captures. Rows marked **NEW** are
pages the system does not have today. Where a NEW page says
**NEW ENDPOINT**, the endpoint is built and API-tested first (owner, 2026-10-30: "if something
needs a new endpoint, create them and test it also"), additive only, existing responses unchanged.

# shop

## shop / theming

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| palette | Colour palette, semantic colours | `shop/theming/palette/` | [x] | [x] | [x] | [x] |
| typography | Type families, scale, weights | `shop/theming/typography/` | [x] | [x] | [x] | [x] |
| spacing-radius-shadow | Spacing scale, radii, elevation | `shop/theming/spacing-radius-shadow/` | [x] | [x] | [x] | [x] |
| iconography | Icon style | `shop/theming/iconography/` | [x] | [x] | [x] | [x] |
| imagery | Photo treatment, placeholders, illustration style | `shop/theming/imagery/` | [x] | [x] | [x] | [x] |

## shop / elements

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| button | All variants, sizes, states | `shop/elements/button/` | [x] | [x] | [x] | [x] |
| text-input | Text, password, search, textarea | `shop/elements/text-input/` | [ ] | [ ] | [ ] | [ ] |
| select | Select / dropdown | `shop/elements/select/` | [ ] | [ ] | [ ] | [ ] |
| checkbox-radio-switch | Checkbox, radio, switch | `shop/elements/checkbox-radio-switch/` | [ ] | [ ] | [ ] | [ ] |
| chip-badge | Filter chips, count badges | `shop/elements/chip-badge/` | [ ] | [ ] | [ ] | [ ] |
| status-pill | Order/item/refund status | `shop/elements/status-pill/` | [ ] | [ ] | [ ] | [ ] |
| avatar | User avatar + fallback | `shop/elements/avatar/` | [ ] | [ ] | [ ] | [ ] |
| tooltip | Tooltip / popover | `shop/elements/tooltip/` | [ ] | [ ] | [ ] | [ ] |
| price | Price + service-fee line | `shop/elements/price/` | [ ] | [ ] | [ ] | [ ] |
| code-display | Pickup / seller code | `shop/elements/code-display/` | [ ] | [ ] | [ ] | [ ] |
| rating-stars | Seller rating input and display | `shop/elements/rating-stars/` | [ ] | [ ] | [ ] | [ ] |

## shop / components

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| nav | Top bar + mobile bottom nav | `shop/components/nav/` | [ ] | [ ] | [ ] | [ ] |
| modal | Confirm / form modal | `shop/components/modal/` | [ ] | [ ] | [ ] | [ ] |
| toast | Toasts | `shop/components/toast/` | [ ] | [ ] | [ ] | [ ] |
| item-card | Product card | `shop/components/item-card/` | [ ] | [ ] | [ ] | [ ] |
| filter-bar | Search, category and sort filters | `shop/components/filter-bar/` | [ ] | [ ] | [ ] | [ ] |
| tabs-segmented | Tabs, segmented controls | `shop/components/tabs-segmented/` | [ ] | [ ] | [ ] | [ ] |
| form-layout | Form sections | `shop/components/form-layout/` | [ ] | [ ] | [ ] | [ ] |
| stepper | Sell flow steps | `shop/components/stepper/` | [ ] | [ ] | [ ] | [ ] |
| state-block | Empty / error / offline | `shop/components/state-block/` | [ ] | [ ] | [ ] | [ ] |
| wallet-balance | Balance card + top-up entry | `shop/components/wallet-balance/` | [ ] | [ ] | [ ] | [ ] |
| top-up-form | GCash top-up form and receipt | `shop/components/top-up-form/` | [ ] | [ ] | [ ] | [ ] |
| cashout-form | Cashout request form | `shop/components/cashout-form/` | [ ] | [ ] | [ ] | [ ] |
| receipt-summary | Order / refund receipt | `shop/components/receipt-summary/` | [ ] | [ ] | [ ] | [ ] |
| order-timeline | Order and refund status timeline | `shop/components/order-timeline/` | [ ] | [ ] | [ ] | [ ] |
| review-card | Seller review | `shop/components/review-card/` | [ ] | [ ] | [ ] | [ ] |
| notification-item | One notification row + unread state | `shop/components/notification-item/` | [ ] | [ ] | [ ] | [ ] |
| tutorial | How-it-works modal | `shop/components/tutorial/` | [ ] | [ ] | [ ] | [ ] |
| connection-banner | Offline banner | `shop/components/connection-banner/` | [ ] | [ ] | [ ] | [ ] |
| seller-banner | Become-a-seller prompt | `shop/components/seller-banner/` | [ ] | [ ] | [ ] | [ ] |

## shop / sprites

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| mascot | Mascot poses for the shop | `shop/sprites/mascot/` | [ ] | [ ] | [ ] | [ ] |
| icon-set | Icon set | `shop/sprites/icon-set/` | [ ] | [ ] | [ ] | [ ] |
| empty-state-art | Empty-state illustrations | `shop/sprites/empty-state-art/` | [ ] | [ ] | [ ] | [ ] |
| onboarding-art | Tutorial illustrations | `shop/sprites/onboarding-art/` | [ ] | [ ] | [ ] | [ ] |

## shop / loading

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| boot-loader | First load | `shop/loading/boot-loader/` | [ ] | [ ] | [ ] | [ ] |
| page-loading | Route loading | `shop/loading/page-loading/` | [ ] | [ ] | [ ] | [ ] |
| skeletons | Skeletons | `shop/loading/skeletons/` | [ ] | [ ] | [ ] | [ ] |
| inline-loading | Button / inline | `shop/loading/inline-loading/` | [ ] | [ ] | [ ] | [ ] |

## shop / motion

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| page-transitions | Route transitions | `shop/motion/page-transitions/` | [ ] | [ ] | [ ] | [ ] |
| list-entrance | Grid / list entrance | `shop/motion/list-entrance/` | [ ] | [ ] | [ ] | [ ] |
| topup-success | Top-up approved, wallet credited | `shop/motion/topup-success/` | [ ] | [ ] | [ ] | [ ] |
| wishlist-toggle | Save / unsave item | `shop/motion/wishlist-toggle/` | [ ] | [ ] | [ ] | [ ] |
| toast-motion | Toast in/out | `shop/motion/toast-motion/` | [ ] | [ ] | [ ] | [ ] |
| modal-motion | Modal in/out | `shop/motion/modal-motion/` | [ ] | [ ] | [ ] | [ ] |
| press-feedback | Hover / press / focus | `shop/motion/press-feedback/` | [ ] | [ ] | [ ] | [ ] |
| number-change | Balances and counters changing | `shop/motion/number-change/` | [ ] | [ ] | [ ] | [ ] |

## shop / pages

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| home | / | `shop/pages/home/` | [ ] | [ ] | [ ] | [ ] |
| auth-login | /auth/login | `shop/pages/auth-login/` | [ ] | [ ] | [ ] | [ ] |
| auth-register | /auth/register | `shop/pages/auth-register/` | [ ] | [ ] | [ ] | [ ] |
| browse | /browse | `shop/pages/browse/` | [ ] | [ ] | [ ] | [ ] |
| item-id | /item/[id] | `shop/pages/item-id/` | [ ] | [ ] | [ ] | [ ] |
| sell | /sell | `shop/pages/sell/` | [ ] | [ ] | [ ] | [ ] |
| listings | /listings | `shop/pages/listings/` | [ ] | [ ] | [ ] | [ ] |
| history | /history | `shop/pages/history/` | [ ] | [ ] | [ ] | [ ] |
| wallet | /wallet | `shop/pages/wallet/` | [ ] | [ ] | [ ] | [ ] |
| profile | /profile | `shop/pages/profile/` | [ ] | [ ] | [ ] | [ ] |
| refunds-new | /refunds/new | `shop/pages/refunds-new/` | [ ] | [ ] | [ ] | [ ] |
| error | error boundary | `shop/pages/error/` | [ ] | [ ] | [ ] | [ ] |
| not-found | 404 | `shop/pages/not-found/` | [ ] | [ ] | [ ] | [ ] |
| saved | NEW /saved: wishlist (GET/DELETE /api/wishlist exist, no page today) | `shop/pages/saved/` | [ ] | [ ] | [ ] | [ ] |
| order-id | NEW /history/[id]: order detail, timeline, pickup code (GET /api/orders/:id exists, unused) | `shop/pages/order-id/` | [ ] | [ ] | [ ] | [ ] |
| refund-id | NEW /refunds/[id]: refund status tracker (GET /api/refunds/:id exists, unused) | `shop/pages/refund-id/` | [ ] | [ ] | [ ] | [ ] |
| listing-id | NEW /listings/[id]: own listing, seller code, slot, plan expiry; edit or withdraw (NEW ENDPOINT: PATCH /api/items/:id for the seller, withdraw) | `shop/pages/listing-id/` | [ ] | [ ] | [ ] | [ ] |
| seller-id | NEW /seller/[id]: seller profile and reviews (GET /api/reviews exists) | `shop/pages/seller-id/` | [ ] | [ ] | [ ] | [ ] |
| notifications | NEW /notifications: order ready, refund decided, top-up approved (NEW ENDPOINTS + table: notifications feed, mark read) | `shop/pages/notifications/` | [ ] | [ ] | [ ] | [ ] |
| auth-forgot | NEW /auth/forgot + /auth/reset: password reset (NEW ENDPOINTS + table: reset request, confirm) | `shop/pages/auth-forgot/` | [ ] | [ ] | [ ] | [ ] |
| help | NEW /help: how it works, fees (GET /api/config/platform-fee), refund policy, FAQ | `shop/pages/help/` | [ ] | [ ] | [ ] | [ ] |

# admin

## admin / theming

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| palette | Colour palette, semantic colours | `admin/theming/palette/` | [ ] | [ ] | [ ] | [ ] |
| typography | Type families, scale, weights | `admin/theming/typography/` | [ ] | [ ] | [ ] | [ ] |
| spacing-radius-shadow | Spacing scale, radii, elevation | `admin/theming/spacing-radius-shadow/` | [ ] | [ ] | [ ] | [ ] |
| iconography | Icon style | `admin/theming/iconography/` | [ ] | [ ] | [ ] | [ ] |
| imagery | Photo treatment, placeholders, illustration style | `admin/theming/imagery/` | [ ] | [ ] | [ ] | [ ] |

## admin / elements

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| button | All variants, sizes, states | `admin/elements/button/` | [ ] | [ ] | [ ] | [ ] |
| text-input | Inputs, search, textarea | `admin/elements/text-input/` | [ ] | [ ] | [ ] | [ ] |
| select | Select / dropdown | `admin/elements/select/` | [ ] | [ ] | [ ] | [ ] |
| checkbox-radio-switch | Checkbox, radio, switch | `admin/elements/checkbox-radio-switch/` | [ ] | [ ] | [ ] | [ ] |
| chip-badge | Chips, count badges | `admin/elements/chip-badge/` | [ ] | [ ] | [ ] | [ ] |
| status-pill | Status pills | `admin/elements/status-pill/` | [ ] | [ ] | [ ] | [ ] |
| avatar | User avatar | `admin/elements/avatar/` | [ ] | [ ] | [ ] | [ ] |
| tooltip | Tooltip / popover | `admin/elements/tooltip/` | [ ] | [ ] | [ ] | [ ] |
| date-range | Date range picker for reports | `admin/elements/date-range/` | [ ] | [ ] | [ ] | [ ] |

## admin / components

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| sidebar | Sidebar navigation | `admin/components/sidebar/` | [ ] | [ ] | [ ] | [ ] |
| topbar | Top bar, global search, actions | `admin/components/topbar/` | [ ] | [ ] | [ ] | [ ] |
| modal | Confirm / form modal | `admin/components/modal/` | [ ] | [ ] | [ ] | [ ] |
| drawer | Side drawer | `admin/components/drawer/` | [ ] | [ ] | [ ] | [ ] |
| toast | Toasts | `admin/components/toast/` | [ ] | [ ] | [ ] | [ ] |
| stat-card | KPI card | `admin/components/stat-card/` | [ ] | [ ] | [ ] | [ ] |
| data-table | Table, filters, pagination | `admin/components/data-table/` | [ ] | [ ] | [ ] | [ ] |
| filter-bar | Filters and search | `admin/components/filter-bar/` | [ ] | [ ] | [ ] | [ ] |
| tabs-segmented | Tabs | `admin/components/tabs-segmented/` | [ ] | [ ] | [ ] | [ ] |
| form-layout | Settings forms | `admin/components/form-layout/` | [ ] | [ ] | [ ] | [ ] |
| state-block | Empty / error | `admin/components/state-block/` | [ ] | [ ] | [ ] | [ ] |
| charts | Charts (shadcn/Recharts) | `admin/components/charts/` | [ ] | [ ] | [ ] | [ ] |
| event-timeline | Order / locker event history | `admin/components/event-timeline/` | [ ] | [ ] | [ ] | [ ] |
| photo-compare | Drop-off vs return photo comparison | `admin/components/photo-compare/` | [ ] | [ ] | [ ] | [ ] |
| device-card | ESP32 / camera server status | `admin/components/device-card/` | [ ] | [ ] | [ ] | [ ] |
| slide-preview | Kiosk ad slide preview | `admin/components/slide-preview/` | [ ] | [ ] | [ ] | [ ] |
| alert-feed | Attendant alerts from the kiosk | `admin/components/alert-feed/` | [ ] | [ ] | [ ] | [ ] |
| connection-banner | Live connection banner | `admin/components/connection-banner/` | [ ] | [ ] | [ ] | [ ] |

## admin / sprites

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| logo-mark | Admin logo mark | `admin/sprites/logo-mark/` | [ ] | [ ] | [ ] | [ ] |
| icon-set | Icon set | `admin/sprites/icon-set/` | [ ] | [ ] | [ ] | [ ] |
| empty-state-art | Empty-state illustrations | `admin/sprites/empty-state-art/` | [ ] | [ ] | [ ] | [ ] |

## admin / loading

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| boot-loader | First load | `admin/loading/boot-loader/` | [ ] | [ ] | [ ] | [ ] |
| page-loading | Route loading | `admin/loading/page-loading/` | [ ] | [ ] | [ ] | [ ] |
| skeletons | Table / card skeletons | `admin/loading/skeletons/` | [ ] | [ ] | [ ] | [ ] |
| chart-loading | Chart placeholders | `admin/loading/chart-loading/` | [ ] | [ ] | [ ] | [ ] |
| inline-loading | Button / inline | `admin/loading/inline-loading/` | [ ] | [ ] | [ ] | [ ] |

## admin / motion

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| page-transitions | Route transitions | `admin/motion/page-transitions/` | [ ] | [ ] | [ ] | [ ] |
| drawer-motion | Drawer in/out | `admin/motion/drawer-motion/` | [ ] | [ ] | [ ] | [ ] |
| toast-motion | Toast in/out | `admin/motion/toast-motion/` | [ ] | [ ] | [ ] | [ ] |
| live-update | A row or KPI updating live | `admin/motion/live-update/` | [ ] | [ ] | [ ] | [ ] |
| status-pulse | Online / live status | `admin/motion/status-pulse/` | [ ] | [ ] | [ ] | [ ] |
| press-feedback | Hover / press / focus | `admin/motion/press-feedback/` | [ ] | [ ] | [ ] | [ ] |
| number-change | KPIs changing | `admin/motion/number-change/` | [ ] | [ ] | [ ] | [ ] |

## admin / pages

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| auth-login | /auth/login | `admin/pages/auth-login/` | [ ] | [ ] | [ ] | [ ] |
| overview | /overview | `admin/pages/overview/` | [ ] | [ ] | [ ] | [ ] |
| money | /money | `admin/pages/money/` | [ ] | [ ] | [ ] | [ ] |
| transactions | /transactions | `admin/pages/transactions/` | [ ] | [ ] | [ ] | [ ] |
| refunds | /refunds | `admin/pages/refunds/` | [ ] | [ ] | [ ] | [ ] |
| top-ups | /top-ups | `admin/pages/top-ups/` | [ ] | [ ] | [ ] | [ ] |
| cashouts | /cashouts | `admin/pages/cashouts/` | [ ] | [ ] | [ ] | [ ] |
| lockers | /lockers | `admin/pages/lockers/` | [ ] | [ ] | [ ] | [ ] |
| monitor | /monitor | `admin/pages/monitor/` | [ ] | [ ] | [ ] | [ ] |
| kiosk-ads | /kiosk-ads | `admin/pages/kiosk-ads/` | [ ] | [ ] | [ ] | [ ] |
| listings | /listings | `admin/pages/listings/` | [ ] | [ ] | [ ] | [ ] |
| users | /users | `admin/pages/users/` | [ ] | [ ] | [ ] | [ ] |
| reports | /reports | `admin/pages/reports/` | [ ] | [ ] | [ ] | [ ] |
| audit | /audit | `admin/pages/audit/` | [ ] | [ ] | [ ] | [ ] |
| settings | /settings | `admin/pages/settings/` | [ ] | [ ] | [ ] | [ ] |
| analytics-orders | /analytics/orders | `admin/pages/analytics-orders/` | [ ] | [ ] | [ ] | [ ] |
| analytics-verification | /analytics/verification | `admin/pages/analytics-verification/` | [ ] | [ ] | [ ] | [ ] |
| analytics-inventory | /analytics/inventory | `admin/pages/analytics-inventory/` | [ ] | [ ] | [ ] | [ ] |
| error | error boundary | `admin/pages/error/` | [ ] | [ ] | [ ] | [ ] |
| not-found | 404 | `admin/pages/not-found/` | [ ] | [ ] | [ ] | [ ] |
| orders | NEW /orders: every order, filters (GET /api/orders/admin/all exists) | `admin/pages/orders/` | [ ] | [ ] | [ ] | [ ] |
| order-id | NEW /orders/[id]: detail, events, complete (GET /api/orders/:id, POST /:id/complete exist) | `admin/pages/order-id/` | [ ] | [ ] | [ ] | [ ] |
| user-id | NEW /users/[id]: profile, wallet, purchases, sales, verify (GET /api/users/admin/:id exists, unused) | `admin/pages/user-id/` | [ ] | [ ] | [ ] | [ ] |
| refund-id | NEW /refunds/[id]: decision page with drop-off vs return photos (GET /api/refunds/:id and /api/lockers/:slotId/captures exist, unused) | `admin/pages/refund-id/` | [ ] | [ ] | [ ] | [ ] |
| locker-id | NEW /lockers/[slotId]: slot detail, event history, captures (GET /api/lockers/:slotId, /events, /captures exist; no client) | `admin/pages/locker-id/` | [ ] | [ ] | [ ] | [ ] |
| listing-id | NEW /listings/[id]: item detail, approve, reject with reason (NEW ENDPOINT: reject with reason) | `admin/pages/listing-id/` | [ ] | [ ] | [ ] | [ ] |
| alerts | NEW /alerts: attendant calls from the kiosk, acknowledge (NEW ENDPOINTS + table, live over WS) | `admin/pages/alerts/` | [ ] | [ ] | [ ] | [ ] |
| analytics-sales | NEW /analytics/sales (GET /api/reports/sales exists, no client) | `admin/pages/analytics-sales/` | [ ] | [ ] | [ ] | [ ] |
| analytics-commissions | NEW /analytics/commissions (GET /api/reports/commissions exists, no client) | `admin/pages/analytics-commissions/` | [ ] | [ ] | [ ] | [ ] |
| analytics-refunds | NEW /analytics/refunds (GET /api/reports/refunds exists, no client) | `admin/pages/analytics-refunds/` | [ ] | [ ] | [ ] | [ ] |
| analytics-payouts | NEW /analytics/payouts (GET /api/reports/payouts exists, no client) | `admin/pages/analytics-payouts/` | [ ] | [ ] | [ ] | [ ] |

# kiosk

## kiosk / theming

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| palette | Colour palette, semantic colours | `kiosk/theming/palette/` | [ ] | [ ] | [ ] | [ ] |
| typography | Type families, scale, weights | `kiosk/theming/typography/` | [ ] | [ ] | [ ] | [ ] |
| spacing-radius-shadow | Spacing scale, radii, elevation | `kiosk/theming/spacing-radius-shadow/` | [ ] | [ ] | [ ] | [ ] |
| iconography | Icon style | `kiosk/theming/iconography/` | [ ] | [ ] | [ ] | [ ] |
| imagery | Photo treatment, placeholders, illustration style | `kiosk/theming/imagery/` | [ ] | [ ] | [ ] | [ ] |

## kiosk / elements

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| button | Large touch buttons, all states | `kiosk/elements/button/` | [ ] | [ ] | [ ] | [ ] |
| text-input | Touch inputs | `kiosk/elements/text-input/` | [ ] | [ ] | [ ] | [ ] |
| chip-badge | Category chips | `kiosk/elements/chip-badge/` | [ ] | [ ] | [ ] | [ ] |
| status-pill | Status pills | `kiosk/elements/status-pill/` | [ ] | [ ] | [ ] | [ ] |
| price | Price + fee line | `kiosk/elements/price/` | [ ] | [ ] | [ ] | [ ] |
| code-display | Code character boxes | `kiosk/elements/code-display/` | [ ] | [ ] | [ ] | [ ] |
| qr-code | QR block | `kiosk/elements/qr-code/` | [ ] | [ ] | [ ] | [ ] |

## kiosk / components

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| screen-header | Header + steps strip | `kiosk/components/screen-header/` | [ ] | [ ] | [ ] | [ ] |
| keypad | On-screen alphanumeric keypad | `kiosk/components/keypad/` | [ ] | [ ] | [ ] | [ ] |
| item-card | Product tile | `kiosk/components/item-card/` | [ ] | [ ] | [ ] | [ ] |
| overlay | Full-screen overlay / tutorial | `kiosk/components/overlay/` | [ ] | [ ] | [ ] | [ ] |
| toast | Toasts at kiosk scale | `kiosk/components/toast/` | [ ] | [ ] | [ ] | [ ] |
| camera-capture | Viewfinder and capture | `kiosk/components/camera-capture/` | [ ] | [ ] | [ ] | [ ] |
| locker-unlock | Locker door, Open-locker button, 5 s countdown | `kiosk/components/locker-unlock/` | [ ] | [ ] | [ ] | [ ] |
| receipt-summary | Order summary / receipt | `kiosk/components/receipt-summary/` | [ ] | [ ] | [ ] | [ ] |
| state-block | Empty / error / out of service | `kiosk/components/state-block/` | [ ] | [ ] | [ ] | [ ] |
| idle-prompt | Idle-timeout prompt | `kiosk/components/idle-prompt/` | [ ] | [ ] | [ ] | [ ] |
| connection-banner | Offline banner | `kiosk/components/connection-banner/` | [ ] | [ ] | [ ] | [ ] |

## kiosk / sprites

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| mascot | Mascot poses at kiosk scale | `kiosk/sprites/mascot/` | [ ] | [ ] | [ ] | [ ] |
| icon-set | Icon set | `kiosk/sprites/icon-set/` | [ ] | [ ] | [ ] | [ ] |
| attract-art | Idle-screen artwork | `kiosk/sprites/attract-art/` | [ ] | [ ] | [ ] | [ ] |
| instruction-art | How to place / take an item | `kiosk/sprites/instruction-art/` | [ ] | [ ] | [ ] | [ ] |

## kiosk / loading

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| boot-loader | First load | `kiosk/loading/boot-loader/` | [ ] | [ ] | [ ] | [ ] |
| screen-loading | Screen loading | `kiosk/loading/screen-loading/` | [ ] | [ ] | [ ] | [ ] |
| inline-loading | Button / inline | `kiosk/loading/inline-loading/` | [ ] | [ ] | [ ] | [ ] |

## kiosk / motion

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| screen-transitions | Forward / back / reset | `kiosk/motion/screen-transitions/` | [ ] | [ ] | [ ] | [ ] |
| attract-loop | Idle attract loop | `kiosk/motion/attract-loop/` | [ ] | [ ] | [ ] | [ ] |
| code-entry-feedback | Typed / accepted / rejected | `kiosk/motion/code-entry-feedback/` | [ ] | [ ] | [ ] | [ ] |
| unlock-countdown | Locker open 5 s | `kiosk/motion/unlock-countdown/` | [ ] | [ ] | [ ] | [ ] |
| capture-countdown | 3-2-1 capture | `kiosk/motion/capture-countdown/` | [ ] | [ ] | [ ] | [ ] |
| success-celebration | Task done | `kiosk/motion/success-celebration/` | [ ] | [ ] | [ ] | [ ] |
| idle-warning | Idle timeout warning | `kiosk/motion/idle-warning/` | [ ] | [ ] | [ ] | [ ] |
| press-feedback | Touch press feedback | `kiosk/motion/press-feedback/` | [ ] | [ ] | [ ] | [ ] |

## kiosk / pages

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| welcome | /welcome | `kiosk/pages/welcome/` | [ ] | [ ] | [ ] | [ ] |
| buy | /buy (pickup code) | `kiosk/pages/buy/` | [ ] | [ ] | [ ] | [ ] |
| buy-login | /buy/login | `kiosk/pages/buy-login/` | [ ] | [ ] | [ ] | [ ] |
| buy-browse | /buy/browse | `kiosk/pages/buy-browse/` | [ ] | [ ] | [ ] | [ ] |
| buy-item-id | /buy/item/[id] | `kiosk/pages/buy-item-id/` | [ ] | [ ] | [ ] | [ ] |
| buy-confirm | /buy/confirm | `kiosk/pages/buy-confirm/` | [ ] | [ ] | [ ] | [ ] |
| buy-success | /buy/success (open locker) | `kiosk/pages/buy-success/` | [ ] | [ ] | [ ] | [ ] |
| sell-code | /sell/code | `kiosk/pages/sell-code/` | [ ] | [ ] | [ ] | [ ] |
| sell-slot | /sell/slot (open locker) | `kiosk/pages/sell-slot/` | [ ] | [ ] | [ ] | [ ] |
| sell-place | /sell/place (photo) | `kiosk/pages/sell-place/` | [ ] | [ ] | [ ] | [ ] |
| return | /return | `kiosk/pages/return/` | [ ] | [ ] | [ ] | [ ] |
| error | error boundary | `kiosk/pages/error/` | [ ] | [ ] | [ ] | [ ] |
| not-found | 404 | `kiosk/pages/not-found/` | [ ] | [ ] | [ ] | [ ] |
| help | NEW /help: how it works, what each code is, call an attendant (NEW ENDPOINT: attendant alert, shared with admin /alerts) | `kiosk/pages/help/` | [ ] | [ ] | [ ] | [ ] |
| out-of-service | NEW out-of-service screen when the locker board or API is down | `kiosk/pages/out-of-service/` | [ ] | [ ] | [ ] | [ ] |
| my-orders | NEW /buy/orders: after login, orders ready for pickup, open without typing the code (GET /api/orders/my/purchases exists) | `kiosk/pages/my-orders/` | [ ] | [ ] | [ ] | [ ] |
| my-listings | NEW /sell/listings: after login, listings to drop off, open without typing the code (GET /api/items/my/listings exists) | `kiosk/pages/my-listings/` | [ ] | [ ] | [ ] | [ ] |
