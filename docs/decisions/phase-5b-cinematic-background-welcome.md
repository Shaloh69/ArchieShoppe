# Phase 5B §5B.2/§5B.3 — `<AnimatedBackground intensity="cinematic"/>` + kiosk `/welcome` revamp

**Date:** 2026-10-12
**Status:** decided (CLAUDE.md §7.5 judgment call, same class as the Phase 1 animated-background
concept choice and the §5B.1 mascot concept choice — a real design call where two reasonable
answers exist, documented here rather than stopped on).

## Why these two sections are done together

The phase file's own §5B.2 bullet says the richer background "should be most visible" on
`/welcome`, since that's the one screen built to catch a passing glance — and the
continuation prompt for this session flagged the two as "tightly coupled." Building a third
background tier with no real caller, or re-templating `/welcome` without the background
richness it's specifically meant to showcase, would both be half of one decision. One
reference template, one commit of work, two checklist items ticked together.

## §5B.3 — the new `cinematic` tier

**Current ceiling, confirmed still accurate from the §5B.0 audit**: `ambient` caps at 6%
opacity, `attract` at 10% — both genuinely barely-there on a real kiosk screen, confirmed by
eye on the live `/welcome` build before touching anything.

**Decision: add a third tier, `cinematic`, rather than just raising `attract`'s own ceiling.**
`attract` is still used nowhere near its current ceiling being a problem — nothing else in
the audit flagged it — and every other surface using `ambient`/`attract` today
(none use `attract` outside `/welcome` currently, but the type is public API) should not
change behavior just because one screen wants more. A new named tier keeps `ambient`/
`attract`'s existing contracts frozen and gives `/welcome` a tier actually designed for
being looked at, not glanced past.

**What `cinematic` changes, concretely:**
- `--ab-max-opacity` raised to **0.24** (vs. 0.06/0.10) — meaningfully more present without
  drowning foreground content, which still sits on real card surfaces
  (`bg-surface-bg-2/80` + backdrop-blur, `panel-surface`, solid button fills) that hold their
  own contrast regardless of how visible the background gets behind them. Checked at this
  value against the live running app, not chosen from the component in isolation, per the
  phase file's own instruction.
- **Pulse cadence shortens from 14s to 8s** for this tier only (`[data-animated-background="cinematic"]`
  scoped CSS, not a prop-driven duration — the existing per-cell delay values in seconds are
  reused as-is). The six pulse-tagged cells' fixed-second delays land at different relative
  points in a shorter cycle, so more than one cell reads as live at once — the "studio ambience"
  the phase file's own "genuinely cinematic, not a slow content carousel" language asks for,
  vs. the original design's deliberate one-at-a-time restraint (still exactly right for
  `ambient`/`attract`, untouched).
- **A new `.ab-glow` layer, cinematic-only**: two large soft radial-gradient blobs (terracotta
  + amber, the two existing accent families — `--color-terracotta-600`/`--color-amber-600`,
  the SAME tokens `.ab-cell-fill` already reads, no new token added per `CLAUDE.md` §3) drift
  slowly across the frame on independent long periods (140s/190s) and breathe in opacity on a
  slow 11s cycle. Reads as stage lighting behind the mascot/content rather than a second grid
  of cells.

