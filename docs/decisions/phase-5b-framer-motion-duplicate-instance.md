# Real finding: `packages/design-system` runs its own separate framer-motion instance, and `repeat: Infinity` animations sourced from it silently never advance

**Date:** 2026-10-12 (update same day: `<LockerUnlockAnimation/>` independently re-verified live)
**Status:** root cause confirmed and isolated; worked around locally in `<Mascot/>` (CSS
`@keyframes` for continuous motion instead of Framer `repeat: Infinity`). **Update:**
`<LockerUnlockAnimation/>`'s own "opening"-state pulsing rings are now independently
confirmed frozen too, live, not just predicted by mechanism — see "Independent
re-verification" below. The dependency resolution itself is still NOT fixed — that's the
real remaining follow-up.

## What was being built

`<Mascot/>`'s idle bounce (`y: [0,-4,0]`, `repeat: Infinity`) and the price-tag charm's
pendulum sway (`rotate: [-6,6,-6]`, `repeat: Infinity`) — straightforward Framer Motion
keyframe loops, the same pattern `<LockerUnlockAnimation/>`'s "opening" state pulsing rings
already use in this same package.

## What actually happened

Wired into `/welcome` (kiosk), screenshotted, looked right — then measured per `CLAUDE.md`
§1.2/§9 ("verify the output, not the status") rather than trusting the screenshot alone,
sampling `getComputedStyle(el).transform` across real frames the way every other animation
claim in this project's history has been verified (Phase 3's trust-badge/topup-burst
entries in `docs/PROGRESS.md` are the precedent). The bounce and the pendulum sway were
both **completely frozen** — identical computed transform across 8+ samples spanning
multiple full animation periods.

## Isolation, each step actually measured, not guessed

1. Ruled out `prefers-reduced-motion`/QA-mode gating in the component's own logic: a
   `data-motion-paused` DOM marker confirmed the gate itself resolved `false` — the
   un-gated animation target was genuinely being passed to Framer and it still didn't move.
2. Ruled out a stale Turbopack/HMR graph: killed the dev server by its exact PID (`netstat`
   → `Stop-Process -Id`, never by name, per `CLAUDE.md`/G9), deleted `.next`, cold-booted
   fresh. Identical freeze.
3. Ruled out "wrong measurement method": a sibling, genuinely-working animation
   (`getBoundingClientRect` on a scratch `motion.div` placed directly in `welcome/page.tsx`,
   using the KIOSK APP's own `framer-motion` import, not the design-system package's) moved
   correctly through real frames in the exact same page, same browser tab, same moment.
