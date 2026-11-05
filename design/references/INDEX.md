# Reference index: every item in the redesign (one overall template)

**Owner ruling, 2026-11-04, supersedes the per-app sets of 2026-10-30:** there is **one overall
template**, not a set per app (to save time). The **shop** sets below (theming, elements,
components, sprites, loading, motion) are that template: the kiosk and the new admin pages use
them and do not gather their own. The **revamp** (every page rebuilt with a different layout and
new content, `CLAUDE.md` Â§1.2, G13) applies to **shop and kiosk only**; **admin is not revamped**:
its existing pages keep their current look and stay in the full regression suite (visual, works,
typecheck, `next build`), and its **new** pages are built from the template. Rows marked **â€”** are
not built separately: the note in the row says what covers them. **One flat folder tree** (owner,
2026-11-04): an item lives in `design/references/<kind>/<item>/`, a page in `pages/<app>-<route>/`; the
Folder column below is that path. An item with `"reuses": [...]` in
its `gate.json` needs no reference images of its own (`qa/scripts/gate.ts` step 1 checks that each
named item passed its gate instead). Full record: `docs/decisions/one-template-shop-kiosk-revamp.md`.

Work order: shop (the template), then kiosk, then the new admin pages. The next item does not
start until the current one is **Gated** (`CLAUDE.md` Â§1.2).

