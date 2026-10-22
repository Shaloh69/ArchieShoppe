"use client";

import { usePathname } from "next/navigation";
import { PageTransition as SharedPageTransition } from "@unithrift/design-system/react";

import { FrozenRoute } from "../frozen-route";

/**
 * Scoped to just the (workspace) route group's own page content -- <AdminWorkspace/> (the
 * sidebar) lives OUTSIDE this, in (workspace)/layout.tsx, so it never remounts here.
 *
 * Real bug found and fixed in the Phase 5B §5B.1a session, not a style choice: this used
 * to be a plain, unkeyed `motion.div` with no `AnimatePresence`/`key` at all, which only
 * APPEARED to re-animate per page because the app's ROOT layout.tsx ALSO wrapped the
 * entire route tree in a pathname-keyed `<RouteTransition>` -- which, since this component
 * sits INSIDE that tree along with <AdminWorkspace/>, remounted the sidebar itself on
 * every single navigation too (confirmed live: a random id stamped on the sidebar's <aside>
 * at mount was gone after one real sidebar-link click). That remount is also what broke
 * the active-nav-item `layoutId="sidebar-indicator"` spring in shell-nav.tsx -- a shared
 * layout animation needs the previous instance to still be in the DOM to interpolate from,
 * and AnimatePresence's `mode="wait"` never lets old and new coexist, so across a real
 * remount the indicator could only ever teleport, never slide.
 *
 * Fix: the root-level <RouteTransition> is gone (see app/layout.tsx), and THIS is now the
 * only transition for (workspace)/* routes -- correctly keyed, correctly scoped to just
 * the page content. See docs/decisions/phase-5b-page-transition-remount.md.
 *
 * No `routeMap` (Phase 5B §5B.6), on purpose: every admin route is a sidebar destination
 * and none drills into another (order detail is a <Drawer>, not a route), so every
 * navigation here is a top-level fade-through. See docs/decisions/phase-5b-page-transitions.md.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <SharedPageTransition frame={FrozenRoute} routeKey={pathname} variant="web">
      {children}
    </SharedPageTransition>
  );
}
