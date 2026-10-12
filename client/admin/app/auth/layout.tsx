"use client";

import { RouteTransition } from "../route-transition";

/**
 * Own transition scope, not the root's -- see docs/decisions/phase-5b-page-transition-
 * remount.md. The root layout no longer wraps every route in a pathname-keyed transition
 * (that was remounting (workspace)'s persistent sidebar on every navigation); each route
 * group that wants a transition now owns one, scoped to just its own content.
 */
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-surface-bg-0 px-4">
      <RouteTransition>{children}</RouteTransition>
    </main>
  );
}
