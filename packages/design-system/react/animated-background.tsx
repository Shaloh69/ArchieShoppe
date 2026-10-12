'use client';

/**
 * <AnimatedBackground /> — "Locker Grid Drift".
 *
 * A very slow field of soft outlined rounded rectangles, echoing the six physical locker
 * slots, drifting in loose parallax behind content. Every so often one cell fills with a
 * warm accent tone and fades back out — an item being placed, or collected, somewhere on
 * campus, rendered as ambience.
 *
 * Rationale, rejected alternatives and the full spec: docs/decisions/animated-background.md
 *
 * Performance is the binding constraint, not taste: this runs 24/7 on the kiosk PC against
 * a <2% CPU budget (Phase 1 §1.4). Therefore:
 *   - inline SVG and CSS keyframes only. No canvas, no WebGL, no requestAnimationFrame,
 *     no per-frame JavaScript of any kind.
 *   - `transform` and `opacity` are the ONLY animated properties. Both are
 *     compositor-only, so frames never touch layout or paint. Animating x/y/width or
 *     fill would defeat the entire design.
 *
 * It is ambience, so it is aria-hidden and pointer-events:none — never reachable by a
 * screen reader, never able to intercept a tap.
 */

import * as React from 'react';

export interface AnimatedBackgroundProps {
  /**
   * `ambient` (default) caps opacity at 6% — the web app, where this must never compete
   * with foreground text or disturb the palette's contrast guarantees.
   * `attract` raises it to 10% for a kiosk screen meant to catch a passing glance
   * (Phase 4 §4.2). Still capped.
   * `cinematic` (Phase 5B §5B.3) raises it further to 24% and adds a slow-drifting glow
   * layer + a faster pulse cadence — reserved for kiosk `/welcome` specifically, the one
   * screen built to be looked at rather than glanced past. Full reasoning:
   * docs/decisions/phase-5b-cinematic-background-welcome.md.
   */
  intensity?: 'ambient' | 'attract' | 'cinematic';
  /** Extra classes for positioning. The component is fixed-inset by default. */
  className?: string;
}

/**
 * Cells are authored, not generated at runtime.
 *
 * A random layout would differ between server and client render (hydration mismatch) and
 * between Playwright runs (flaky visual diffs). A fixed set is deterministic everywhere,
 * and 18 hand-placed cells compose better than 18 random ones anyway.
 *
 * Coordinates are in a 0-1200 x 0-800 viewBox, scaled with preserveAspectRatio="slice".
 */
const LAYERS: {
  /** Parallax depth — deeper layers drift slower and sit fainter. */
  drift: 'slow' | 'medium' | 'fast';
  opacity: number;
  cells: { x: number; y: number; w: number; h: number; pulse?: number }[];
}[] = [
  {
    drift: 'slow',
    opacity: 0.55,
    cells: [
      { x: 60, y: 90, w: 150, h: 110 },
      { x: 250, y: 60, w: 150, h: 110, pulse: 0 },
      { x: 470, y: 120, w: 150, h: 110 },
      { x: 700, y: 70, w: 150, h: 110 },
      { x: 930, y: 130, w: 150, h: 110, pulse: 7 },
      { x: 150, y: 420, w: 150, h: 110 },
    ],
  },
  {
    drift: 'medium',
    opacity: 0.75,
    cells: [
      { x: 380, y: 330, w: 120, h: 88 },
      { x: 590, y: 400, w: 120, h: 88, pulse: 3.5 },
      { x: 820, y: 340, w: 120, h: 88 },
      { x: 1010, y: 450, w: 120, h: 88 },
      { x: 40, y: 620, w: 120, h: 88 },
      { x: 300, y: 660, w: 120, h: 88, pulse: 10.5 },
    ],
  },
  {
    drift: 'fast',
    opacity: 1,
    cells: [
      { x: 540, y: 620, w: 96, h: 70 },
      { x: 760, y: 660, w: 96, h: 70 },
      { x: 960, y: 610, w: 96, h: 70, pulse: 5.25 },
      { x: 190, y: 230, w: 96, h: 70 },
      { x: 1090, y: 250, w: 96, h: 70 },
      { x: 420, y: 500, w: 96, h: 70 },
    ],
  },
];