**Performance — still transform/opacity only, still no new animated property class.** The
glow blobs are plain `<div>`s with a `radial-gradient` background (soft falloff baked into the
gradient stops themselves, no `filter: blur()` — blur is a paint-cost property this
component's own file comment already rules out, and a blurred layer this large would be the
single most expensive thing on the page). Both new layers only mount when
`intensity="cinematic"` — `ambient`/`attract` render exactly the DOM they did before, zero
regression risk for `/wallet`, `/browse`, or anywhere else `<AnimatedBackground/>` is used
today (checked by grep: `attract` previously had exactly one caller, `/welcome`, now moved to
`cinematic`; nothing currently assumes `attract`'s old ceiling).

**QA-mode / reduced-motion freeze — same single shared mechanism, extended, not duplicated.**
The existing rule (`prefers-reduced-motion` + `html[data-qa-mode="1"]`, both pausing +
`animation-delay: -2s`) now also matches `.ab-glow`. Re-verified live with the same
measurement method Phase 5 established: sampled `getComputedStyle` on both the grid cells and
the new glow blobs twice, 2s apart, under `page.emulateMedia({ reducedMotion: 'reduce' })`
AND under a real `data-qa-mode="1"` boot — identical both times, both mechanisms, confirming
a genuinely bigger animation still freezes cleanly rather than assuming it from the old tiers'
behavior.

## §5B.2 — `/welcome` re-templated and elevated

**Real reference pulled live via Playwright** (the MCP browser tool was hung this session —
same class of failure already documented in `docs/decisions/` from an earlier §5B.1a session;
worked around the same way, a short-lived scratch script driving `chromium.launch()`
directly), saved to `design/templates/kiosk-welcome.png`: Dribbble's "kiosk interface" search
results — bold color-blocked self-service ordering UIs, large illustrated touch targets, and
one real dark-lobby "WELCOME" idle-kiosk photo (Iryna Buchak) that's the closest real match to
this screen's own job: a promotional, idle, "come interact with me" surface, not a working
in-flow screen.

**What changed, presentation-layer only — the admin-configurable `KioskAdSlide` pipeline
(`kioskAdSlidesApi.active()`, the `renderSlide()` switch, `HowItWorksSlide`/
`RecentItemsSlide`/`SafetySlide`/`QrSlide`, `FALLBACK_SLIDES`) is untouched, same data shapes,
same four slide kinds, no API contract change (`CLAUDE.md` §2):**
- `<AnimatedBackground intensity="attract"/>` → `intensity="cinematic"`.
- **Slide transitions**: flat 0.6s opacity crossfade → a combined opacity + scale + y move
  (enter from `scale: 1.04, y: 10`, exit to `scale: 0.98, y: -10`), 0.8s, `EASE.outSoft` — still
  one `AnimatePresence mode="wait"` pair, still a finite one-shot transition per slide change
  (the proven-safe Framer class, no `repeat`), just with more presence than a plain fade.
- **Mascot**: `h-16 w-16` → `h-24 w-24`, given a soft CSS-only radial glow halo behind it
  (reusing the same terracotta/amber tokens as the background glow, so the mascot visually
  reads as lit by the same "stage" the background now has) — the halo is a plain CSS
  `@keyframes` opacity breathe, same freeze mechanism copied verbatim from `<Mascot/>`'s own
  established pattern, not a new animation class to reason about.
- **First-mount reveal**: the whole content stack (background chrome aside) now enters once
  with a `scale: 0.94 → 1, opacity: 0 → 1` Framer one-shot on mount (420ms,
  `DURATION.slow`/`EASE.outSoft`, the same duration token kiosk's own page-transition variant
  already uses for "kiosk, deliberate emphasis") — the screen now visibly "arrives" instead of
  snapping straight to slide 0, exactly once per real mount (idle-timeout return to `/welcome`
  included, since that's a genuine fresh mount of this component).
- **BUY/SELL buttons**: kept their existing `.kiosk-glow-action`/`.btn-cta`/pulse — added a
  staggered entrance (80ms apart) on the same first-mount reveal, and reused the project's own
  existing `.sale-shimmer`-style background-position sweep (already proven in
  `become-seller-banner.tsx` this phase) on the button label row, not a new keyframe.

**Deliberately NOT changed**: slide content, slide timing/`durationMs` handling, the
idle-timeout `logout()` belt-and-suspenders effect, the `wake()` tap-to-navigate flow and its
own full-screen expanding-circle transition (Phase 3 §3.4's own "waking up" treatment — still
the right mechanism for the moment of the actual tap, not something this section's own
"idle/promotional" scope touches).

## Verification

- `tsc --noEmit` clean on `client/kiosk` and `packages/design-system`.
- Live frame sampling via a real browser (`getComputedStyle`, sampled 2s apart across 3
  frames, no Node round-trip inside the measured window): under normal conditions the glow
  blob's `transform`/`opacity`, the mascot halo's `transform`, the cell-fill `opacity`, and the
  BUY/SELL shimmer's `background-position` all genuinely progressed every sample. Under
  `page.emulateMedia({ reducedMotion: 'reduce' })` AND under a real `data-qa-mode="1"` boot
  (set via `addInitScript` + a `MutationObserver` waiting for `documentElement`, the same
  pattern Phase 5 already had to use), all four were byte-identical across all 3 samples both
  times — the freeze mechanism holds for every new animated element, not just the ones carried
  over from before.
- **Real tooling gotcha hit and worked around, not a code bug**: the Playwright MCP browser
  tool (`browser_navigate`/`browser_take_screenshot`) was hung this session — confirmed by a
  plain `https://example.com` navigation also timing out — the same class of failure a prior
  §5B.1a session already hit and documented. Worked around identically: a short-lived scratch
  script driving `@playwright/test`'s `chromium.launch()` directly, run from inside the repo
  (a scratch file placed directly under the gitignored `design/screenshots/` rather than the
  session scratchpad — Node module resolution for `@playwright/test` only reaches
  `node_modules` by walking up from the script's own directory, and the scratchpad lives on a
  different drive/tree entirely).
- `npm run screenshot -- http://localhost:3003/welcome ... --kiosk` against the real running
  dev server, reviewed by eye: mascot genuinely visible with its halo (previously present but
  essentially invisible under the old 6px size at this viewport), BUY/SELL buttons carry the
  new gradient/shimmer, background grid reads as more present without crowding the slide
  content's own card surfaces.
- `qa/tests/visual/kiosk-visual.spec.ts`'s existing `kiosk-welcome.png` baseline: first ran
  plain (no `--update-snapshots`) to see whether the real change would even register — it
  **passed** against the OLD baseline (under the suite's 2% `maxDiffPixelRatio` tolerance,
  confirming the changed area is real but proportionally small against a full 1080×1920
  capture, not that nothing changed — visually confirmed by reading both PNGs directly).
  Reviewed both images by eye anyway and judged the baseline should reflect the real current
  design rather than ride on tolerance headroom, per Phase 5 §5.4's own rule for a genuine,
  deliberate change. **A real Playwright-version gotcha found while doing this**: bare
  `--update-snapshots` on Playwright 1.62.1 only rewrites snapshots that are missing or
  failing — it left an already-passing baseline untouched (confirmed: file mtime unchanged,
  `git status` showed no diff after running it). `--update-snapshots=all` is what actually
  forces a rewrite regardless of pass/fail; used that instead, confirmed via `git status`
  showing the baseline PNG as genuinely modified this time.
- Re-ran the full `visual-kiosk` Playwright project afterward: 6 passed, 1 failed
  (`kiosk-buy-browse`, the already-documented pre-existing real-data-drift class from the
  shared dev DB — confirmed fresh by reading the actual diff image: different real item
  titles/prices/thumbnails, e.g. "Visual QA Lamp" vs. "Desk Lamp with Clamp", nothing
  resembling this session's own `/welcome`-only changes). Not caused by this session's work —
  `/buy/browse` doesn't render `<AnimatedBackground/>`, `<Mascot/>`, or anything else touched
  here.
- Grepped every real caller of `<AnimatedBackground/>` before treating this as low-risk:
  exactly one other place (`/welcome`, now on `cinematic`) plus shop's landing page and its
  own `/design-system` reference page, both on the untouched default `ambient` tier — the new
  `cinematic`-only DOM branch cannot regress either.
