# Reference index: every item in the redesign (one overall template)

**Owner ruling, 2026-11-04, supersedes the per-app sets of 2026-10-30:** there is **one overall
template**, not a set per app (to save time). The **shop** sets below (theming, elements,
components, sprites, loading, motion) are that template: the kiosk and the new admin pages use
them and do not gather their own. The **revamp** (every page rebuilt with a different layout and
new content, `CLAUDE.md` §1.2, G13) applies to **shop and kiosk only**; **admin is not revamped**:
its existing pages keep their current look and stay in the full regression suite (visual, works,
typecheck, `next build`), and its **new** pages are built from the template. Rows marked **—** are
not built separately: the note in the row says what covers them. **One flat folder tree** (owner,
2026-11-04): an item lives in `design/references/<kind>/<item>/`, a page in `pages/<app>-<route>/`; the
Folder column below is that path. An item with `"reuses": [...]` in
its `gate.json` needs no reference images of its own (`qa/scripts/gate.ts` step 1 checks that each
named item passed its gate instead). Full record: `docs/decisions/one-template-shop-kiosk-revamp.md`.

Work order: shop (the template), then kiosk, then the new admin pages. The next item does not
start until the current one is **Gated** (`CLAUDE.md` §1.2).

**Refs** = at least two real references saved, `NOTES.md` filled in (or `reuses` set). **Built** =
implemented, citing its folder. **Works** = its real actions proven end to end against the real API
(and the hardware where it drives hardware). **Gated** = the full §1.2 gate passed, evidence in
`review/`. Every existing **shop and kiosk** page (the rows not marked NEW) is **rebuilt with a
different layout and new content, not improved** (owner, 2026-10-30; `CLAUDE.md` §1.2, G13); its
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
| chat-thread | Listing chat: the conversation (bubbles, day breaks, removed/reported states), the composer with the code warning, the conversation list row with its unread count (Phase 5E E7.2; /api/chat, /ws/chat) | `components/chat-thread/` | [x] | [x] | [x] | [x] |
| media-gallery | A listing's photos (at least 3) and optional video as one gallery: main slide, counter + arrows, thumbnail rail, video slide with play, auto-advance (Phase 5E E11.3; item page, kiosk item screen) | `components/media-gallery/` | [x] | [x] | [x] | [x] |

## template / sprites

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| mascot | Mascot poses for the shop | `sprites/mascot/` | [x] | [x] | [x] | [x] |
| icon-set | Icon set | `sprites/icon-set/` | [x] | [x] | [x] | [x] |
| empty-state-art | Empty-state illustrations | `sprites/empty-state-art/` | [x] | [x] | [x] | [x] |
| onboarding-art | Tutorial illustrations | `sprites/onboarding-art/` | [x] | [x] | [x] | [x] |

## template / loading

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| boot-loader | First load | `loading/boot-loader/` | [x] | [x] | [x] | [x] |
| page-loading | Route loading | `loading/page-loading/` | [x] | [x] | [x] | [x] |
| skeletons | Skeletons | `loading/skeletons/` | [x] | [x] | [x] | [x] |
| inline-loading | Button / inline | `loading/inline-loading/` | [x] | [x] | [x] | [x] |

## template / motion

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| page-transitions | Route transitions | `motion/page-transitions/` | [x] | [x] | [x] | [x] |
| list-entrance | Grid / list entrance | `motion/list-entrance/` | [x] | [x] | [x] | [x] |
| topup-success | Top-up approved, wallet credited | `motion/topup-success/` | [x] | [x] | [x] | [x] |
| wishlist-toggle | Save / unsave item | `motion/wishlist-toggle/` | [x] | [x] | [x] | [x] |
| toast-motion | Toast in/out | `motion/toast-motion/` | [x] | [x] | [x] | [x] |
| modal-motion | Modal in/out | `motion/modal-motion/` | [x] | [x] | [x] | [x] |
| press-feedback | Hover / press / focus | `motion/press-feedback/` | [x] | [x] | [x] | [x] |
| number-change | Balances and counters changing | `motion/number-change/` | [x] | [x] | [x] | [x] |

