# Reference index: every item in the redesign

One row per item. An item moves left to right, and the next item is not started until the
current one is **Gated** (`CLAUDE.md` §1.2). Work order is this file's order: theming first
(it decides the tokens everything else uses), then elements, components, sprites, loading,
motion, then pages (shop, admin, kiosk).

Columns: **Refs** = at least two real references saved and `NOTES.md` filled in.
**Built** = implemented, citing its folder. **Gated** = passed the full Playwright gate
(§1.2) with its evidence in the item's `review/` folder.


## theming

| Item | Folder | Refs | Built | Gated |
|---|---|---|---|---|
| palette | `theming/palette/` | [ ] | [ ] | [ ] |
| typography | `theming/typography/` | [ ] | [ ] | [ ] |
| spacing-radius-shadow | `theming/spacing-radius-shadow/` | [ ] | [ ] | [ ] |
| iconography | `theming/iconography/` | [ ] | [ ] | [ ] |
| imagery | `theming/imagery/` | [ ] | [ ] | [ ] |

## elements

| Item | Folder | Refs | Built | Gated |
|---|---|---|---|---|
| button | `elements/button/` | [ ] | [ ] | [ ] |
| text-input | `elements/text-input/` | [ ] | [ ] | [ ] |
| select | `elements/select/` | [ ] | [ ] | [ ] |
| checkbox-radio-switch | `elements/checkbox-radio-switch/` | [ ] | [ ] | [ ] |
| chip-badge | `elements/chip-badge/` | [ ] | [ ] | [ ] |
| status-pill | `elements/status-pill/` | [ ] | [ ] | [ ] |
| avatar | `elements/avatar/` | [ ] | [ ] | [ ] |
| tooltip | `elements/tooltip/` | [ ] | [ ] | [ ] |
| price | `elements/price/` | [ ] | [ ] | [ ] |
| code-display | `elements/code-display/` | [ ] | [ ] | [ ] |
| qr-code | `elements/qr-code/` | [ ] | [ ] | [ ] |

## components

| Item | Folder | Refs | Built | Gated |
|---|---|---|---|---|
| shop-nav | `components/shop-nav/` | [ ] | [ ] | [ ] |
| admin-sidebar | `components/admin-sidebar/` | [ ] | [ ] | [ ] |
| admin-topbar | `components/admin-topbar/` | [ ] | [ ] | [ ] |
| kiosk-header | `components/kiosk-header/` | [ ] | [ ] | [ ] |
| modal | `components/modal/` | [ ] | [ ] | [ ] |
| drawer | `components/drawer/` | [ ] | [ ] | [ ] |
| toast | `components/toast/` | [ ] | [ ] | [ ] |
| item-card | `components/item-card/` | [ ] | [ ] | [ ] |
| stat-card | `components/stat-card/` | [ ] | [ ] | [ ] |
| data-table | `components/data-table/` | [ ] | [ ] | [ ] |
| tabs-segmented | `components/tabs-segmented/` | [ ] | [ ] | [ ] |
| form-layout | `components/form-layout/` | [ ] | [ ] | [ ] |
| stepper | `components/stepper/` | [ ] | [ ] | [ ] |
| state-block | `components/state-block/` | [ ] | [ ] | [ ] |
| keypad | `components/keypad/` | [ ] | [ ] | [ ] |
| camera-capture | `components/camera-capture/` | [ ] | [ ] | [ ] |
| locker-unlock | `components/locker-unlock/` | [ ] | [ ] | [ ] |
| charts | `components/charts/` | [ ] | [ ] | [ ] |
| wallet-balance | `components/wallet-balance/` | [ ] | [ ] | [ ] |
| receipt-summary | `components/receipt-summary/` | [ ] | [ ] | [ ] |
| tutorial | `components/tutorial/` | [ ] | [ ] | [ ] |
| connection-banner | `components/connection-banner/` | [ ] | [ ] | [ ] |
| idle-prompt | `components/idle-prompt/` | [ ] | [ ] | [ ] |

## sprites

| Item | Folder | Refs | Built | Gated |
|---|---|---|---|---|
| mascot | `sprites/mascot/` | [ ] | [ ] | [ ] |
| icon-set | `sprites/icon-set/` | [ ] | [ ] | [ ] |
| empty-state-art | `sprites/empty-state-art/` | [ ] | [ ] | [ ] |
| onboarding-art | `sprites/onboarding-art/` | [ ] | [ ] | [ ] |
| kiosk-attract-art | `sprites/kiosk-attract-art/` | [ ] | [ ] | [ ] |

## loading

| Item | Folder | Refs | Built | Gated |
|---|---|---|---|---|
| boot-loader | `loading/boot-loader/` | [ ] | [ ] | [ ] |
| page-loading | `loading/page-loading/` | [ ] | [ ] | [ ] |
| skeletons | `loading/skeletons/` | [ ] | [ ] | [ ] |
| kiosk-loading | `loading/kiosk-loading/` | [ ] | [ ] | [ ] |
| inline-loading | `loading/inline-loading/` | [ ] | [ ] | [ ] |

## motion

