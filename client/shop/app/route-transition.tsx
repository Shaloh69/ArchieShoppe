"use client";

import { usePathname } from "next/navigation";
import { PageTransition } from "@unithrift/design-system/react";

import { FrozenRoute } from "./frozen-route";

/**
 * Bridges `usePathname()` to `<PageTransition/>`'s `routeKey` prop. The design-system
 * package itself has no dependency on Next.js (see page-transition.tsx's own comment),
 * so this one-line adapter lives per-app instead.
 */
export function RouteTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <PageTransition frame={FrozenRoute} routeKey={pathname}>
      {children}
    </PageTransition>
  );
}