4. Ruled out SVG-attribute ambiguity as the (sole) cause: Framer Motion treats `x`/`y` on an
   `<svg>`-tag motion component as the native SVG positioning *attribute* (meaningful for a
   nested `<svg>` inside another `<svg>`'s coordinate system), not a CSS transform — real,
   separate bug, fixed by moving the bounce to a wrapping `motion.div` — but the freeze
   persisted after that fix too, so it wasn't the whole story.
5. Ruled out the children (SVG tree) causing the parent `motion.div` to fail: stripped
   `<Mascot/>` down to the bounce div with a single inert `<div>` child, no SVG, no nested
   motion elements at all. Still frozen.
6. **Confirmed root cause**: stashed each copy's exports on `window` —
   `window.__framerFromDesignSystem` (imported from inside
   `packages/design-system/react/mascot.tsx`) vs `window.__framerFromKioskApp` (imported
   from inside `client/kiosk/app/welcome/page.tsx`) — and compared identity.
   `sameModule / sameMotion / sameAnimatePresence / sameMotionConfig` were all `false`.
   **Two physically separate `framer-motion` module instances are loaded into the same
   page.** `packages/design-system/node_modules/framer-motion` and
   `client/kiosk/node_modules/framer-motion` are two different copies on disk (confirmed:
   `realpath` on each resolves to a different directory; this repo's root `package.json`
   says explicitly it is "not a workspace root — client/shop, client/admin, client/kiosk
   and server each keep their own package.json and node_modules," so there's no hoisting
   mechanism that would dedupe them). `react`/`react-dom` are *also* duplicated on disk the
   same way, but evidently get deduped at the bundle level by Turbopack (no "invalid hook
   call" symptoms, hooks work fine) — framer-motion does not get the same treatment.
7. **Narrowed the actual symptom**: a single-target Framer animation
   (`animate={{ rotate: 45 }}`, no `repeat`) sourced from the SAME design-system-local
   framer-motion copy genuinely reached 45° over real frames — so the duplicate instance
   does not break Framer outright. Only `repeat: Infinity` keyframe loops sourced from that
   copy are affected; every one-shot animation already shipped from this package
   (`<PageTransition/>`'s fade+rise, the modal spring, toast motion, `<BootLoader/>`'s
   bounded-3-loop Lottie — not Framer `repeat` at all) is unaffected by this specific bug.

## Why this likely happened

Phase 3's own close-out (`docs/PROGRESS.md`, "Turbopack can't resolve third-party packages
from inside the transpiled `packages/design-system`") already found Turbopack couldn't
resolve `framer-motion` from inside the package without a local copy, and fixed it by
adding `framer-motion` as a `devDependency` there (`npm install` run inside the package
directory) alongside the `peerDependency` entry that was meant to let it share the
consuming app's copy. Without real npm/pnpm/yarn workspace hoisting in this repo (a
deliberate choice — see `package.json`'s own description), that local install created a
real, separate `node_modules/framer-motion` that Node/Turbopack's nearest-wins resolution
picks up for every file under `packages/design-system`, instead of ever reaching the
consuming app's copy. The `peerDependency` entry documents the *intent* (variants.ts's own
comment: "every app already depends on the same framer-motion version; this package does
not duplicate it") but nothing in this repo's install topology actually enforces it.

## What was done about it here

`<Mascot/>`'s continuous idle motion (bounce, price-tag sway, eye blink) is CSS
`@keyframes` instead of Framer `repeat: Infinity` — the exact mechanism
`<AnimatedBackground/>` already uses for its own continuous ambient motion, including the
same `prefers-reduced-motion`/`data-qa-mode` freeze rule copied verbatim. The one-shot
"wave" and "celebrate" gestures stayed as finite (non-repeating) Framer keyframe sequences,
the class of animation proven to work through the duplicate instance.

## Independent re-verification: `<LockerUnlockAnimation/>`'s pulse rings, confirmed live

Done in the §5B.1a session, before starting that checklist item, per this file's own
"worth a direct check" note. The real kiosk `/buy` flow can't reach the `'opening'` state
on this dev machine by itself — there's no ESP32 attached, so `verifyPersonalCode` always
comes back `unlocked: false` and `/buy/success` renders `state="failed"` directly (the
page's own `!unlocked ? "failed" : pollState` ternary), never `"opening"`. Drove the real
flow up through a genuine order (real seller, real ACTIVE item, real funded buyer, real
`/buy/login → browse → item → confirm` round trip) to get a real `orderId`/`slotId`/`code`,
then re-navigated to the same real `/buy/success` URL with only `unlocked=true` forced —
reproducing exactly what the page would render had a real ESP32 dispatch succeeded, through
the real page and the real `useLockerUnlock` polling hook, with only the unreachable
hardware dispatch substituted (scratch script, gitignored, not committed:
`design/screenshots/_scratch-verify-locker-unlock-freeze.ts`).

Sampled `getComputedStyle()` on the ring element via an in-page `requestAnimationFrame`
loop (241 samples over ~4s, no Node round-trip inside the loop — same method that caught
the `<Mascot/>` freeze and Phase 3's trust-badge/topup-burst animations). Hit the exact same
`__name is not defined` tsx/esbuild gotcha Phase 3 §3.3 already documented for
`addInitScript` with a function argument — same fix (pass `page.evaluate` a string, not a
function).

**Result: frozen, confirmed.** All 241 samples identical — `opacity: 0`, `transform:
matrix(1.25, 0, 0, 1.25, 0, 0)` — which is the keyframe's own END target
(`animate={{ opacity: 0, scale: 1.25 }}`), not the start. Same signature as `<Mascot/>`:
the duplicate-instance `repeat: Infinity` animation renders its first resolved frame once
and then never advances. This is no longer a "near-certain, mechanism-confirmed" prediction
— it's directly observed.

## What is NOT done, flagged for a real follow-up rather than silently left

The dependency duplication itself is still not fixed. A real fix (removing
`packages/design-system/node_modules`'s own copies of the peer deps and making Turbopack
resolve them from the consuming app instead, via `transpilePackages` + a resolution alias,
or moving to real npm workspaces) touches every app's build config and deserves its own
careful, dedicated pass with real before/after verification across all three apps — not a
drive-by change bundled into a mascot or a locker-animation fix. Until that happens:

- **`<LockerUnlockAnimation/>`'s "opening" state pulsing rings need the same CSS `@keyframes`
  treatment `<Mascot/>` already got** — this is now a confirmed bug, not just a prediction,
  and is in scope for §5B.1a's pass over this component (it's named explicitly in the phase
  file's own starter list). Swap the `repeat: Infinity` `motion.span` pulse loop for CSS
  `@keyframes`, keep the `prefers-reduced-motion`/`data-qa-mode` freeze rule identical, and
  re-verify with this same sampling method before calling it done.
- Any FUTURE component added to `packages/design-system/react/` that wants a continuous
  `repeat: Infinity` Framer animation will hit the same wall — use CSS `@keyframes` instead
  (this file's own pattern) until the root dependency issue is fixed.
