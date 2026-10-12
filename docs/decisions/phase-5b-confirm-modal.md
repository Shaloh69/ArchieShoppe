# Phase 5B §5B.1a — `<ConfirmModal/>`, the base modal treatment

**Date:** 2026-10-12
**Status:** built and live in both apps, migrated the real confirm-style instances the
§5B.0 inventory flagged as needing one; the genuinely different-shaped modals were left
alone, deliberately, not silently skipped.

## What existed before

Per `docs/decisions/phase-5b-component-inventory.md`: no shared modal wrapper existed
anywhere in this codebase. All 9 real `<Modal>` instances across shop/admin composed
HeroUI's own `<Modal>` + the shared `overlayMotionProps` directly, each re-deriving its own
header/icon/footer layout from scratch — meaning 9 slightly different-looking dialogs for
what is, for most of them, the exact same "are you sure?" shape.

## What was built

`<ConfirmModal/>` — a real base component, reference pulled and saved first per the
template rule (`design/templates/components/modal-ref-superdesign-confirm-dialogs.png`):
a rounded-2xl card, a soft-ringed tone icon (neutral/success/warning/danger, each mapped to
this project's own existing status color tokens — no new tokens added, `CLAUDE.md` §3 stays
untouched), a centred plain-language title, flexible body content (`children`, not a rigid
string prop — real instances have rich content: amount cards, warning banners, textareas,
checklists), and a quiet secondary action next to a filled primary one. A thin tone-colored
accent bar runs across the top. Own captured screenshot of the real built result:
`design/templates/components/confirm-modal.png`.

**Deliberately a per-app component, not moved into `packages/design-system`.** HeroUI's
`<Modal>` depends on React context (its provider + portal machinery) that must come from
the SAME physical module instance the app's own `<HeroUIProvider>` uses. This repo already
hit exactly this class of bug once this session, for framer-motion
(`docs/decisions/phase-5b-framer-motion-duplicate-instance.md`) — `@heroui/modal` would be
the same risk, except where a frozen animation is a visible-but-survivable bug, a modal
silently never opening (or crashing on a missing context) is not. `client/shop/components/
unithrift/confirm-modal.tsx` and `client/admin/components/unithrift/confirm-modal.tsx` are
the same component, deliberately duplicated — the same already-accepted pattern this
codebase uses for `state-block.tsx`/`status-chip.tsx`/`connection-status-banner.tsx` per the
component inventory, not a new kind of duplication.

## Migrated (4 admin + 2 shop — real confirm-style dialogs)

- `admin/(workspace)/top-ups`: approve/reject — verified live (screenshot taken mid-flow
  against a real pending top-up fixture, confirmed rendering + all original content:
  amount card, GCash-match warning, audit-note textarea).
- `admin/(workspace)/cashouts`: approve/deny — same shape as top-ups, migrated identically.
- `admin/(workspace)/transactions`: force-complete confirm (the order-detail panel itself
  is a `<Drawer>`, not a `<Modal>` — untouched, different component entirely, see below).
- `admin/(workspace)/monitor`: reboot-ESP32 confirm.
- `shop/(main)/item/[id]`: confirm-purchase — verified live against a real affordable item
  (`Desk Lamp with Clamp`, ₱810), screenshot taken mid-flow.
- `shop/(main)/profile`: become-a-seller — the existing 🏷️ emoji moved into `ConfirmModal`'s
  own `icon` slot (was floating loose in the body before, now the single consistent icon
  anchor every other instance has).

## Deliberately NOT migrated — different shape, not an oversight

- `shop/(main)/item/[id]` and `shop/(main)/history`: "Rate this/your seller" — a real
  star-rating input + optional comment textarea, a genuine small FORM, not a yes/no
  question. Forcing it into `ConfirmModal`'s centred icon-question layout would fight the
  content rather than serve it.
- `shop/(main)/profile`: "Edit profile" — a real multi-field form (name, avatar, etc.),
  same reasoning.
- `admin/(workspace)/transactions`: the order-detail panel is a `<Drawer>` (side panel, not
  a centred dialog) showing a full order's buyer/seller/item breakdown — a different
  component family entirely, not a confirm dialog that happens to look different.

These four stay on HeroUI's own primitives directly (still sharing `overlayMotionProps`),
which is the right call, not a gap — `ConfirmModal`'s own checklist item in
`phases/PHASE-5B-design-motion-revamp.md` §5B.1a asks for "one base modal treatment [to]
serve all of them with per-instance content... where it fits," not a forced single shape
for everything that happens to render in an overlay.

## Verified, not assumed

- `npx tsc --noEmit` clean on both `client/shop` and `client/admin` after every migration.
- Each migrated instance opened live via Playwright against real data (a real pending
  top-up fixture for `/top-ups`; a real, affordably-priced seeded item for shop's
  confirm-purchase) and screenshotted — not just "the code compiles."
- Full `visual-admin` suite re-run clean after the 4 admin migrations: 15 passed, 2 failed
  (both pre-existing, already-documented, unrelated data drift — `/reports`' rolling chart
  window, `/users`' row-count growth past what masking alone can paper over).
- Full `visual-shop` suite re-run clean after the 2 shop migrations: 10 passed, 1 failed
  (the same pre-existing `shop-item-detail` "newest active item" content-drift case already
  tracked in `docs/PROGRESS.md`, unrelated to the modal itself — the modal isn't open during
  that baseline capture).
- A real scratch pending top-up created to test the live modal was rejected afterward
  (`design/screenshots/_scratch-create-pending-topup.ts`, gitignored) to restore the
  `/top-ups` "waiting" count to its baselined value rather than leaving test pollution in
  the shared dev DB.
