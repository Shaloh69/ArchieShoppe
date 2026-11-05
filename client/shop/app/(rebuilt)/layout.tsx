"use client";

import { usePathname } from "next/navigation";
import { PageTransition } from "@unithrift/design-system/react";

import { shopRouteMotion } from "@/config/navigation";
import { FrozenRoute } from "../frozen-route";

// Rebuilt shop pages (Phase 5D): each brings its own SiteNav, so no old ShopNav / max-width wrapper here.
// Pages move from (main) into this group as they are switched; (main) is deleted when the last one has moved.
export default function RebuiltLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <PageTransition frame={FrozenRoute} routeKey={pathname} routeMap={shopRouteMotion} variant="web">
      {children}
    </PageTransition>
  );
}
