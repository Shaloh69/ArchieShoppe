# Phase 5B §5B.0 — full shared-component inventory

**Date:** 2026-10-12
**Status:** audit output, not a decision per se — this is what §5B.1a's checklist is built
from, referenced from `phases/PHASE-5B-design-motion-revamp.md` §5B.0 rather than inlined
there because of its length.

## Method

For every file under `client/{shop,admin,kiosk}/components/` and
`packages/design-system/react/`, grepped that app's own `app/` tree for real imports
(not just "the file exists") before calling anything "reused." `client/web` is excluded
entirely — it's dead code per `docs/decisions/client-app-topology.md`, confirmed again
this session (its own `page-transition.tsx`/`shell-nav.tsx`/`theme-switch.tsx` copies are
not a second live instance of anything, just unreferenced scaffold).

## Real, reused components — these get a template + a deliberate revamp decision

| Component | Where it lives | Real call sites | Notes for §5B.1a |
|---|---|---|---|
| Admin sidebar nav | `admin/components/unithrift/shell-nav.tsx` | `(workspace)/layout.tsx`, every one of admin's 12+ pages via that layout | The one real "sidebar" in this codebase — collapsible, `OPERATIONS`/`ANALYTICS`/`GOVERNANCE` groups, driven by `config/navigation.ts`. Distinct component from anything shop/kiosk has. |
| Shop top nav + bottom tab bar | inlined in `shop/app/(main)/layout.tsx` (not its own component file) | every shop page under `(main)/*` | **Not extracted** — ~260 lines of header nav + mobile bottom nav + icon SVGs live directly in the layout. Worth extracting into a real `<ShopNav/>` component as part of this phase's own revamp, not just re-skinning in place. |
| Kiosk nav | none — no persistent nav chrome | n/a | By design: kiosk is full-screen flow screens (welcome → buy/sell), not a navigable app shell. Confirm this stays true before assuming a kiosk "nav bar" template is even needed. |
| Modal/overlay pattern | HeroUI `<Modal>` + `overlayMotionProps` (`packages/design-system/react/variants.ts`) | 9 instances across shop/admin (confirm dialogs, seller-upgrade, refund/cashout approval, edit-profile, admin lock/unlock, reject-refund) | No custom wrapper component exists today — every instance composes HeroUI's primitive directly with the shared motion props. §5B.1a's "one base modal treatment" idea means building a real `<ConfirmModal/>` (or similar) now, not re-skinning something that doesn't exist yet. |
| `state-block.tsx` / `status-chip.tsx` / `responsive-table.tsx` | duplicated per-app: `admin/components/unithrift/*`, `shop/components/unithrift/*` | admin: 10 pages (transactions, top-ups, cashouts, lockers, overview, refunds, reports, users, audit, listings). shop: 3 pages (wallet, sell, listings) | Real, reused, but copy-pasted between apps rather than shared via `packages/design-system`. A revamp pass is a natural point to collapse into one shared version — not required, but worth a deliberate yes/no, not silent duplication x2. |
| `connection-status-banner.tsx` | duplicated per-app: `shop/components/unithrift/*`, `admin/components/unithrift/*` | both apps' root `layout.tsx` | Same duplication pattern as above — one component, two copies. |
| `chart-kit.tsx` | `admin/components/unithrift/chart-kit.tsx` | 3 analytics pages (`inventory`, `orders`, `verification`) | The Recharts wrapper — `CLAUDE.md` §2's "one and only charting library" lives here. |
| `become-seller-banner.tsx` | `shop/components/unithrift/` | `(main)/layout.tsx` | Renders on every shop page (banner slot, not route-gated). |
| `manual-top-up.tsx`, `topup-success-burst.tsx` | `shop/components/unithrift/` | `/wallet` | Paired — the GCash manual top-up form and its success animation (Phase 3 §3.3). |
| `alpha-keypad.tsx` | `kiosk/components/unithrift/` | `/buy/login`, `/sell/code`, and other PIN-entry screens | Named explicitly in the phase file's own §5B.1a starter list. |
| `camera-capture-panel.tsx` | `kiosk/components/unithrift/` | `/sell/place`, `/return` | Named explicitly in the phase file's own §5B.1a starter list. |
| `kiosk-connection-guard.tsx`, `kiosk-idle-guard.tsx` | `kiosk/components/unithrift/` | `welcome`, `buy`, `return`, `layout`, `sell/place`, `sell/code` | Idle-timeout guard carries the Phase 4 §4.1 privacy fix (`CLAUDE.md`-relevant — don't regress it while touching this). |
| `qr-code.tsx` | `kiosk/components/unithrift/` | `welcome` (pickup QR) | |
| `<StatusPill/>`, `<Skeleton/>`, `<LockerUnlockAnimation/>`, `<AnimatedBackground/>`, `<PageTransition/>`, `<BootLoader/>` | `packages/design-system/react/` | all three apps via the shared package | Already-centralised design-system primitives — these are this phase's primary build surface (§5B.1–5B.6), not new discoveries. |

## Confirmed dead (scaffold leftovers) — not touched, not templated

Verified by grepping each app's own `app/` tree and finding zero real imports — the same
check that already caught kiosk's dead `shell-nav.tsx`/`theme-switch.tsx` in the
2026-10-04 Phase 4 session (that finding still holds, re-confirmed this session):

- `{shop,kiosk}/components/navbar.tsx`, `{shop,kiosk}/components/unithrift/shell-nav.tsx`
- every app's `theme-switch.tsx` and `counter.tsx` (HeroUI starter-template leftovers,
  `client/web`'s own unmodified originals copy-pasted into each split app at some point)
- kiosk's own `state-block.tsx` / `status-chip.tsx` / `responsive-table.tsx` copies
  (kiosk has no list/table/grid UI — consistent with Phase 3 §3.1's reasoning for why
  kiosk got zero `loading.tsx` files either)
- `icons.tsx` stays alive only transitively (admin's real `shell-nav.tsx` imports it);
  for shop/kiosk, where only the dead `theme-switch.tsx` references it, it's dead too

## Standing gap, not this phase's fault

`design/templates/` has 16 `admin-*` + 9 `shop-*` PNGs and **zero** `kiosk-*` — Phases 2/4
built kiosk pages against real templates at the time but the convention of saving one to
`design/templates/` per the exact naming pattern wasn't followed for kiosk specifically
(or the files were lost). Not retroactively fixed here — every kiosk page/component this
phase touches gets a fresh template under the current hard rule anyway, which closes the
gap going forward without needing an archaeology pass on already-shipped work.