/** One cell pulse every 14s, staggered so only one is ever mid-pulse. */
const PULSE_CYCLE_S = 14;
/** Cinematic tier only — same cells/delays, a shorter cycle so several overlap. */
const CINEMATIC_PULSE_CYCLE_S = 8;

const MAX_OPACITY: Record<NonNullable<AnimatedBackgroundProps['intensity']>, number> = {
  ambient: 0.06,
  attract: 0.1,
  cinematic: 0.24,
};

export function AnimatedBackground({
  intensity = 'ambient',
  className = '',
}: AnimatedBackgroundProps) {
  const maxOpacity = MAX_OPACITY[intensity];

  return (
    <div
      aria-hidden="true"
      data-animated-background={intensity}
      className={`pointer-events-none fixed inset-0 -z-10 overflow-hidden ${className}`}
      style={{ ['--ab-max-opacity' as string]: String(maxOpacity) }}
    >
      <style>{STYLES}</style>

      {/* Stage lighting, cinematic tier only — see this component's own intensity doc
          comment above and docs/decisions/phase-5b-cinematic-background-welcome.md. Plain
          divs, not SVG: a radial-gradient's own stops give the soft falloff for free, no
          filter: blur() (the paint-cost property this file's header comment already rules
          out for anything this large). transform + opacity only, same compositor-only
          contract as everything else in this component. */}
      {intensity === 'cinematic' && (
        <>
          <div className="ab-glow ab-glow--a" />
          <div className="ab-glow ab-glow--b" />
        </>
      )}

      <svg
        className="ab-svg"
        viewBox="0 0 1200 800"
        preserveAspectRatio="xMidYMid slice"
        xmlns="http://www.w3.org/2000/svg"
      >
        {LAYERS.map((layer, li) => (
          <g key={li} className={`ab-layer ab-layer--${layer.drift}`} opacity={layer.opacity}>
            {layer.cells.map((cell, ci) => (
              <React.Fragment key={ci}>
                {/* The outline: always present, this is the "grid" */}
                <rect
                  x={cell.x}
                  y={cell.y}
                  width={cell.w}
                  height={cell.h}
                  rx={14}
                  className="ab-cell"
                />
                {/* The fill: an item arriving, then collected. Only some cells pulse. */}
                {cell.pulse !== undefined && (
                  <rect
                    x={cell.x}
                    y={cell.y}
                    width={cell.w}
                    height={cell.h}
                    rx={14}
                    className="ab-cell-fill"
                    style={{ animationDelay: `${cell.pulse}s` }}
                  />
                )}
              </React.Fragment>
            ))}
          </g>
        ))}
      </svg>
    </div>
  );
}

/**
 * Scoped with the [data-animated-background] attribute rather than relying on Tailwind, so
 * this component is self-contained and cannot be broken by an app's utility ordering.
 */
