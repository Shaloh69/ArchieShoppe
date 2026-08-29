'use client';

/**
 * <StatusPill /> — Phase 1 §1.5.
 *
 * The locker state vocabulary, mapped to tokens once, here. Phase 2's admin locker grid
 * and Phase 3's animated state transition both build on this, and both would otherwise
 * invent their own colour mapping per page.
 *
 * The states come from the real Prisma `LockerStatus` enum, not from Analyzation.md §9 —
 * the schema has an `ERROR` state the documentation never mentions (Phase 0 audit).
 *
 * Colour is never the only signal: every pill carries a label, and the dot is decoration
 * on top of it. A colour-blind admin reading the fleet grid gets the same information.
 */

import * as React from 'react';

export type LockerStatus =
  | 'EMPTY'
  | 'LOCKED'
  | 'OCCUPIED'
  | 'UNLOCKED'
  | 'ERROR'
  | 'OUT_OF_SERVICE';

/**
 * Semantic token per state. These reference the semantic layer in theme.css rather than
 * ramp steps directly, so a palette change flows through without touching this file.
 *
 * `ink` is deliberately the 800 step of each hue and `bg` the 100 step: that pairing was
 * contrast-gated at 6.1:1 or better in build-palette.py. Do not swap in a 600 for the
 * text — amber in particular fails at 600.
 */
export const LOCKER_STATUS_TOKENS: Record<
  LockerStatus,
  { label: string; bg: string; ink: string; dot: string; description: string }
> = {
  EMPTY: {
    label: 'Empty',
    bg: 'var(--color-surface-sunk)',
    ink: 'var(--color-ink-muted)',
    dot: 'var(--color-locker-empty)',
    description: 'Available to rent',
  },
  LOCKED: {
    label: 'Locked',
    bg: 'var(--color-info-soft)',
    ink: 'var(--color-info-ink)',
    dot: 'var(--color-locker-locked)',
    description: 'Rented, waiting for the seller to drop off',
  },
  OCCUPIED: {
    label: 'Occupied',
    bg: 'var(--color-accent-soft)',
    ink: 'var(--color-accent-soft-ink)',
    dot: 'var(--color-locker-occupied)',
    description: 'Holds an item that is listed for sale',
  },
  UNLOCKED: {
    label: 'Unlocked',
    bg: 'var(--color-success-soft)',
    ink: 'var(--color-success-ink)',
    dot: 'var(--color-locker-unlocked)',
    description: 'Open right now',
  },
  ERROR: {
    label: 'Error',
    bg: 'var(--color-danger-soft)',
    ink: 'var(--color-danger-ink)',
    dot: 'var(--color-locker-error)',
    description: 'Hardware fault reported by the controller',
  },
  OUT_OF_SERVICE: {
    label: 'Out of service',
    bg: 'var(--color-warning-soft)',
    ink: 'var(--color-warning-ink)',
    // The bare-indicator step, not the 600 fill: a small amber dot at 600 only reaches
    // 2.64:1 against canvas. See build-palette.py.
    dot: 'var(--color-warning-indicator)',
    description: 'Taken offline by an admin',
  },
};

export interface StatusPillProps {
  status: LockerStatus;
  /** `md` (default) for admin tables; `lg` for the kiosk, where 64px targets rule. */
  size?: 'sm' | 'md' | 'lg';
  /** Show the state's meaning alongside the label. Used in the design-system reference. */
  showDescription?: boolean;
  className?: string;
}

const SIZES = {
  sm: { padding: '0.125rem 0.5rem', font: 'var(--text-xs)', dot: 6, gap: '0.375rem' },
  md: { padding: '0.25rem 0.625rem', font: 'var(--text-sm)', dot: 8, gap: '0.5rem' },
  lg: { padding: '0.5rem 1rem', font: 'var(--text-lg)', dot: 12, gap: '0.625rem' },
} as const;

export function StatusPill({
  status,
  size = 'md',
  showDescription = false,
  className = '',
}: StatusPillProps) {
  const token = LOCKER_STATUS_TOKENS[status];
  const s = SIZES[size];

  return (
    <span
      data-status-pill={status}
      className={`inline-flex items-center ${className}`}
      style={{
        gap: s.gap,
        padding: s.padding,
        fontSize: s.font,
        borderRadius: 'var(--radius-full)',
        background: token.bg,
        color: token.ink,
        fontWeight: 500,
        lineHeight: 1.3,
        whiteSpace: 'nowrap',
        // Phase 3 §3.3 animates this transition rather than snapping between states.
        transition: 'background-color var(--duration-fast) var(--ease-out-soft), color var(--duration-fast) var(--ease-out-soft)',
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: s.dot,
          height: s.dot,
          borderRadius: '50%',
          background: token.dot,
          flexShrink: 0,
        }}
      />
      {token.label}
      {showDescription && (
        <span style={{ color: 'var(--color-ink-soft)', fontWeight: 400 }}>
          — {token.description}
        </span>
      )}
    </span>
  );
}
