'use client';

/**
 * <StatusChip /> — Phase 5B §5B.1a.
 *
 * The RENDER shell behind admin's and shop's byte-identical `status-chip.tsx` wrappers is
 * now shared — only the per-app enum-to-colour mapping (`orderStatusClass`,
 * `itemStatusClass`, etc., from each app's own `lib/unithrift-status.ts`, which reference
 * each app's own `lib/unithrift-types.ts` Prisma-derived enum types) stays local, since
 * that's real app-specific data, not UI. Each app keeps a thin wrapper
 * (`components/unithrift/status-chip.tsx`) that resolves `kind`/`value` to a className via
 * its own status-class table, then renders this.
 *
 * Safe to centralise: HeroUI's `<Chip>` carries no `useProviderContext()` read (checked —
 * unlike `<Button>`/`<Card>`, which is why `<EmptyBlock/>`/`<ErrorBlock/>`/`<CardFrame/>`
 * stay duplicated per-app instead, see `docs/decisions/phase-5b-shared-component-
 * duplication.md`), so there's no HeroUI-provider-context duplicate-module risk here.
 *
 * Richness pass: a status that actually CHANGES (EMPTY -> LOCKED -> OCCUPIED, a refund
 * moving PENDING -> APPROVED) now gets a brief ring-flash on the frame it changes, not just
 * the pre-existing colour fade — a real "something just happened" signal instead of a
 * silent swap. One-shot (keyed by `value` itself, so it only replays on a genuine change,
 * matching the same keying trick already proven on the shop item-detail trust badge), CSS
 * `@keyframes` rather than Framer (same `prefers-reduced-motion`-safe class already proven
 * throughout this phase).
 */

import * as React from 'react';
import { Chip } from '@heroui/chip';

export interface StatusChipProps {
  /** Resolved className for this specific status value, from the caller's own status-class table. */
  className: string;
  /** Raw enum value, display-formatted (underscores -> spaces) by this component. */
  value: string;
}

export function StatusChip({ className, value }: StatusChipProps) {
  return (
    <Chip
      key={value}
      className={`status-chip-flash transition-colors duration-150 ${className}`}
      radius="sm"
      size="sm"
      variant="flat"
    >
      {/* replace() swaps only the FIRST match, so OUT_OF_SERVICE rendered as "OUT OF_SERVICE" — every multi-word enum in the schema hit this. */}
      {value.replace(/_/g, ' ')}
    </Chip>
  );
}