const STYLES = `
[data-animated-background] .ab-svg {
  width: 100%;
  height: 100%;
  display: block;
}

[data-animated-background] .ab-cell {
  fill: none;
  stroke: var(--color-terracotta-700, #875a3b);
  stroke-width: 1.5;
  opacity: var(--ab-max-opacity);
}

[data-animated-background] .ab-cell-fill {
  fill: var(--color-terracotta-600, #a9714a);
  opacity: 0;
  animation: ab-pulse ${PULSE_CYCLE_S}s var(--ease-in-out-soft, cubic-bezier(0.65, 0, 0.35, 1)) infinite;
}

/*
 * Cinematic tier: same per-cell delay VALUES (in seconds, unchanged from the base cells
 * array) land at different points in a shorter cycle, so more than one cell reads as live
 * at once — deliberate, this tier wants "studio ambience," not the other tiers' one-at-
 * a-time restraint.
 */
[data-animated-background="cinematic"] .ab-cell-fill {
  animation-duration: ${CINEMATIC_PULSE_CYCLE_S}s;
}

/* Stage-lighting glow blobs, cinematic tier only. Two radial gradients on independent
   long periods so they never visibly resync. */
[data-animated-background] .ab-glow {
  position: absolute;
  inset: 0;
  margin: auto;
  border-radius: 9999px;
  opacity: calc(var(--ab-max-opacity) * 0.55);
  will-change: transform, opacity;
}
[data-animated-background] .ab-glow--a {
  width: 900px;
  height: 900px;
  left: -20%;
  top: -10%;
  background: radial-gradient(circle, var(--color-terracotta-600, #a9714a) 0%, transparent 70%);
  animation:
    ab-glow-drift-a 140s ease-in-out infinite,
    ab-glow-breathe 11s ease-in-out infinite;
}
[data-animated-background] .ab-glow--b {
  width: 760px;
  height: 760px;
  right: -15%;
  bottom: -15%;
  background: radial-gradient(circle, var(--color-amber-600, #c08a3e) 0%, transparent 70%);
  animation:
    ab-glow-drift-b 190s ease-in-out infinite,
    ab-glow-breathe 11s ease-in-out infinite reverse;
}

/* Parallax. transform only — never x/y attributes, which would trigger layout. */
[data-animated-background] .ab-layer {
  will-change: transform;
}
[data-animated-background] .ab-layer--slow   { animation: ab-drift-slow   120s linear infinite; }
[data-animated-background] .ab-layer--medium { animation: ab-drift-medium  90s linear infinite; }
[data-animated-background] .ab-layer--fast   { animation: ab-drift-fast    60s linear infinite; }

/*
 * Periods are 120/90/60s — not multiples that would resync into a visible loop every
 * two minutes. Translations are small; this should read as breathing, not as movement.
 */
@keyframes ab-drift-slow {
  0%   { transform: translate3d(0, 0, 0); }
  50%  { transform: translate3d(-18px, 10px, 0); }
  100% { transform: translate3d(0, 0, 0); }
}
@keyframes ab-drift-medium {
  0%   { transform: translate3d(0, 0, 0); }
  50%  { transform: translate3d(14px, -12px, 0); }
  100% { transform: translate3d(0, 0, 0); }
}
@keyframes ab-drift-fast {
  0%   { transform: translate3d(0, 0, 0); }
  50%  { transform: translate3d(-10px, -16px, 0); }
  100% { transform: translate3d(0, 0, 0); }
}

/* Glow blobs: a big, slow, loose drift — "stage lighting slowly moving," not visible
 * motion in its own right. Transform only, same compositor-only contract as the drift
 * layers above. */
@keyframes ab-glow-drift-a {
  0%   { transform: translate3d(0, 0, 0); }
  50%  { transform: translate3d(60px, 40px, 0); }
  100% { transform: translate3d(0, 0, 0); }
}
@keyframes ab-glow-drift-b {
  0%   { transform: translate3d(0, 0, 0); }
  50%  { transform: translate3d(-50px, -35px, 0); }
  100% { transform: translate3d(0, 0, 0); }
}
@keyframes ab-glow-breathe {
  0%, 100% { opacity: calc(var(--ab-max-opacity) * 0.55); }
  50%      { opacity: var(--ab-max-opacity); }
}

/*
 * The pulse: an item is placed, sits a while, then is collected. The long tail at zero is
 * what keeps only one cell visibly active at a time despite six of them animating.
 */
@keyframes ab-pulse {
  0%,  100% { opacity: 0; }
  6%        { opacity: calc(var(--ab-max-opacity) * 0.9); }
  22%       { opacity: calc(var(--ab-max-opacity) * 0.9); }
  34%       { opacity: 0; }
}

/*
 * Freeze — ONE mechanism for both reduced-motion and QA mode, so the frame a Playwright
 * screenshot captures is exactly the frame a reduced-motion user sees. A negative delay
 * lands every element on a deterministic point in its cycle rather than at 0%, where the
 * pulse cells would all be invisible and the composition would look unfinished.
 */
@media (prefers-reduced-motion: reduce) {
  [data-animated-background] .ab-layer,
  [data-animated-background] .ab-cell-fill,
  [data-animated-background] .ab-glow {
    animation-play-state: paused !important;
    animation-delay: -2s !important;
  }
}

html[data-qa-mode="1"] [data-animated-background] .ab-layer,
html[data-qa-mode="1"] [data-animated-background] .ab-cell-fill,
html[data-qa-mode="1"] [data-animated-background] .ab-glow {
  animation-play-state: paused !important;
  animation-delay: -2s !important;
}
`;
