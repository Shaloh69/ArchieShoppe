"use client";

import { usePathname } from "next/navigation";
import { PageTransition } from "@unithrift/design-system/react";

/**
 * Bridges `usePathname()` to `<PageTransition/>`'s `routeKey` prop. The design-system
 * package itself has no dependency on Next.js (see page-transition.tsx's own comment),
 * so this one-line adapter lives per-app instead. Kiosk always uses the heavier
 * "kiosk" variant Phase 3 §3.4 allows for a single controlled device.
 */
export function RouteTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <PageTransition routeKey={pathname} variant="kiosk">
      {children}
    </PageTransition>
  );
}
