# Phase 5D: the shop's icons are Phosphor plus three of ours

Date: 2026-10-30. Item: `shop/theming/iconography` (gated, `design/references/shop/theming/iconography/review/GATE.md`).

## Decision

- Add `@phosphor-icons/react@2.1.10` (MIT, exact version) to `client/shop` only. Admin and kiosk
  choose their own icons at their own iconography items.
- Use four of its six weights: `regular`, `bold`, `fill` (selected / on) and `duotone` (32 px and
  up, back layer in marigold `tag-9` at 0.45). Never `thin` or `light`.
- Five sizes, `--spacing-icon-xs..xl` (16 / 20 / 24 / 32 / 48) in
  `packages/design-system/themes/shop-icon.css`; xs is always bold so no line renders under
  1.25 px.
- Pages ask for a meaning (`<Icon name="wallet" />`, `client/shop/components/icon/map.ts`),
  never a glyph. Items get `Camera` ("photographed on drop-off"), never a verified seal.
- Phosphor has no single locker door, open locker or kiosk: `LockerDoor`, `LockerOpen` and
  `Kiosk` are drawn in `client/shop/components/icon/glyphs.tsx` on Phosphor's `IconBase`, with
  its stroke (16 / 24), round caps and joins, inside the 24..232 live area (measured by the
  works spec).

## Why

Phosphor has a fill twin for every outline icon (the selected state, Apple SF variants), round
caps that suit the warm paper look better than square-ended sets, and it already draws most of
our domain (`Lockers`, `Tote`, `Wallet`, `QrCode`, `Keyhole`). Lucide is outline only; the
hand-rolled `components/icons.tsx` has eight theme-template icons.

## Not changed

`client/shop/components/icons.tsx` stays for the scrapped navbar until its page is rebuilt (the
works spec checks it still renders). No API, schema or WebSocket change.
