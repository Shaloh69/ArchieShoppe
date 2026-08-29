# PHASE 3 — Animation & Motion Layer

**Goal:** a consistent, purposeful motion system — loading screens, page transitions,
micro-interactions — built as shared, reusable primitives rather than one-off animations
per page. Every motion choice should reinforce "trustworthy handoff of a physical item,"
not just look busy.

## 3.1 Loading screens
- [ ] **App boot / initial load:** full-screen loader using the `<AnimatedBackground />`
      from Phase 1 plus a centered Lottie mark (a simple line-drawn tote-bag or locker
      icon looping) — source free CC-licensed Lottie files from
      https://lottiefiles.com/free-animations/loading (verify per-file license, do not
      assume the whole site is free-use)
- [ ] **Route-level loading (Next.js `loading.tsx` per route group):** skeleton screens
      matching each page's actual layout (card grid skeleton for `/app/browse`, table-row
      skeleton for admin tables, etc.) — build ONE `<Skeleton />` primitive with
      variant props, don't hand-roll a new skeleton component per page
- [ ] **Inline/button loading:** spinner-in-button pattern for form submits, disable +
      visually indicate pending state, always pair with a timeout/error fallback so a
      hung request doesn't spin forever with no escape

## 3.2 Page & state transitions
- [ ] Route transitions: Framer Motion `AnimatePresence` wrapping the app shell — a
      restrained fade+slight-rise (150–200ms), not a full-page wipe. Kiosk transitions
      (3.4 below) are allowed to be more expressive since they're a controlled, single
      device — the general web app should stay quick, since it needs to feel fast on
      variable student mobile data, not just pretty.
- [ ] Modal/drawer open-close: consistent spring config across all overlays (cart, item
      quick-view, admin action confirmations) — define once as a shared Framer Motion
      `variants` object, import everywhere.
- [ ] Toast/notification enter-exit: slide+fade, auto-dismiss timing consistent across
      the app (define once, e.g. 4s default, 6s for anything error-level).

## 3.3 Micro-interactions
- [ ] Button press feedback (scale 0.97 on `:active`, instant, no delay)
- [ ] Locker status pill state changes animate color, not just snap (EMPTY→LOCKED→
      OCCUPIED etc. — ties to the token colors from Phase 1 §1.5)
- [ ] "Item verified" trust badge on item detail: a small celebratory but restrained
      check-mark draw-on animation, once, on first view (not on every re-render)
- [ ] Wallet top-up success: brief confetti-adjacent but on-brand success animation —
      keep it short (<1.5s), never block the next action

## 3.4 Kiosk-specific transitions (heavier, since kiosk is a single controlled device)
- [ ] Attract-loop ↔ active-session transition: full-screen crossfade with a "waking up"
      motion when a user touches the idle screen — see Phase 4 for the full idle-loop spec
- [ ] Locker unlock sequence: a real-time animated visual of "your locker is opening" that
      is synced to the actual WebSocket `LOCKER_UPDATE` message, not a fixed-duration fake
      animation — if the real unlock takes 5s (per `Analyzation.md` §11 relay timing), the
      animation must reflect actual state, not guess at timing and desync from hardware
- [ ] Camera capture countdown ("3…2…1… hold still") synced to the actual
      `getUserMedia`/canvas capture call

## 3.5 Performance discipline
- [ ] Every animation respects `prefers-reduced-motion` (except the kiosk, which is a
      fixed public device with no user OS preference to read — kiosk motion should
      instead be dampened by default and only "expressive" during idle/attract mode, not
      during an active transaction)
- [ ] No animation blocks user input — a user must always be able to interrupt an
      in-progress transition by tapping the next thing
- [ ] Run a Lighthouse/perf check after this phase — animations should not drop the app
      below a reasonable CLS/INP score; note results in `docs/reports/phase-3-perf.md`

## Definition of done
- [ ] `docs/PROGRESS.md` updated: this phase marked complete, next phase named as the
      next concrete step (per `CLAUDE.md` §6) — do this before moving on or clearing context
- [ ] Shared `<Skeleton />`, `<PageTransition />`, `variants.ts` (shared Framer Motion
      configs), and `<LockerUnlockAnimation />` components exist and are used everywhere
      loading/transitions occur (grep for ad-hoc duplicate animation code — there
      shouldn't be any by the end of this phase)
- [ ] `docs/reports/phase-3-perf.md` committed with before/after Lighthouse numbers
