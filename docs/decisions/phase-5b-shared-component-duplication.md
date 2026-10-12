# Phase 5B §5B.1a — collapse-or-leave decision for the 4 duplicated components

**Date:** 2026-10-12
**Status:** decided and executed, same reasoning class as `docs/decisions/phase-5b-confirm-
modal.md` (which the phase file's own checklist explicitly asked this to follow).

## The question

`docs/decisions/phase-5b-component-inventory.md` flagged four components duplicated
byte-for-byte (or near-identical) between `client/admin` and `client/shop`:
`state-block.tsx`, `status-chip.tsx`, `connection-status-banner.tsx`,
`responsive-table.tsx`. Each needed a deliberate yes/no on collapsing into
`packages/design-system`, not a silent "leave as-is."

## Method — checked the real HeroUI source, not assumed from the Modal precedent

`<ConfirmModal/>` stayed duplicated because HeroUI's `<Modal>` needs its overlay/portal
machinery wired to the SAME physical module instance as the app's own `<HeroUIProvider>` —
`packages/design-system` and each consuming app install their own HeroUI/framer-motion
copies independently (this repo is deliberately not an npm workspace, confirmed again this
phase by the Mascot/LockerUnlockAnimation `repeat: Infinity` freeze bug), so a
design-system-local `<Modal>` risks a broken, not just mis-themed, dialog.

That risk is NOT uniform across every HeroUI component, so each of the four got its own
check rather than inheriting Modal's answer by analogy:

- Grepped `@heroui/button` and `@heroui/card`'s own source: both call
  `useProviderContext()` from `@heroui/system` for provider-level defaults
  (`disableAnimation`, etc).
- Grepped `@heroui/chip`'s own source: **zero** `createContext`/`useProviderContext`
  references — it reads no provider context at all.
- `@heroui/system`'s own `ProviderContext` is `createContext({...real defaults...})`, not
  `createContext(undefined)` — so a component reading a DIFFERENT physical context
  instance doesn't crash or silently inherit `undefined`, it falls back to that context's
  own baked-in default values. Confirmed no app in this repo overrides those defaults
  today (no app passes a non-default `disableAnimation` et al. to `<HeroUIProvider>`), so
  this is currently a safe gap for a context-reading component — but a real, same-class
  risk as Modal's for the future, not zero risk, which is why it still decided the Button/
  Card question rather than being waved away.

## Decisions

| Component | Decision | Why |
|---|---|---|
| `connection-status-banner.tsx` | **Collapsed** into `packages/design-system/react/connection-status-banner.tsx` | No HeroUI dependency at all — only `framer-motion`'s `AnimatePresence`/`motion.div`, a one-shot enter/exit on a boolean flip. Same proven-safe class as `<Mascot/>`'s finite "wave"/"celebrate" gestures (the duplicate-module bug only hit `repeat: Infinity`). The only per-app variable was `API_BASE` (`process.env.NEXT_PUBLIC_API_URL`, identical env var name in both apps) — now a required `apiBase` prop instead of an inlined import, so the package stays env-read-free. |
| `responsive-table.tsx` | **Collapsed** into `packages/design-system/react/responsive-table.tsx` | Plain div + scroll listener + `ResizeObserver`, no HeroUI primitive at all after admin's own earlier fix (originally wrapped HeroUI's `<ScrollShadow>`, which applies its className to an inner element — see that file's old comment). **Real, confirmed bug found while deciding this**: shop's copy was never backported to admin's div-based fix and still had the original overflow bug live. Collapsing fixes the drift permanently instead of relying on two files staying in sync by hand. |
| `status-chip.tsx` | **Partially collapsed** — the render shell moved to `packages/design-system/react/status-chip.tsx` (`<Chip>`, no context dependency, confirmed above); each app kept a ~15-line wrapper of the same name that resolves its own status enum (`orderStatusClass` etc. from `lib/unithrift-status.ts`) to a className and calls the shared shell. The enum-to-colour mapping is real app-specific product data, not UI, so it stays local — this is the same shape as `<ConfirmModal/>` taking a `tone`/`icon` prop from its call site rather than hardcoding one. | Zero context risk on the part that moved; the part that didn't move isn't really "UI duplication," it's product data that happens to live in two apps because the two apps are two codebases. |
| `state-block.tsx` (`EmptyBlock`/`ErrorBlock`/`LoadingRows`/`CardFrame`) | **Left duplicated**, kept in lockstep by hand (both copies are still byte-identical after this session's edits) | `EmptyBlock`/`ErrorBlock`/`CardFrame` all render `<Button>` and `<Card>` — the one real context-risk pair identified above. Not worth the same risk class Modal already avoided for two components whose entire job is simple presentational framing. `LoadingRows` is already a thin pass-through to the already-shared `<Skeleton/>`, so there's nothing left to collapse there independently. |

## Richness pass applied in the same commit (not a separate pass later)

- `<ResponsiveTable/>`: fade-edge scroll affordance — two gradient masks that only show on
  the side that still has unscrolled content (tracked via `scrollLeft`/`scrollWidth` +
  `ResizeObserver`, not a one-time measurement), blending into `--color-surface-bg-2` (the
  card/table surface every real call site renders on — checked, not assumed: admin's
  `<Table>` instances carry `bg-surface-bg-2` on `classNames.base`, shop's sit inside a
  `bg-surface-bg-2` `<Card>`).
- `<StatusChip/>`: a brief ring-flash (`status-chip-flash` keyframe, `theme.css`) on a
  genuine status CHANGE, not just the pre-existing colour fade — keyed by `value` so it
  only replays on a real transition. CSS `@keyframes`, not Framer (the proven-safe class
  this whole phase has used for every continuous/triggered animation since the duplicate-
  instance finding).
- `<ConnectionStatusBanner/>`: added a small wifi-off glyph next to the existing pulsing-dot
  + spring-in banner, for a bit more visual character than a bare dot.
- `<EmptyBlock/>` (both copies): now shows `<Mascot pose="idle"/>` above the empty-state
  text — this directly fulfils the "mascot in empty states" extension §5B.1 flagged as
  real, separate, not-yet-built future work (shop `/listings` "No listing records", shop
  `/wallet` "No transactions yet" — both verified live via screenshot, not assumed).
  `<ErrorBlock/>` gets a plain warning-triangle glyph instead — a cheerful mascot on an
  error felt wrong, kept deliberately separate.

## Verification

- `tsc --noEmit` clean on both `client/admin` and `client/shop` after every step (had to
  add `@heroui/chip@2.2.24` — matching both apps' installed version — to
  `packages/design-system`'s own `devDependencies`/`peerDependencies`, the same pattern
  already established for `@heroui/skeleton`; `status-chip.tsx` didn't type-check without
  it, confirming the package genuinely needs its own copy to resolve the import even though
  it reads no provider context from it).
- Live screenshots: admin `/listings` (table + `<StatusChip/>` "REMOVED" badges render
  correctly), admin `/top-ups` (confirms the page still loads after the root `layout.tsx`
  change), shop `/listings` and shop `/wallet` (both show the new `<Mascot/>` empty state
  live, not just in isolation).
- `npm run test:visual` (`visual-shop` + `visual-admin`, 28 tests): 24 passed, 4 failed —
  all 4 are the already-documented pre-existing data-drift class from Phase 5 §5.3/§5.4
  (`item-detail`, `/users`, `/reports` — masked-table/live-data churn — and
  `/analytics/orders` — live chart data moving again since the last `--update-snapshots`).
  **One of the 4 failures on the FIRST run (`/overview`) was new and investigated rather
  than assumed pre-existing**: its "actual" capture showed the page frozen on its loading
  skeleton — re-ran that single test alone once the admin dev server had finished its
  on-demand Turbopack compile for that route (this session had just restarted all four dev
  servers from a cold session-gap state, per `CLAUDE.md` §8/G8) and it passed clean; a
  full suite re-run afterward confirmed `/overview` stayed clean and only the 4 known
  items remained. Not re-captured as a "fix" — it was never actually broken, just caught
  mid-cold-compile.