| Item | Folder | Refs | Built | Gated |
|---|---|---|---|---|
| page-transitions | `motion/page-transitions/` | [ ] | [ ] | [ ] |
| list-entrance | `motion/list-entrance/` | [ ] | [ ] | [ ] |
| topup-success | `motion/topup-success/` | [ ] | [ ] | [ ] |
| unlock-countdown | `motion/unlock-countdown/` | [ ] | [ ] | [ ] |
| code-entry-feedback | `motion/code-entry-feedback/` | [ ] | [ ] | [ ] |
| toast-motion | `motion/toast-motion/` | [ ] | [ ] | [ ] |
| modal-motion | `motion/modal-motion/` | [ ] | [ ] | [ ] |
| kiosk-attract-loop | `motion/kiosk-attract-loop/` | [ ] | [ ] | [ ] |
| press-feedback | `motion/press-feedback/` | [ ] | [ ] | [ ] |
| number-change | `motion/number-change/` | [ ] | [ ] | [ ] |

## pages/shop

| Item | Folder | Refs | Built | Gated |
|---|---|---|---|---|
| home | `pages/shop/home/` | [ ] | [ ] | [ ] |
| auth-login | `pages/shop/auth-login/` | [ ] | [ ] | [ ] |
| auth-register | `pages/shop/auth-register/` | [ ] | [ ] | [ ] |
| browse | `pages/shop/browse/` | [ ] | [ ] | [ ] |
| item-id | `pages/shop/item-id/` | [ ] | [ ] | [ ] |
| sell | `pages/shop/sell/` | [ ] | [ ] | [ ] |
| listings | `pages/shop/listings/` | [ ] | [ ] | [ ] |
| history | `pages/shop/history/` | [ ] | [ ] | [ ] |
| wallet | `pages/shop/wallet/` | [ ] | [ ] | [ ] |
| profile | `pages/shop/profile/` | [ ] | [ ] | [ ] |
| refunds-new | `pages/shop/refunds-new/` | [ ] | [ ] | [ ] |
| error | `pages/shop/error/` | [ ] | [ ] | [ ] |
| not-found | `pages/shop/not-found/` | [ ] | [ ] | [ ] |

## pages/admin

| Item | Folder | Refs | Built | Gated |
|---|---|---|---|---|
| auth-login | `pages/admin/auth-login/` | [ ] | [ ] | [ ] |
| overview | `pages/admin/overview/` | [ ] | [ ] | [ ] |
| money | `pages/admin/money/` | [ ] | [ ] | [ ] |
| transactions | `pages/admin/transactions/` | [ ] | [ ] | [ ] |
| refunds | `pages/admin/refunds/` | [ ] | [ ] | [ ] |
| top-ups | `pages/admin/top-ups/` | [ ] | [ ] | [ ] |
| cashouts | `pages/admin/cashouts/` | [ ] | [ ] | [ ] |
| lockers | `pages/admin/lockers/` | [ ] | [ ] | [ ] |
| monitor | `pages/admin/monitor/` | [ ] | [ ] | [ ] |
| kiosk-ads | `pages/admin/kiosk-ads/` | [ ] | [ ] | [ ] |
| listings | `pages/admin/listings/` | [ ] | [ ] | [ ] |
| users | `pages/admin/users/` | [ ] | [ ] | [ ] |
| reports | `pages/admin/reports/` | [ ] | [ ] | [ ] |
| audit | `pages/admin/audit/` | [ ] | [ ] | [ ] |
| settings | `pages/admin/settings/` | [ ] | [ ] | [ ] |
| analytics-orders | `pages/admin/analytics-orders/` | [ ] | [ ] | [ ] |
| analytics-verification | `pages/admin/analytics-verification/` | [ ] | [ ] | [ ] |
| analytics-inventory | `pages/admin/analytics-inventory/` | [ ] | [ ] | [ ] |
| error | `pages/admin/error/` | [ ] | [ ] | [ ] |
| not-found | `pages/admin/not-found/` | [ ] | [ ] | [ ] |

## pages/kiosk

| Item | Folder | Refs | Built | Gated |
|---|---|---|---|---|
| welcome | `pages/kiosk/welcome/` | [ ] | [ ] | [ ] |
| buy | `pages/kiosk/buy/` | [ ] | [ ] | [ ] |
| buy-login | `pages/kiosk/buy-login/` | [ ] | [ ] | [ ] |
| buy-browse | `pages/kiosk/buy-browse/` | [ ] | [ ] | [ ] |
| buy-item-id | `pages/kiosk/buy-item-id/` | [ ] | [ ] | [ ] |
| buy-confirm | `pages/kiosk/buy-confirm/` | [ ] | [ ] | [ ] |
| buy-success | `pages/kiosk/buy-success/` | [ ] | [ ] | [ ] |
| sell-code | `pages/kiosk/sell-code/` | [ ] | [ ] | [ ] |
| sell-slot | `pages/kiosk/sell-slot/` | [ ] | [ ] | [ ] |
| sell-place | `pages/kiosk/sell-place/` | [ ] | [ ] | [ ] |
| return | `pages/kiosk/return/` | [ ] | [ ] | [ ] |
| error | `pages/kiosk/error/` | [ ] | [ ] | [ ] |
| not-found | `pages/kiosk/not-found/` | [ ] | [ ] | [ ] |
