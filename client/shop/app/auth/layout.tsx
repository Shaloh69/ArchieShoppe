"use client";

import { RouteTransition } from "../route-transition";

/**
 * Own transition scope, not the root's -- see docs/decisions/phase-5b-page-transition-
 * remount.md. The root layout no longer wraps every route in a pathname-keyed transition
 * (that was remounting (main)'s persistent header/bottom-nav on every navigation); each
 * route group that wants a transition now owns one, scoped to just its own content.
 */
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-primary-100 via-surface-bg-0 to-brand-teal-100 px-4">
      {/* The transition's wrapper divs are this flex container's item, and a centred flex
          item shrink-wraps: since §5B.6 the pages' `w-full max-w-sm` card resolved to its
          content (235px, measured 2026-10-29), not 384px. This block gives them the width. */}
      <div className="w-full max-w-sm">
        <RouteTransition>{children}</RouteTransition>
      </div>
    </main>
  );
}