**Refs** = at least two real references saved, `NOTES.md` filled in (or `reuses` set). **Built** =
implemented, citing its folder. **Works** = its real actions proven end to end against the real API
(and the hardware where it drives hardware). **Gated** = the full Â§1.2 gate passed, evidence in
`review/`. Every existing **shop and kiosk** page (the rows not marked NEW) is **rebuilt with a
different layout and new content, not improved** (owner, 2026-10-30; `CLAUDE.md` Â§1.2, G13); its
`NOTES.md` records the layout change and the new content, with before/after captures. Rows marked
**NEW** are pages the system does not have today, in any of the three apps. Where a NEW page says
**NEW ENDPOINT**, the endpoint is built and API-tested first (owner, 2026-10-30: "if something
needs a new endpoint, create them and test it also"), additive only, existing responses unchanged.

# the template (shop), and the shop pages

## template / theming

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| palette | Colour palette, semantic colours | `theming/palette/` | [x] | [x] | [x] | [x] |
| typography | Type families, scale, weights | `theming/typography/` | [x] | [x] | [x] | [x] |
| spacing-radius-shadow | Spacing scale, radii, elevation | `theming/spacing-radius-shadow/` | [x] | [x] | [x] | [x] |
| iconography | Icon style | `theming/iconography/` | [x] | [x] | [x] | [x] |
| imagery | Photo treatment, placeholders, illustration style | `theming/imagery/` | [x] | [x] | [x] | [x] |

## template / elements

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| button | All variants, sizes, states | `elements/button/` | [x] | [x] | [x] | [x] |
| text-input | Text, password, search, textarea | `elements/text-input/` | [x] | [x] | [x] | [x] |
| select | Select / dropdown | `elements/select/` | [x] | [x] | [x] | [x] |
| checkbox-radio-switch | Checkbox, radio, switch | `elements/checkbox-radio-switch/` | [x] | [x] | [x] | [x] |
| chip-badge | Filter chips, count badges | `elements/chip-badge/` | [x] | [x] | [x] | [x] |
| status-pill | Order/item/refund status | `elements/status-pill/` | [x] | [x] | [x] | [x] |
| avatar | User avatar + fallback | `elements/avatar/` | [x] | [x] | [x] | [x] |
| tooltip | Tooltip / popover | `elements/tooltip/` | [x] | [x] | [x] | [x] |
| price | Price + service-fee line | `elements/price/` | [x] | [x] | [x] | [x] |
| code-display | Pickup / seller code | `elements/code-display/` | [x] | [x] | [x] | [x] |
| rating-stars | Seller rating input and display | `elements/rating-stars/` | [x] | [x] | [x] | [x] |

## template / components

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| nav | Top bar + mobile bottom nav | `components/nav/` | [x] | [x] | [x] | [x] |
| modal | Confirm / form modal | `components/modal/` | [x] | [x] | [x] | [x] |
| toast | Toasts | `components/toast/` | [x] | [x] | [x] | [x] |
| item-card | Product card | `components/item-card/` | [x] | [x] | [x] | [x] |
| filter-bar | Search, category and sort filters | `components/filter-bar/` | [x] | [x] | [x] | [x] |
| tabs-segmented | Tabs, segmented controls | `components/tabs-segmented/` | [x] | [x] | [x] | [x] |
| form-layout | Form sections | `components/form-layout/` | [x] | [x] | [x] | [x] |
| stepper | Sell flow steps | `components/stepper/` | [x] | [x] | [x] | [x] |
| state-block | Empty / error / offline | `components/state-block/` | [x] | [x] | [x] | [x] |
| wallet-balance | Balance card + top-up entry | `components/wallet-balance/` | [x] | [x] | [x] | [x] |
| top-up-form | GCash top-up form and receipt | `components/top-up-form/` | [x] | [x] | [x] | [x] |
| cashout-form | Cashout request form | `components/cashout-form/` | [x] | [x] | [x] | [x] |
| receipt-summary | Order / refund receipt | `components/receipt-summary/` | [x] | [x] | [x] | [x] |
| order-timeline | Order and refund status timeline | `components/order-timeline/` | [x] | [x] | [x] | [x] |
| review-card | Seller review | `components/review-card/` | [x] | [x] | [x] | [x] |
| notification-item | One notification row + unread state | `components/notification-item/` | [x] | [x] | [x] | [x] |
| tutorial | How-it-works modal | `components/tutorial/` | [x] | [x] | [x] | [x] |
| connection-banner | Offline banner | `components/connection-banner/` | [x] | [x] | [x] | [x] |
| seller-banner | Become-a-seller prompt | `components/seller-banner/` | [x] | [x] | [x] | [x] |

## template / sprites

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| mascot | Mascot poses for the shop | `sprites/mascot/` | [x] | [x] | [x] | [x] |
| icon-set | Icon set | `sprites/icon-set/` | [x] | [x] | [x] | [x] |
| empty-state-art | Empty-state illustrations | `sprites/empty-state-art/` | [x] | [x] | [x] | [ ] |
| onboarding-art | Tutorial illustrations | `sprites/onboarding-art/` | [ ] | [ ] | [ ] | [ ] |

## template / loading

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| boot-loader | First load | `loading/boot-loader/` | [ ] | [ ] | [ ] | [ ] |
| page-loading | Route loading | `loading/page-loading/` | [ ] | [ ] | [ ] | [ ] |
| skeletons | Skeletons | `loading/skeletons/` | [ ] | [ ] | [ ] | [ ] |
| inline-loading | Button / inline | `loading/inline-loading/` | [ ] | [ ] | [ ] | [ ] |

## template / motion

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| page-transitions | Route transitions | `motion/page-transitions/` | [ ] | [ ] | [ ] | [ ] |
| list-entrance | Grid / list entrance | `motion/list-entrance/` | [ ] | [ ] | [ ] | [ ] |
| topup-success | Top-up approved, wallet credited | `motion/topup-success/` | [ ] | [ ] | [ ] | [ ] |
| wishlist-toggle | Save / unsave item | `motion/wishlist-toggle/` | [ ] | [ ] | [ ] | [ ] |
| toast-motion | Toast in/out | `motion/toast-motion/` | [ ] | [ ] | [ ] | [ ] |
| modal-motion | Modal in/out | `motion/modal-motion/` | [ ] | [ ] | [ ] | [ ] |
| press-feedback | Hover / press / focus | `motion/press-feedback/` | [ ] | [ ] | [ ] | [ ] |
| number-change | Balances and counters changing | `motion/number-change/` | [ ] | [ ] | [ ] | [ ] |

## shop / pages

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| home | / | `pages/shop-home/` | [ ] | [ ] | [ ] | [ ] |
| auth-login | /auth/login | `pages/shop-auth-login/` | [ ] | [ ] | [ ] | [ ] |
| auth-register | /auth/register | `pages/shop-auth-register/` | [ ] | [ ] | [ ] | [ ] |
| browse | /browse | `pages/shop-browse/` | [ ] | [ ] | [ ] | [ ] |
| item-id | /item/[id] | `pages/shop-item-id/` | [ ] | [ ] | [ ] | [ ] |
| sell | /sell | `pages/shop-sell/` | [ ] | [ ] | [ ] | [ ] |
| listings | /listings | `pages/shop-listings/` | [ ] | [ ] | [ ] | [ ] |
| history | /history | `pages/shop-history/` | [ ] | [ ] | [ ] | [ ] |
| wallet | /wallet | `pages/shop-wallet/` | [ ] | [ ] | [ ] | [ ] |
| profile | /profile | `pages/shop-profile/` | [ ] | [ ] | [ ] | [ ] |
| refunds-new | /refunds/new | `pages/shop-refunds-new/` | [ ] | [ ] | [ ] | [ ] |
| error | error boundary | `pages/shop-error/` | [ ] | [ ] | [ ] | [ ] |
| not-found | 404 | `pages/shop-not-found/` | [ ] | [ ] | [ ] | [ ] |
| saved | NEW /saved: wishlist (GET/DELETE /api/wishlist exist, no page today) | `pages/shop-saved/` | [ ] | [ ] | [ ] | [ ] |
| order-id | NEW /history/[id]: order detail, timeline, pickup code (GET /api/orders/:id exists, unused) | `pages/shop-order-id/` | [ ] | [ ] | [ ] | [ ] |
| refund-id | NEW /refunds/[id]: refund status tracker (GET /api/refunds/:id exists, unused) | `pages/shop-refund-id/` | [ ] | [ ] | [ ] | [ ] |
| listing-id | NEW /listings/[id]: own listing, seller code, slot, plan expiry; edit or withdraw (NEW ENDPOINT: PATCH /api/items/:id for the seller, withdraw) | `pages/shop-listing-id/` | [ ] | [ ] | [ ] | [ ] |
| seller-id | NEW /seller/[id]: seller profile and reviews (GET /api/reviews exists) | `pages/shop-seller-id/` | [ ] | [ ] | [ ] | [ ] |
| notifications | NEW /notifications: order ready, refund decided, top-up approved (NEW ENDPOINTS + table: notifications feed, mark read) | `pages/shop-notifications/` | [ ] | [ ] | [ ] | [ ] |
| auth-forgot | NEW /auth/forgot + /auth/reset: password reset (NEW ENDPOINTS + table: reset request, confirm) | `pages/shop-auth-forgot/` | [ ] | [ ] | [ ] | [ ] |
| help | NEW /help: how it works, fees (GET /api/config/platform-fee), refund policy, FAQ | `pages/shop-help/` | [ ] | [ ] | [ ] | [ ] |

# admin (not revamped: only what its new pages need)

## admin-only / theming

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| palette | Colour palette, semantic colours (not revamped: uses the shared template (theming/palette/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| typography | Type families, scale, weights (not revamped: uses the shared template (theming/typography/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| spacing-radius-shadow | Spacing scale, radii, elevation (not revamped: uses the shared template (theming/spacing-radius-shadow/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| iconography | Icon style (not revamped: uses the shared template (theming/iconography/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| imagery | Photo treatment, placeholders, illustration style (not revamped: uses the shared template (theming/imagery/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |

## admin-only / elements

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| button | All variants, sizes, states (not revamped: uses the shared template (elements/button/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| text-input | Inputs, search, textarea (not revamped: uses the shared template (elements/text-input/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| select | Select / dropdown (not revamped: uses the shared template (elements/select/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| checkbox-radio-switch | Checkbox, radio, switch (not revamped: uses the shared template (elements/checkbox-radio-switch/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| chip-badge | Chips, count badges (not revamped: uses the shared template (elements/chip-badge/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| status-pill | Status pills (not revamped: uses the shared template (elements/status-pill/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| avatar | User avatar (not revamped: uses the shared template (elements/avatar/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| tooltip | Tooltip / popover (not revamped: uses the shared template (elements/tooltip/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| date-range | Date range picker for reports (not revamped: uses the shared template (elements/date-range/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |

## admin-only / components

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| sidebar | Sidebar navigation (not revamped: uses the shared template (components/sidebar/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| topbar | Top bar, global search, actions (not revamped: uses the shared template (components/topbar/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| modal | Confirm / form modal (not revamped: uses the shared template (components/modal/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| drawer | Side drawer (not revamped: uses the shared template (components/drawer/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| toast | Toasts (not revamped: uses the shared template (components/toast/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| stat-card | KPI card (not revamped: uses the shared template (components/stat-card/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| data-table | Table, filters, pagination (not revamped: uses the shared template (components/data-table/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| filter-bar | Filters and search (not revamped: uses the shared template (components/filter-bar/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| tabs-segmented | Tabs (not revamped: uses the shared template (components/tabs-segmented/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| form-layout | Settings forms (not revamped: uses the shared template (components/form-layout/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| state-block | Empty / error (not revamped: uses the shared template (components/state-block/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| charts | Charts (shadcn/Recharts) (not revamped: uses the shared template (components/charts/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| event-timeline | Order / locker event history | `components/event-timeline/` | [ ] | [ ] | [ ] | [ ] |
| photo-compare | Drop-off vs return photo comparison | `components/photo-compare/` | [ ] | [ ] | [ ] | [ ] |
| device-card | ESP32 / camera server status (not revamped: uses the shared template (components/device-card/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| slide-preview | Kiosk ad slide preview (not revamped: uses the shared template (components/slide-preview/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| alert-feed | Attendant alerts from the kiosk | `components/alert-feed/` | [ ] | [ ] | [ ] | [ ] |
| connection-banner | Live connection banner (not revamped: uses the shared template (components/connection-banner/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |

## admin-only / sprites

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| logo-mark | Admin logo mark (not revamped: uses the shared template (sprites/logo-mark/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| icon-set | Icon set (not revamped: uses the shared template (sprites/icon-set/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| empty-state-art | Empty-state illustrations (not revamped: uses the shared template (sprites/empty-state-art/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |

## admin-only / loading

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| boot-loader | First load (not revamped: uses the shared template (loading/boot-loader/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| page-loading | Route loading (not revamped: uses the shared template (loading/page-loading/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| skeletons | Table / card skeletons (not revamped: uses the shared template (loading/skeletons/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| chart-loading | Chart placeholders (not revamped: uses the shared template (loading/chart-loading/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| inline-loading | Button / inline (not revamped: uses the shared template (loading/inline-loading/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |

## admin-only / motion

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| page-transitions | Route transitions (not revamped: uses the shared template (motion/page-transitions/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| drawer-motion | Drawer in/out (not revamped: uses the shared template (motion/drawer-motion/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| toast-motion | Toast in/out (not revamped: uses the shared template (motion/toast-motion/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| live-update | A row or KPI updating live (not revamped: uses the shared template (motion/live-update/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| status-pulse | Online / live status (not revamped: uses the shared template (motion/status-pulse/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| press-feedback | Hover / press / focus (not revamped: uses the shared template (motion/press-feedback/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |
| number-change | KPIs changing (not revamped: uses the shared template (motion/number-change/ where it exists) or keeps its current admin look) | â€” | â€” | â€” | â€” | â€” |

## admin / pages

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| auth-login | /auth/login (kept as it is (not revamped); stays in the full regression suite) | â€” | â€” | â€” | â€” | â€” |
| overview | /overview (kept as it is (not revamped); stays in the full regression suite) | â€” | â€” | â€” | â€” | â€” |
| money | /money (kept as it is (not revamped); stays in the full regression suite) | â€” | â€” | â€” | â€” | â€” |
| transactions | /transactions (kept as it is (not revamped); stays in the full regression suite) | â€” | â€” | â€” | â€” | â€” |
| refunds | /refunds (kept as it is (not revamped); stays in the full regression suite) | â€” | â€” | â€” | â€” | â€” |
| top-ups | /top-ups (kept as it is (not revamped); stays in the full regression suite) | â€” | â€” | â€” | â€” | â€” |
| cashouts | /cashouts (kept as it is (not revamped); stays in the full regression suite) | â€” | â€” | â€” | â€” | â€” |
| lockers | /lockers (kept as it is (not revamped); stays in the full regression suite) | â€” | â€” | â€” | â€” | â€” |
| monitor | /monitor (kept as it is (not revamped); stays in the full regression suite) | â€” | â€” | â€” | â€” | â€” |
| kiosk-ads | /kiosk-ads (kept as it is (not revamped); stays in the full regression suite) | â€” | â€” | â€” | â€” | â€” |
| listings | /listings (kept as it is (not revamped); stays in the full regression suite) | â€” | â€” | â€” | â€” | â€” |
| users | /users (kept as it is (not revamped); stays in the full regression suite) | â€” | â€” | â€” | â€” | â€” |
| reports | /reports (kept as it is (not revamped); stays in the full regression suite) | â€” | â€” | â€” | â€” | â€” |
| audit | /audit (kept as it is (not revamped); stays in the full regression suite) | â€” | â€” | â€” | â€” | â€” |
| settings | /settings (kept as it is (not revamped); stays in the full regression suite) | â€” | â€” | â€” | â€” | â€” |
| analytics-orders | /analytics/orders (kept as it is (not revamped); stays in the full regression suite) | â€” | â€” | â€” | â€” | â€” |
| analytics-verification | /analytics/verification (kept as it is (not revamped); stays in the full regression suite) | â€” | â€” | â€” | â€” | â€” |
| analytics-inventory | /analytics/inventory (kept as it is (not revamped); stays in the full regression suite) | â€” | â€” | â€” | â€” | â€” |
| error | error boundary (kept as it is (not revamped); stays in the full regression suite) | â€” | â€” | â€” | â€” | â€” |
| not-found | 404 (kept as it is (not revamped); stays in the full regression suite) | â€” | â€” | â€” | â€” | â€” |
| orders | NEW /orders: every order, filters (GET /api/orders/admin/all exists) | `pages/admin-orders/` | [ ] | [ ] | [ ] | [ ] |
| order-id | NEW /orders/[id]: detail, events, complete (GET /api/orders/:id, POST /:id/complete exist) | `pages/admin-order-id/` | [ ] | [ ] | [ ] | [ ] |
| user-id | NEW /users/[id]: profile, wallet, purchases, sales, verify (GET /api/users/admin/:id exists, unused) | `pages/admin-user-id/` | [ ] | [ ] | [ ] | [ ] |
| refund-id | NEW /refunds/[id]: decision page with drop-off vs return photos (GET /api/refunds/:id and /api/lockers/:slotId/captures exist, unused) | `pages/admin-refund-id/` | [ ] | [ ] | [ ] | [ ] |
| locker-id | NEW /lockers/[slotId]: slot detail, event history, captures (GET /api/lockers/:slotId, /events, /captures exist; no client) | `pages/admin-locker-id/` | [ ] | [ ] | [ ] | [ ] |
| listing-id | NEW /listings/[id]: item detail, approve, reject with reason (NEW ENDPOINT: reject with reason) | `pages/admin-listing-id/` | [ ] | [ ] | [ ] | [ ] |
| alerts | NEW /alerts: attendant calls from the kiosk, acknowledge (NEW ENDPOINTS + table, live over WS) | `pages/admin-alerts/` | [ ] | [ ] | [ ] | [ ] |
| analytics-sales | NEW /analytics/sales (GET /api/reports/sales exists, no client) | `pages/admin-analytics-sales/` | [ ] | [ ] | [ ] | [ ] |
| analytics-commissions | NEW /analytics/commissions (GET /api/reports/commissions exists, no client) | `pages/admin-analytics-commissions/` | [ ] | [ ] | [ ] | [ ] |
| analytics-refunds | NEW /analytics/refunds (GET /api/reports/refunds exists, no client) | `pages/admin-analytics-refunds/` | [ ] | [ ] | [ ] | [ ] |
| analytics-payouts | NEW /analytics/payouts (GET /api/reports/payouts exists, no client) | `pages/admin-analytics-payouts/` | [ ] | [ ] | [ ] | [ ] |

# kiosk (its own items, and every kiosk page)

## kiosk-only / theming

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| palette | Colour palette, semantic colours (shared template: theming/palette/) | â€” | â€” | â€” | â€” | â€” |
| typography | Type families, scale, weights (shared template: theming/typography/) | â€” | â€” | â€” | â€” | â€” |
| spacing-radius-shadow | Spacing scale, radii, elevation (shared template: theming/spacing-radius-shadow/) | â€” | â€” | â€” | â€” | â€” |
| iconography | Icon style (shared template: theming/iconography/) | â€” | â€” | â€” | â€” | â€” |
| imagery | Photo treatment, placeholders, illustration style (shared template: theming/imagery/) | â€” | â€” | â€” | â€” | â€” |

## kiosk-only / elements

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| button | Large touch buttons, all states (shared template: elements/button/) | â€” | â€” | â€” | â€” | â€” |
| text-input | Touch inputs (shared template: elements/text-input/) | â€” | â€” | â€” | â€” | â€” |
| chip-badge | Category chips (shared template: elements/chip-badge/) | â€” | â€” | â€” | â€” | â€” |
| status-pill | Status pills (shared template: elements/status-pill/) | â€” | â€” | â€” | â€” | â€” |
| price | Price + fee line (shared template: elements/price/) | â€” | â€” | â€” | â€” | â€” |
| code-display | Code character boxes (shared template: elements/code-display/) | â€” | â€” | â€” | â€” | â€” |
| qr-code | QR block | `elements/qr-code/` | [ ] | [ ] | [ ] | [ ] |

## kiosk-only / components

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| screen-header | Header + steps strip | `components/screen-header/` | [ ] | [ ] | [ ] | [ ] |
| keypad | On-screen alphanumeric keypad | `components/keypad/` | [ ] | [ ] | [ ] | [ ] |
| item-card | Product tile (shared template: components/item-card/) | â€” | â€” | â€” | â€” | â€” |
| overlay | Full-screen overlay / tutorial | `components/overlay/` | [ ] | [ ] | [ ] | [ ] |
| toast | Toasts at kiosk scale (shared template: components/toast/) | â€” | â€” | â€” | â€” | â€” |
| camera-capture | Viewfinder and capture | `components/camera-capture/` | [ ] | [ ] | [ ] | [ ] |
| locker-unlock | Locker door, Open-locker button, 5 s countdown | `components/locker-unlock/` | [ ] | [ ] | [ ] | [ ] |
| receipt-summary | Order summary / receipt (shared template: components/receipt-summary/) | â€” | â€” | â€” | â€” | â€” |
| state-block | Empty / error / out of service (shared template: components/state-block/) | â€” | â€” | â€” | â€” | â€” |
| idle-prompt | Idle-timeout prompt | `components/idle-prompt/` | [ ] | [ ] | [ ] | [ ] |
| connection-banner | Offline banner (shared template: components/connection-banner/) | â€” | â€” | â€” | â€” | â€” |

## kiosk-only / sprites

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| mascot | Mascot poses at kiosk scale (shared template: sprites/mascot/) | â€” | â€” | â€” | â€” | â€” |
| icon-set | Icon set (shared template: sprites/icon-set/) | â€” | â€” | â€” | â€” | â€” |
| attract-art | Idle-screen artwork | `sprites/attract-art/` | [ ] | [ ] | [ ] | [ ] |
| instruction-art | How to place / take an item | `sprites/instruction-art/` | [ ] | [ ] | [ ] | [ ] |

## kiosk-only / loading

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| boot-loader | First load (shared template: loading/ (same loaders at kiosk scale)) | â€” | â€” | â€” | â€” | â€” |
| screen-loading | Screen loading (shared template: loading/ (same loaders at kiosk scale)) | â€” | â€” | â€” | â€” | â€” |
| inline-loading | Button / inline (shared template: loading/ (same loaders at kiosk scale)) | â€” | â€” | â€” | â€” | â€” |

## kiosk-only / motion

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| screen-transitions | Forward / back / reset | `motion/screen-transitions/` | [ ] | [ ] | [ ] | [ ] |
| attract-loop | Idle attract loop | `motion/attract-loop/` | [ ] | [ ] | [ ] | [ ] |
| code-entry-feedback | Typed / accepted / rejected | `motion/code-entry-feedback/` | [ ] | [ ] | [ ] | [ ] |
| unlock-countdown | Locker open 5 s | `motion/unlock-countdown/` | [ ] | [ ] | [ ] | [ ] |
| capture-countdown | 3-2-1 capture | `motion/capture-countdown/` | [ ] | [ ] | [ ] | [ ] |
| success-celebration | Task done | `motion/success-celebration/` | [ ] | [ ] | [ ] | [ ] |
| idle-warning | Idle timeout warning | `motion/idle-warning/` | [ ] | [ ] | [ ] | [ ] |
| press-feedback | Touch press feedback (shared template: motion/press-feedback/) | â€” | â€” | â€” | â€” | â€” |

## kiosk / pages

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| welcome | /welcome | `pages/kiosk-welcome/` | [ ] | [ ] | [ ] | [ ] |
| buy | /buy (pickup code) | `pages/kiosk-buy/` | [ ] | [ ] | [ ] | [ ] |
| buy-login | /buy/login | `pages/kiosk-buy-login/` | [ ] | [ ] | [ ] | [ ] |
| buy-browse | /buy/browse | `pages/kiosk-buy-browse/` | [ ] | [ ] | [ ] | [ ] |
| buy-item-id | /buy/item/[id] | `pages/kiosk-buy-item-id/` | [ ] | [ ] | [ ] | [ ] |
| buy-confirm | /buy/confirm | `pages/kiosk-buy-confirm/` | [ ] | [ ] | [ ] | [ ] |
| buy-success | /buy/success (open locker) | `pages/kiosk-buy-success/` | [ ] | [ ] | [ ] | [ ] |
| sell-code | /sell/code | `pages/kiosk-sell-code/` | [ ] | [ ] | [ ] | [ ] |
| sell-slot | /sell/slot (open locker) | `pages/kiosk-sell-slot/` | [ ] | [ ] | [ ] | [ ] |
| sell-place | /sell/place (photo) | `pages/kiosk-sell-place/` | [ ] | [ ] | [ ] | [ ] |
| return | /return | `pages/kiosk-return/` | [ ] | [ ] | [ ] | [ ] |
| error | error boundary | `pages/kiosk-error/` | [ ] | [ ] | [ ] | [ ] |
| not-found | 404 | `pages/kiosk-not-found/` | [ ] | [ ] | [ ] | [ ] |
| help | NEW /help: how it works, what each code is, call an attendant (NEW ENDPOINT: attendant alert, shared with admin /alerts) | `pages/kiosk-help/` | [ ] | [ ] | [ ] | [ ] |
| out-of-service | NEW out-of-service screen when the locker board or API is down | `pages/kiosk-out-of-service/` | [ ] | [ ] | [ ] | [ ] |
| my-orders | NEW /buy/orders: after login, orders ready for pickup, open without typing the code (GET /api/orders/my/purchases exists) | `pages/kiosk-my-orders/` | [ ] | [ ] | [ ] | [ ] |
| my-listings | NEW /sell/listings: after login, listings to drop off, open without typing the code (GET /api/items/my/listings exists) | `pages/kiosk-my-listings/` | [ ] | [ ] | [ ] | [ ] |
