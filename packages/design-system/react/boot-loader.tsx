'use client';

/**
 * <BootLoader /> — Phase 3 §3.1, "App boot / initial load."
 *
 * Full-screen loader: <AnimatedBackground /> behind a centered Lottie mark — a locker
 * door with an item fading in and out inside it, the same "placed, dwells, collected"
 * read as AnimatedBackground's own pulse, now as the foreground hero instead of ambience.
 *
 * The animation data is authored in-repo rather than sourced from lottiefiles.com
 * (TEMPLATE-LINKS.md's own instruction: "confirm license per-file, LottieFiles has mixed
 * licensing, don't assume the whole site is free-use"). lottiefiles.com returned HTTP 403
 * ("Just a moment...", Cloudflare bot challenge) on every page tried, including its own
 * search — not a one-off, confirmed on two separate URLs. Rather than route around that
 * wall, this uses lottie-react (CLAUDE.md §2's own choice of library) with a small,
 * hand-authored Bodymovin JSON: two shape layers, only `rc` (rounded rect) shapes and
 * opacity/scale keyframes — well inside what's safe to hand-write correctly, and it
 * carries zero licensing ambiguity by construction. Full reasoning:
 * docs/decisions/phase-3-lottie-sourcing.md.
 *
 * Colours are the same hardcoded terracotta values AnimatedBackground already falls back
 * to (#a9714a / #875a3b) — Lottie shape colours are baked numeric arrays, not CSS custom
 * properties, so they can't read theme.css directly either way.
 */

import * as React from 'react';
import { Lottie, type LottieHandle } from 'lottie-react';
import { AnimatedBackground } from './animated-background';

/**
 * 160x160 canvas, 60fps, 120-frame (2s) loop: a locker frame (static outline) behind an
 * item rect that grows+fades in over 50 frames, holds 30, then shrinks+fades out over 40 —
 * the same timing shape as AnimatedBackground's ab-pulse keyframes, just once per loop
 * instead of staggered across six cells.
 */
const lockerLoaderAnimation = {
  v: '5.7.4',
  fr: 60,
  ip: 0,
  op: 120,
  w: 160,
  h: 160,
  nm: 'UniThrift Locker Loader',
  ddd: 0,
  assets: [],
  layers: [
    {
      ddd: 0,
      ind: 1,
      ty: 4,
      nm: 'item-fill',
      sr: 1,
      ks: {
        o: {
          a: 1,
          k: [
            { t: 0, s: [0], e: [85], i: { x: [0.42], y: [1] }, o: { x: [0.58], y: [0] } },
            { t: 50, s: [85], e: [85], i: { x: [0.42], y: [1] }, o: { x: [0.58], y: [0] } },
            { t: 80, s: [85], e: [0], i: { x: [0.42], y: [1] }, o: { x: [0.58], y: [0] } },
            { t: 120, s: [0] },
          ],
        },
        r: { a: 0, k: 0 },
        p: { a: 0, k: [80, 80, 0] },
        a: { a: 0, k: [0, 0, 0] },
        s: {
          a: 1,
          k: [
            { t: 0, s: [70, 70, 100], e: [100, 100, 100], i: { x: [0.42, 0.42, 0.42], y: [1, 1, 1] }, o: { x: [0.58, 0.58, 0.58], y: [0, 0, 0] } },
            { t: 50, s: [100, 100, 100], e: [100, 100, 100], i: { x: [0.42, 0.42, 0.42], y: [1, 1, 1] }, o: { x: [0.58, 0.58, 0.58], y: [0, 0, 0] } },
            { t: 80, s: [100, 100, 100], e: [70, 70, 100], i: { x: [0.42, 0.42, 0.42], y: [1, 1, 1] }, o: { x: [0.58, 0.58, 0.58], y: [0, 0, 0] } },
            { t: 120, s: [70, 70, 100] },
          ],
        },
      },
      shapes: [
        {
          ty: 'gr',
          it: [
            { ty: 'rc', p: { a: 0, k: [0, 0] }, s: { a: 0, k: [64, 64] }, r: { a: 0, k: 12 }, nm: 'item-rect' },
            { ty: 'fl', c: { a: 0, k: [0.663, 0.443, 0.29, 1] }, o: { a: 0, k: 100 }, nm: 'item-fill-color' },
            { ty: 'tr', p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
          ],
        },
      ],
      ip: 0,
      op: 120,
      st: 0,
      bm: 0,
    },
    {
      ddd: 0,
      ind: 2,
      ty: 4,
      nm: 'locker-frame',
      sr: 1,
      ks: {
        o: { a: 0, k: 100 },
        r: { a: 0, k: 0 },
        p: { a: 0, k: [80, 80, 0] },
        a: { a: 0, k: [0, 0, 0] },
        s: { a: 0, k: [100, 100, 100] },
      },
      shapes: [
        {
          ty: 'gr',
          it: [
            { ty: 'rc', p: { a: 0, k: [0, 0] }, s: { a: 0, k: [120, 120] }, r: { a: 0, k: 18 }, nm: 'frame-rect' },
            { ty: 'st', c: { a: 0, k: [0.529, 0.353, 0.231, 1] }, o: { a: 0, k: 100 }, w: { a: 0, k: 7 }, lc: 2, lj: 2, nm: 'frame-stroke' },
            { ty: 'tr', p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
          ],
        },
      ],
      ip: 0,
      op: 120,
      st: 0,
      bm: 0,
    },
  ],
  markers: [],
};

export interface BootLoaderProps {
  /** Shown under the mark. Defaults to the brand name; pages can give more context. */
  label?: string;
  className?: string;
}

export function BootLoader({ label = 'UniThrift', className = '' }: BootLoaderProps) {
  const lottieRef = React.useRef<LottieHandle>(null);
  const [reducedMotion, setReducedMotion] = React.useState(false);

  React.useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mql.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  return (
    <div
      data-boot-loader=""
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-surface-bg-0 ${className}`}
    >
      <AnimatedBackground intensity="ambient" />
      <div className="h-40 w-40">
        <Lottie
          lottieRef={lottieRef}
          src={lockerLoaderAnimation}
          // A bounded repeat count, not `loop={true}`: lottie-react itself warns that an
          // indefinitely-looping auto-playing animation needs a pause affordance (WCAG
          // 2.2.2). A loading screen is transient by nature, so the honest fix is to make
          // the animation itself transient too — 3 loops is ~6s, comfortably past a normal
          // route load, and if a load is still pending after that the mark freezes on its
          // last frame rather than animating forever with nothing to pause it.
          loop={reducedMotion ? false : 3}
          autoplay={!reducedMotion}
          aria-hidden="true"
          subscriptions={{
            // Freeze on a deterministic mid-pulse frame rather than the invisible frame
            // 0 — same reasoning as AnimatedBackground's own reduced-motion freeze.
            ready: () => {
              if (reducedMotion) lottieRef.current?.seek(65);
            },
          }}
        />
      </div>
      <p className="text-sm font-medium tracking-wide text-text-2">{label}</p>
    </div>
  );
}
