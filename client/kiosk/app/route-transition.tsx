"use client";

import { usePathname } from "next/navigation";
import { PageTransition, type RouteMotionMap } from "@unithrift/design-system/react";

import { FrozenRoute } from "./frozen-route";

/**
 * Phase 5B §5B.6: the kiosk's two flows are linear wizards, so each step's level is its
 * position in the flow and its parent is the step its own Back button leads to. Moving
 * on slides forward, Back slides back, and leaving for /welcome is a `reset`. Levels come
 * from the real push/replace calls in app/buy/** and app/sell/**, not from URL depth:
 * /buy/item/[id] → /buy/confirm is one step forward despite being one segment shallower.
 */
const KIOSK_ROUTE_MOTION: RouteMotionMap = {
  home: "/welcome",
  routes: [
    { prefix: "/welcome", level: 0 },
    // Pickup-code entry (/buy) and its "buy something right now" branch.
    { prefix: "/buy", level: 1 },
    { prefix: "/buy/login", level: 2, parent: "/buy" },
    { prefix: "/buy/browse", level: 3 },
    { prefix: "/buy/item", level: 4, parent: "/buy/browse" },
    { prefix: "/buy/confirm", level: 5 },
    { prefix: "/buy/success", level: 6 },
    { prefix: "/sell/code", level: 1 },
    { prefix: "/sell/slot", level: 2 },
    { prefix: "/sell/place", level: 3 },
    { prefix: "/return", level: 1 },
  ],
};

/**
 * Bridges `usePathname()` to `<PageTransition/>`'s `routeKey` prop. The design-system
 * package itself has no dependency on Next.js (see page-transition.tsx's own comment),
 * so this one-line adapter lives per-app instead. Kiosk always uses the larger
 * "kiosk" variant Phase 3 §3.4 allows for a single controlled device.
 */
export function RouteTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <PageTransition frame={FrozenRoute} routeKey={pathname} routeMap={KIOSK_ROUTE_MOTION} variant="kiosk">
      {children}
    </PageTransition>
  );
}
