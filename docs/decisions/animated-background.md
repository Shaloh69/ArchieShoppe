# Decision: "Locker Grid Drift" for the animated background

**Date:** 2026-08-29
**Phase:** 1 §1.4
**Status:** Decided. `CLAUDE.md` §7.5 names this explicitly as a judgment call to make and
document rather than stop for.

## The three candidates

`phases/PHASE-1-design-system.md` §1.4 offers three concepts and requires picking one and
speccing it fully rather than half-building all three.

1. **Locker Grid Drift** — a slow field of soft outlined rounded rectangles echoing the
   six physical slots, drifting in loose parallax, with an occasional square filling with a
   warm accent tone and fading back out.
2. **Paper grain drift** — animated noise/grain plus drifting torn-paper-edge shapes.
3. **Campus map trace** — a faint line drawing of buyer → locker → seller paths, slowly
   drawing and redrawing.

## Decision: Locker Grid Drift

### Why

**It encodes the actual mechanic, not a mood.** UniThrift is six lockers. Everything the
product does is an item arriving in a slot and a different person collecting it. A square
quietly filling with warm colour and fading is that event, rendered as ambience. The other
two candidates gesture at adjacent feelings — "secondhand", "campus" — without saying
anything about how the system works.

**It is the only one that is cheap enough for the kiosk.** This runs 24/7 on physical
hardware against a <2% CPU budget, and that constraint decides the question on its own:

- *Paper grain* needs real noise. SVG `feTurbulence` is one of the most expensive filter
  primitives there is and it re-rasterises on every animated frame; a tiled PNG avoids that
  but then the grain cannot animate without compositing work. Either route spends the whole
  CPU budget on texture. **Disqualified on performance, not taste.**
- *Campus map trace* animates `stroke-dashoffset` over complex paths. Each frame re-strokes
  the geometry, which is real per-frame CPU on an integrated GPU. It also implies a
  geography we have no data for — the paths would be invented, and an invented map on a
  campus product reads as decoration pretending to be information.
- *Locker Grid Drift* is a handful of `<rect>` elements moved by `transform` and faded by
  `opacity`. Both are compositor-only properties: they do not trigger layout or paint, so
  the animation runs off the main thread. Roughly 20 rects at ~0.15 Hz costs approximately
  nothing.

**It degrades honestly.** Frozen to a static frame under `prefers-reduced-motion` or
`NEXT_PUBLIC_QA_MODE=1`, it is still a composed thing — a soft grid on beige. A frozen
grain field is just texture, and a frozen path trace is an unfinished drawing.

### Rejected, and what would change my mind

Paper grain is the better *pure aesthetic* match for "vintage paper and canvas tote", and
if this were a marketing site with no kiosk it would be a closer call. The 24/7 hardware
constraint is what settles it. If the kiosk attract loop later moves to a machine with a
discrete GPU, grain could be revisited **for the kiosk only** — but the web app and kiosk
sharing one background is worth more than either being individually optimal.

## Specification

**Component:** `packages/design-system/react/animated-background.tsx`,
exported as `<AnimatedBackground />`.

| Property | Value | Why |
|---|---|---|
| Technique | Inline SVG + CSS keyframes | No canvas, no WebGL, no `requestAnimationFrame`. Nothing to schedule on the main thread. |
| Animated properties | `transform` and `opacity` only | Compositor-only. Anything touching layout or paint would blow the budget. |
| Cell count | 18 rects across 3 parallax layers | Enough to read as a field, few enough to stay cheap. |
| Opacity ceiling | 6% (`--ab-max-opacity`) | `CLAUDE.md` §3 and §1.4 both require it never compete with foreground text. The palette's contrast gate assumes a clean background, so the background must stay effectively invisible to it. |
| Drift period | 60s, 90s, 120s per layer | Deliberately co-prime-ish so the composition does not visibly loop. |
| Fill pulse | one cell at a time, 14s cycle, staggered | The "item placed / item collected" beat. More than one at a time reads as decoration rather than event. |
| Kiosk variant | `intensity="attract"` raises the ceiling to 10% | Phase 4 §4.2 wants the idle screen to catch a passing glance. Still capped. |
| Reduced motion | Freezes to frame 0 | Not slowed — `phases/PHASE-1` §1.4 is explicit that slowing is not the same as stopping. |
| QA mode | Freezes to frame 0 | Otherwise every Phase 5 `toHaveScreenshot()` diff is flaky by construction. |
| Accessibility | `aria-hidden="true"`, `pointer-events: none` | It is ambience. It must never be reachable by a screen reader or intercept a tap. |

### The freeze is one mechanism, not two

Both `prefers-reduced-motion` and QA mode resolve to the same thing: the SVG renders with
its animations at `animation-play-state: paused` and a negative delay that lands every
element on a deterministic frame. One code path means the frame a screenshot captures is
exactly the frame a reduced-motion user sees — so Phase 5 is testing what people actually
get, rather than a third rendering that exists only in tests.

## Verification

`packages/design-system/build-palette.py` guarantees the palette's contrast assuming a flat
background. The 6% ceiling is what keeps that guarantee true in practice: at 6% opacity
over `--color-canvas`, the darkest cell shifts background luminance by under 1%, which
moves no checked pairing below its threshold.

Perf is verified in Phase 3 §3.5's Lighthouse pass and again in Phase 7 §7.4 on the real
kiosk hardware — a dev laptop proving it is cheap proves very little about the kiosk PC.