## shop / pages

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| home | / | `pages/shop-home/` | [x] | [x] | [x] | [x] |
| auth-login | /auth/login | `pages/shop-auth-login/` | [x] | [x] | [x] | [x] |
| auth-register | /auth/register | `pages/shop-auth-register/` | [x] | [x] | [x] | [x] |
| browse | /browse | `pages/shop-browse/` | [x] | [x] | [x] | [x] |
| item-id | /item/[id] | `pages/shop-item-id/` | [x] | [x] | [x] | [x] |
| sell | /sell | `pages/shop-sell/` | [x] | [x] | [x] | [x] |
| listings | /listings | `pages/shop-listings/` | [x] | [x] | [x] | [x] |
| history | /history | `pages/shop-history/` | [x] | [x] | [x] | [x] |
| wallet | /wallet | `pages/shop-wallet/` | [x] | [x] | [x] | [x] |
| profile | /profile (E11.5 student verification card; re-gated PASS 9/9) | `pages/shop-profile/` | [x] | [x] | [x] | [x] |
| refunds-new | /refunds/new | `pages/shop-refunds-new/` | [x] | [x] | [x] | [x] |
| error | error boundary | `pages/shop-error/` | [x] | [x] | [x] | [x] |
| not-found | 404 | `pages/shop-not-found/` | [x] | [x] | [x] | [x] |
| saved | NEW /saved: wishlist (GET/DELETE /api/wishlist exist, no page today) | `pages/shop-saved/` | [ ] | [ ] | [ ] | [ ] |
| order-id | NEW /history/[id]: order detail, timeline, pickup code (GET /api/orders/:id exists, unused) | `pages/shop-order-id/` | [ ] | [ ] | [ ] | [ ] |
| refund-id | NEW /refunds/[id]: refund status tracker (GET /api/refunds/:id exists, unused) | `pages/shop-refund-id/` | [ ] | [ ] | [ ] | [ ] |
| listing-id | NEW /listings/[id]: own listing, seller code, slot, plan expiry; edit or withdraw (NEW ENDPOINT: PATCH /api/items/:id for the seller, withdraw) | `pages/shop-listing-id/` | [ ] | [ ] | [ ] | [ ] |
| seller-id | NEW /seller/[id]: seller profile and reviews (GET /api/reviews exists) | `pages/shop-seller-id/` | [ ] | [ ] | [ ] | [ ] |
| notifications | NEW /notifications: order ready, refund decided, top-up approved (NEW ENDPOINTS + table: notifications feed, mark read) | `pages/shop-notifications/` | [ ] | [ ] | [ ] | [ ] |
| auth-forgot | NEW /auth/forgot + /auth/reset: password reset (NEW ENDPOINTS + table: reset request, confirm) | `pages/shop-auth-forgot/` | [ ] | [ ] | [ ] | [ ] |
| help | NEW /help: how it works, fees (GET /api/config/platform-fee), refund policy, FAQ | `pages/shop-help/` | [ ] | [ ] | [ ] | [ ] |
| lockers | NEW /lockers: My lockers, the locker rentals a user owns: renew, end, rent, list in one (Phase 5E E2.3; /api/subscriptions) | `pages/shop-lockers/` | [x] | [x] | [x] | [x] |
| penalties | NEW /penalties: My penalties, pay from the wallet, the hold and asking for a review; the hold/owed banner under the nav (Phase 5E E3.3; /api/penalties) | `pages/shop-penalties/` | [x] | [x] | [x] | [x] |
| seller | NEW /seller: Seller dashboard, the admin's views (overview, lockers and openings, sales, returns and issues) scoped to the signed-in seller (GET /api/seller/dashboard) | `pages/shop-seller/` | [x] | [x] | [x] | [ ] |
| messages | NEW /messages: Messages, the buyer and seller conversations about listings: list, thread with the listing, send, report, block; "Message seller" on the item page; the nav unread badge (Phase 5E E7.2; /api/chat) | `pages/shop-messages/` | [x] | [x] | [x] | [x] |

# admin (not revamped: only what its new pages need)

