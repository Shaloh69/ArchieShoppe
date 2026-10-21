"use client";

import { LoadingMark } from "@unithrift/design-system/react";

/**
 * Phase 5B §5B.5: the kiosk's page-level loading state. Replaces HeroUI's stock
 * `<Spinner size="lg"/>` (and two bare "Loading…" text Suspense fallbacks) with the shared
 * tote-drop Lottie at kiosk scale. A replace, not an augment: kiosk screens are read at
 * arm's length on a fixed portrait panel, a skeleton's fine detail doesn't carry at that
 * distance, and a spinner says nothing about the product. Full reasoning:
 * docs/decisions/phase-5b-animated-loading.md.
 */
export function KioskLoading({
  label,
  className = "",
}: {
  label: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      className={`flex flex-col items-center justify-center gap-4 ${className}`}
    >
      <LoadingMark size={128} />
      <p className="text-lg font-medium text-text-2">{label}</p>
    </div>
  );
}
