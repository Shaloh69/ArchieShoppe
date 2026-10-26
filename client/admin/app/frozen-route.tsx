"use client";

import { useContext, useState } from "react";
import { LayoutRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";

/**
 * Phase 5B §5B.6: holds Next's router context still while a page is leaving, passed to
 * <PageTransition frame={FrozenRoute}/>.
 *
 * Real, pre-existing bug, measured, not assumed: the `children` a layout hands to
 * <PageTransition/> render whatever route LayoutRouterContext currently points at. When
 * the URL changed, the element AnimatePresence kept for the exit re-rendered as the NEW
 * route, so since Phase 3 every exit had faded out the destination page and then faded it
 * back in. Tagging each wrapper per frame showed the leaving one already holding the next
 * page's content. Freezing the context only while `present` is false keeps the old page
 * on screen for its exit. A present page keeps following live context, so search-param
 * changes and router.refresh() still reach it.
 *
 * Uses a Next internal module (the context has no public export). Pinned by
 * qa/tests/{,admin-,kiosk-}page-transition.spec.ts, which fail if an upgrade breaks it.
 * Full reasoning: docs/decisions/phase-5b-page-transitions.md.
 *
 * Browser only, on purpose (2026-10-26, found when `next build` failed on every page that
 * uses this). On the server, Next's webpack externals turn any `next/dist/shared/...`
 * import into a plain runtime require, which loads a second copy of this module built
 * with the app's own React 18. Its Provider is not an element type the router's React 19
 * accepts ("Element type is invalid ... got: object"). In the browser the same import is
 * the very module Next's router reads. Server rendering never has a leaving page, so
 * there is nothing to freeze there: pass the children through. No DOM differs, so
 * hydration matches. Dev (Turbopack) resolved both alike, which is why only a production
 * build showed it.
 */
export function FrozenRoute({
  children,
  present,
}: {
  children: React.ReactNode;
  present: boolean;
}) {
  const context = useContext(LayoutRouterContext);
  const [frozen, setFrozen] = useState(context);

  if (present && frozen !== context) setFrozen(context);

  if (typeof window === "undefined") return <>{children}</>;

  return (
    <LayoutRouterContext.Provider value={present ? context : frozen}>
      {children}
    </LayoutRouterContext.Provider>
  );
}
