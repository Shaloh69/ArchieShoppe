'use client';

/**
 * <Skeleton /> — Phase 3 §3.1.
 *
 * One primitive with variant props, replacing the hand-rolled skeleton function every
 * page used to define for itself (a `ProductSkeleton` in shop `/browse`, three
 * byte-identical copies of `LoadingRows` in admin/shop/kiosk's own `state-block.tsx`,
 * and more). Built on HeroUI's own `<Skeleton>` — the shimmer animation itself was
 * already centralised there; what wasn't centralised was the LAYOUT each page composed
 * it into. This only names the shapes this project actually repeats. A genuinely one-off
 * loading shape (e.g. a single inline placeholder next to a label) can still reach for
 * HeroUI's `<Skeleton>` directly — that isn't the duplication this component exists to
 * remove.
 */

import * as React from 'react';
import { Skeleton as HeroSkeleton } from '@heroui/skeleton';

export type SkeletonVariant = 'table-row' | 'card-grid' | 'text' | 'avatar-text';

export interface SkeletonProps {
  variant: SkeletonVariant;
  /** `table-row` / `text`: number of lines. `card-grid`: number of cards. Default 5. */
  count?: number;
  /**
   * `card-grid` only: Tailwind grid-column classes, responsive breakpoints included —
   * e.g. the same `"grid-cols-2 sm:grid-cols-3 lg:grid-cols-4"` the real grid it's
   * standing in for uses. A dynamic `gridTemplateColumns` inline style can't do this (it
   * has no breakpoints, and it would out-specificity any responsive class a caller
   * passed in anyway), so the caller supplies the real classes here instead.
   */
  gridColsClassName?: string;
  className?: string;
}

export function Skeleton({
  variant,
  count = 5,
  gridColsClassName = 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4',
  className = '',
}: SkeletonProps) {
  switch (variant) {
    case 'table-row':
      return (
        <div className={`space-y-3 ${className}`}>
          {Array.from({ length: count }).map((_, i) => (
            <HeroSkeleton key={i} className="h-12 w-full rounded-lg bg-surface-bg-3" />
          ))}
        </div>
      );

    case 'card-grid':
      // No baked-in gap: stacking a default gap-N alongside a caller's own gap class in
      // the same className string is specificity-fragile in Tailwind (equal-specificity
      // utilities resolve by stylesheet order, not by position in the class list), so the
      // caller always supplies gap through className instead.
      return (
        <div className={`grid ${gridColsClassName} ${className}`}>
          {Array.from({ length: count }).map((_, i) => (
            <div key={i} className="space-y-2">
              <HeroSkeleton className="aspect-square w-full rounded-xl bg-surface-bg-3" />
              <HeroSkeleton className="h-3.5 w-4/5 rounded bg-surface-bg-3" />
              <HeroSkeleton className="h-3 w-2/3 rounded bg-surface-bg-3" />
              <HeroSkeleton className="h-5 w-1/2 rounded bg-surface-bg-3" />
            </div>
          ))}
        </div>
      );

    case 'text':
      return (
        <div className={`space-y-2 ${className}`}>
          {Array.from({ length: count }).map((_, i) => (
            <HeroSkeleton
              key={i}
              className="h-3.5 rounded bg-surface-bg-3"
              style={{ width: i === count - 1 ? '60%' : '100%' }}
            />
          ))}
        </div>
      );

    case 'avatar-text':
      return (
        <div className={`space-y-3 ${className}`}>
          {Array.from({ length: count }).map((_, i) => (
            <div key={i} className="flex items-center gap-3">
              <HeroSkeleton className="h-10 w-10 shrink-0 rounded-full bg-surface-bg-3" />
              <div className="flex-1 space-y-1.5">
                <HeroSkeleton className="h-3.5 w-1/3 rounded bg-surface-bg-3" />
                <HeroSkeleton className="h-3 w-1/2 rounded bg-surface-bg-3" />
              </div>
            </div>
          ))}
        </div>
      );
  }
}
