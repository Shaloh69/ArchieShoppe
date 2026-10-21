'use client';

/**
 * <BootLoader /> — Phase 3 §3.1, "App boot / initial load."
 *
 * Full-screen loader: <AnimatedBackground /> behind the centered tote-drop mark — the root
 * `app/loading.tsx` boundary in every app, the one that fires on a cold load or any
 * navigation that crosses a layout boundary, so it can't know the destination's content
 * shape and a branded hero is the right call here rather than a skeleton.
 *
 * Phase 5B §5B.5: the original Phase 3 animation here (a locker door with an item pulsing
 * inside, hand-authored Bodymovin JSON) was replaced by <LoadingMark/>'s shared tote-drop
 * animation, so every loading state in the system — this one, the in-page <LoadingStage/>
 * chips, the kiosk's page loaders — speaks one motion vocabulary instead of two. Same
 * sourcing reasoning carried over (docs/decisions/phase-3-lottie-sourcing.md), same
 * bounded-loop WCAG 2.2.2 reasoning, now living in <LoadingMark/>. Full reasoning:
 * docs/decisions/phase-5b-animated-loading.md.
 */

import * as React from 'react';
import { AnimatedBackground } from './animated-background';
import { LoadingMark } from './loading-mark';

export interface BootLoaderProps {
  /** Shown under the mark. Defaults to the brand name; pages can give more context. */
  label?: string;
  className?: string;
}

export function BootLoader({ label = 'UniThrift', className = '' }: BootLoaderProps) {
  return (
    <div
      data-boot-loader=""
      role="status"
      aria-busy="true"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-surface-bg-0 ${className}`}
    >
      <AnimatedBackground intensity="ambient" />
      <LoadingMark size={160} />
      <p className="text-sm font-medium tracking-wide text-text-2">{label}</p>
    </div>
  );
}