## admin-only / theming

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| palette | Colour palette, semantic colours (not revamped: uses the shared template (theming/palette/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| typography | Type families, scale, weights (not revamped: uses the shared template (theming/typography/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| spacing-radius-shadow | Spacing scale, radii, elevation (not revamped: uses the shared template (theming/spacing-radius-shadow/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| iconography | Icon style (not revamped: uses the shared template (theming/iconography/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| imagery | Photo treatment, placeholders, illustration style (not revamped: uses the shared template (theming/imagery/ where it exists) or keeps its current admin look) | — | — | — | — | — |

## admin-only / elements

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| button | All variants, sizes, states (not revamped: uses the shared template (elements/button/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| text-input | Inputs, search, textarea (not revamped: uses the shared template (elements/text-input/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| select | Select / dropdown (not revamped: uses the shared template (elements/select/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| checkbox-radio-switch | Checkbox, radio, switch (not revamped: uses the shared template (elements/checkbox-radio-switch/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| chip-badge | Chips, count badges (not revamped: uses the shared template (elements/chip-badge/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| status-pill | Status pills (not revamped: uses the shared template (elements/status-pill/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| avatar | User avatar (not revamped: uses the shared template (elements/avatar/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| tooltip | Tooltip / popover (not revamped: uses the shared template (elements/tooltip/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| date-range | Date range picker for reports (not revamped: uses the shared template (elements/date-range/ where it exists) or keeps its current admin look) | — | — | — | — | — |

## admin-only / components

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| sidebar | Sidebar navigation (not revamped: uses the shared template (components/sidebar/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| topbar | Top bar, global search, actions (not revamped: uses the shared template (components/topbar/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| modal | Confirm / form modal (not revamped: uses the shared template (components/modal/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| drawer | Side drawer (not revamped: uses the shared template (components/drawer/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| toast | Toasts (not revamped: uses the shared template (components/toast/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| stat-card | KPI card (not revamped: uses the shared template (components/stat-card/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| data-table | Table, filters, pagination (not revamped: uses the shared template (components/data-table/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| filter-bar | Filters and search (not revamped: uses the shared template (components/filter-bar/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| tabs-segmented | Tabs (not revamped: uses the shared template (components/tabs-segmented/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| form-layout | Settings forms (not revamped: uses the shared template (components/form-layout/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| state-block | Empty / error (not revamped: uses the shared template (components/state-block/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| charts | Charts (shadcn/Recharts) (not revamped: uses the shared template (components/charts/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| event-timeline | Order / locker event history | `components/event-timeline/` | [x] | [x] | [x] | [x] |
| photo-compare | Drop-off vs return photo comparison | `components/photo-compare/` | [x] | [x] | [x] | [x] |
| device-card | ESP32 / camera server status (not revamped: uses the shared template (components/device-card/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| slide-preview | Kiosk ad slide preview (not revamped: uses the shared template (components/slide-preview/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| alert-feed | Attendant alerts from the kiosk | `components/alert-feed/` | [ ] | [ ] | [ ] | [ ] |
| connection-banner | Live connection banner (not revamped: uses the shared template (components/connection-banner/ where it exists) or keeps its current admin look) | — | — | — | — | — |

## admin-only / sprites

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| logo-mark | Admin logo mark (not revamped: uses the shared template (sprites/logo-mark/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| icon-set | Icon set (not revamped: uses the shared template (sprites/icon-set/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| empty-state-art | Empty-state illustrations (not revamped: uses the shared template (sprites/empty-state-art/ where it exists) or keeps its current admin look) | — | — | — | — | — |

## admin-only / loading

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| boot-loader | First load (not revamped: uses the shared template (loading/boot-loader/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| page-loading | Route loading (not revamped: uses the shared template (loading/page-loading/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| skeletons | Table / card skeletons (not revamped: uses the shared template (loading/skeletons/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| chart-loading | Chart placeholders (not revamped: uses the shared template (loading/chart-loading/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| inline-loading | Button / inline (not revamped: uses the shared template (loading/inline-loading/ where it exists) or keeps its current admin look) | — | — | — | — | — |

## admin-only / motion

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| page-transitions | Route transitions (not revamped: uses the shared template (motion/page-transitions/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| drawer-motion | Drawer in/out (not revamped: uses the shared template (motion/drawer-motion/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| toast-motion | Toast in/out (not revamped: uses the shared template (motion/toast-motion/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| live-update | A row or KPI updating live (not revamped: uses the shared template (motion/live-update/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| status-pulse | Online / live status (not revamped: uses the shared template (motion/status-pulse/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| press-feedback | Hover / press / focus (not revamped: uses the shared template (motion/press-feedback/ where it exists) or keeps its current admin look) | — | — | — | — | — |
| number-change | KPIs changing (not revamped: uses the shared template (motion/number-change/ where it exists) or keeps its current admin look) | — | — | — | — | — |

## admin / pages

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| auth-login | /auth/login (kept as it is (not revamped); stays in the full regression suite) | — | — | — | — | — |
| overview | /overview (kept as it is (not revamped); stays in the full regression suite) | — | — | — | — | — |
| money | /money (kept as it is (not revamped); stays in the full regression suite) | — | — | — | — | — |
| transactions | /transactions (kept as it is (not revamped); stays in the full regression suite) | — | — | — | — | — |
| refunds | /refunds (kept as it is (not revamped); stays in the full regression suite) | — | — | — | — | — |
| top-ups | /top-ups (kept as it is (not revamped); stays in the full regression suite) | — | — | — | — | — |
| cashouts | /cashouts (kept as it is (not revamped); stays in the full regression suite) | — | — | — | — | — |
| lockers | /lockers REBUILT by the owner's request (Phase 5E E8.2, 2026-11-10): locker bank + inline panel, camera test, camera assignment, events, emergency unlock behind a confirm (docs/decisions/admin-lockers-revamp.md) | `pages/admin-lockers/` | [x] | [x] | [x] | [x] |
| monitor | /monitor (kept as it is (not revamped); stays in the full regression suite) | — | — | — | — | — |
| kiosk-ads | /kiosk-ads (kept as it is (not revamped); stays in the full regression suite) | — | — | — | — | — |
| listings | /listings (kept as it is (not revamped); stays in the full regression suite) | — | — | — | — | — |
| users | /users REBUILT by the owner's request (Phase 5E E8.3, 2026-11-10): account list + inline panel; verify, role, deactivate / reactivate / delete with reasons and history (docs/decisions/admin-lockers-revamp.md) | `pages/admin-users/` | [x] | [x] | [x] | [x] |
| reports | /reports (kept as it is (not revamped); stays in the full regression suite) | — | — | — | — | — |
| audit | /audit (kept as it is (not revamped); stays in the full regression suite) | — | — | — | — | — |
| settings | /settings (kept as it is (not revamped); stays in the full regression suite) | — | — | — | — | — |
| analytics-orders | /analytics/orders (kept as it is (not revamped); stays in the full regression suite) | — | — | — | — | — |
| analytics-verification | /analytics/verification (kept as it is (not revamped); stays in the full regression suite) | — | — | — | — | — |
| analytics-inventory | /analytics/inventory (kept as it is (not revamped); stays in the full regression suite) | — | — | — | — | — |
| error | error boundary (kept as it is (not revamped); stays in the full regression suite) | — | — | — | — | — |
| not-found | 404 (kept as it is (not revamped); stays in the full regression suite) | — | — | — | — | — |
| orders | NEW /orders: every order, filters (GET /api/orders/admin/all exists) | `pages/admin-orders/` | [x] | [x] | [x] | [x] |
| order-id | NEW /orders/[id]: detail, events, complete (GET /api/orders/:id, POST /:id/complete exist) | `pages/admin-order-id/` | [ ] | [ ] | [ ] | [ ] |
| user-id | NEW /users/[id]: profile, wallet, purchases, sales, verify (GET /api/users/admin/:id exists, unused) | `pages/admin-user-id/` | [ ] | [ ] | [ ] | [ ] |
| refund-id | NEW /refunds/[id]: decision page with drop-off vs return photos (GET /api/refunds/:id and /api/lockers/:slotId/captures exist, unused) | `pages/admin-refund-id/` | [x] | [x] | [x] | [x] |
| locker-id | NEW /lockers/[slotId]: slot detail, event history, captures (GET /api/lockers/:slotId, /events, /captures exist; no client) | `pages/admin-locker-id/` | [ ] | [ ] | [ ] | [ ] |
| listing-id | NEW /listings/[id]: item detail, approve, reject with reason (NEW ENDPOINT: reject with reason) | `pages/admin-listing-id/` | [x] | [x] | [x] | [x] |
| alerts | NEW /alerts: attendant calls from the kiosk, acknowledge (NEW ENDPOINTS + table, live over WS) | `pages/admin-alerts/` | [ ] | [ ] | [ ] | [ ] |
| analytics-sales | NEW /analytics/sales (GET /api/reports/sales exists, no client) | `pages/admin-analytics-sales/` | [ ] | [ ] | [ ] | [ ] |
| analytics-commissions | NEW /analytics/commissions (GET /api/reports/commissions exists, no client) | `pages/admin-analytics-commissions/` | [ ] | [ ] | [ ] | [ ] |
| analytics-refunds | NEW /analytics/refunds (GET /api/reports/refunds exists, no client) | `pages/admin-analytics-refunds/` | [ ] | [ ] | [ ] | [ ] |
| analytics-payouts | NEW /analytics/payouts (GET /api/reports/payouts exists, no client) | `pages/admin-analytics-payouts/` | [ ] | [ ] | [ ] | [ ] |
| subscriptions | NEW /subscriptions: every locker rental, by user and locker: extend, end (Phase 5E E2.4; /api/subscriptions/admin/*) | `pages/admin-subscriptions/` | [x] | [x] | [x] | [x] |
| penalties | NEW /penalties: penalties owed/paid/waived, accounts on hold, issue, waive, lift (Phase 5E E3.4; /api/penalties/admin/*) | `pages/admin-penalties/` | [x] | [x] | [x] | [x] |
| openings | NEW /openings: every locker opening, its recording, review closed / left open (penalty) (Phase 5E E4.4; /api/openings/admin) | `pages/admin-openings/` | [x] | [x] | [x] | [x] |
| stock | NEW /stock: stock shortfall reports with the openings since the last count; resolve, charge (Phase 5E E5.4; /api/stock/reports) | `pages/admin-stock/` | [x] | [x] | [x] | [x] |
| problem-reports | NEW /problem-reports: the queue of reports on an order, a listing or a user; dismiss or act (Phase 5E E11.16/E11.18; /api/problem-reports) | `pages/admin-problem-reports/` | [x] | [x] | [x] | [x] |
| order-id | NEW /orders/[id]: one order on one screen, its events, refund and reports (Phase 5E E11.7b; /api/orders/admin/:id/detail) | `pages/admin-order-id/` | [ ] | [ ] | [ ] | [ ] |
| payment-proofs | NEW /payment-proofs: GCash proofs for top-ups and penalties (accept once, reject with a reason, duplicate references flagged) and the platform's GCash QR (Phase 5E E6.3; /api/payments) | `pages/admin-payment-proofs/` | [x] | [x] | [x] | [x] |
| chat-moderation | NEW /chat-moderation: reported chat messages (open/done), the thread around one, hide, dismiss, mute/unmute the sender (Phase 5E E7.3; /api/chat/admin/*) | `pages/admin-chat-moderation/` | [x] | [x] | [x] | [x] |
| verification | NEW /verification "Student IDs": student-ID photos (private) to approve or refuse with a reason the student reads (Phase 5E E11.5; /api/verification) | `pages/admin-verification/` | [x] | [x] | [x] | [x] |

# kiosk (its own items, and every kiosk page)

## kiosk-only / theming

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| palette | Colour palette, semantic colours (shared template: theming/palette/) | — | — | — | — | — |
| typography | Type families, scale, weights (shared template: theming/typography/) | — | — | — | — | — |
| spacing-radius-shadow | Spacing scale, radii, elevation (shared template: theming/spacing-radius-shadow/) | — | — | — | — | — |
| iconography | Icon style (shared template: theming/iconography/) | — | — | — | — | — |
| imagery | Photo treatment, placeholders, illustration style (shared template: theming/imagery/) | — | — | — | — | — |

## kiosk-only / elements

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| button | Large touch buttons, all states (shared template: elements/button/) | — | — | — | — | — |
| text-input | Touch inputs (shared template: elements/text-input/) | — | — | — | — | — |
| chip-badge | Category chips (shared template: elements/chip-badge/) | — | — | — | — | — |
| status-pill | Status pills (shared template: elements/status-pill/) | — | — | — | — | — |
| price | Price + fee line (shared template: elements/price/) | — | — | — | — | — |
| code-display | Code character boxes (shared template: elements/code-display/) | — | — | — | — | — |
| qr-code | QR block | `elements/qr-code/` | [x] | [x] | [x] | [x] |

## kiosk-only / components

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| screen-header | Header + steps strip | `components/screen-header/` | [x] | [x] | [x] | [x] |
| keypad | On-screen alphanumeric keypad | `components/keypad/` | [x] | [x] | [x] | [x] |
| item-card | Product tile (shared template: components/item-card/) | — | — | — | — | — |
| overlay | Full-screen overlay / tutorial | `components/overlay/` | [x] | [x] | [x] | [x] |
| toast | Toasts at kiosk scale (shared template: components/toast/) | — | — | — | — | — |
| camera-capture | Viewfinder and capture | `components/camera-capture/` | [x] | [x] | [x] | [x] |
| locker-unlock | Locker door, Open-locker button, 5 s countdown | `components/locker-unlock/` | [x] | [x] | [x] | [x] |
| receipt-summary | Order summary / receipt (shared template: components/receipt-summary/) | — | — | — | — | — |
| state-block | Empty / error / out of service (shared template: components/state-block/) | — | — | — | — | — |
| idle-prompt | Idle-timeout prompt | `components/idle-prompt/` | [x] | [x] | [x] | [x] |
| connection-banner | Offline banner (shared template: components/connection-banner/) | — | — | — | — | — |

## kiosk-only / sprites

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| mascot | Mascot poses at kiosk scale (shared template: sprites/mascot/) | — | — | — | — | — |
| icon-set | Icon set (shared template: sprites/icon-set/) | — | — | — | — | — |
| attract-art | Idle-screen artwork | `sprites/attract-art/` | [x] | [x] | [x] | [x] |
| instruction-art | How to place / take an item | `sprites/instruction-art/` | [x] | [x] | [x] | [x] |

## kiosk-only / loading

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| boot-loader | First load (shared template: loading/ (same loaders at kiosk scale)) | — | — | — | — | — |
| screen-loading | Screen loading (shared template: loading/ (same loaders at kiosk scale)) | — | — | — | — | — |
| inline-loading | Button / inline (shared template: loading/ (same loaders at kiosk scale)) | — | — | — | — | — |

## kiosk-only / motion

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| screen-transitions | Forward / back / reset | `motion/screen-transitions/` | [x] | [x] | [x] | [x] |
| attract-loop | Idle attract loop | `motion/attract-loop/` | [x] | [x] | [x] | [x] |
| code-entry-feedback | Typed / accepted / rejected | `motion/code-entry-feedback/` | [x] | [x] | [x] | [x] |
| unlock-countdown | Locker open 5 s | `motion/unlock-countdown/` | [x] | [x] | [x] | [x] |
| capture-countdown | 3-2-1 capture | `motion/capture-countdown/` | [x] | [x] | [x] | [x] |
| success-celebration | Task done | `motion/success-celebration/` | [x] | [x] | [x] | [x] |
| idle-warning | Idle timeout warning | `motion/idle-warning/` | [x] | [x] | [x] | [x] |
| press-feedback | Touch press feedback (shared template: motion/press-feedback/) | — | — | — | — | — |

## kiosk / pages

| Item | What | Folder | Refs | Built | Works | Gated |
|---|---|---|---|---|---|---|
| welcome | /welcome | `pages/kiosk-welcome/` | [x] | [x] | [x] | [x] |
| buy | /buy (pickup code) | `pages/kiosk-buy/` | [x] | [x] | [x] | [x] |
| buy-login | /buy/login | `pages/kiosk-buy-login/` | [x] | [x] | [x] | [x] |
| buy-browse | /buy/browse | `pages/kiosk-buy-browse/` | [x] | [x] | [x] | [x] |
| buy-item-id | /buy/item/[id] | `pages/kiosk-buy-item-id/` | [x] | [x] | [x] | [x] |
| buy-confirm | /buy/confirm | `pages/kiosk-buy-confirm/` | [x] | [x] | [x] | [x] |
| buy-success | /buy/success (open locker) | `pages/kiosk-buy-success/` | [x] | [x] | [x] | [x] |
| sell-code | /sell/code | `pages/kiosk-sell-code/` | [x] | [x] | [x] | [x] |
| sell-slot | /sell/slot (open locker) | `pages/kiosk-sell-slot/` | [ ] | [ ] | [ ] | [ ] |
| sell-place | /sell/place (photo) | `pages/kiosk-sell-place/` | [ ] | [ ] | [ ] | [ ] |
| return | /return | `pages/kiosk-return/` | [ ] | [ ] | [ ] | [ ] |
| error | error boundary | `pages/kiosk-error/` | [ ] | [ ] | [ ] | [ ] |
| not-found | 404 | `pages/kiosk-not-found/` | [ ] | [ ] | [ ] | [ ] |
| help | NEW /help: how it works, what each code is, call an attendant (NEW ENDPOINT: attendant alert, shared with admin /alerts) | `pages/kiosk-help/` | [ ] | [ ] | [ ] | [ ] |
| out-of-service | NEW out-of-service screen when the locker board or API is down | `pages/kiosk-out-of-service/` | [ ] | [ ] | [ ] | [ ] |
| my-orders | NEW /buy/orders: after login, orders ready for pickup, open without typing the code (GET /api/orders/my/purchases exists) | `pages/kiosk-my-orders/` | [ ] | [ ] | [ ] | [ ] |
| my-listings | NEW /sell/listings: after login, listings to drop off, open without typing the code (GET /api/items/my/listings exists) | `pages/kiosk-my-listings/` | [ ] | [ ] | [ ] | [ ] |
