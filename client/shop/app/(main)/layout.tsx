"use client";

import { usePathname } from "next/navigation";
import { PageTransition } from "@unithrift/design-system/react";

import { ShopNav } from "@/components/unithrift/shop-nav";
import { BecomeSellerBanner } from "@/components/unithrift/become-seller-banner";
import { shopRouteMotion } from "@/config/navigation";
import { FrozenRoute } from "../frozen-route";

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen pb-[58px] md:pb-0">
      <ShopNav />

      <main className="mx-auto max-w-2xl px-4 py-4 lg:max-w-6xl lg:px-6 lg:py-8">
        <PageTransition frame={FrozenRoute} routeKey={pathname} routeMap={shopRouteMotion} variant="web">
          {children}
        </PageTransition>
      </main>

      {/* Become a Seller banner — shows once per session for BUYER users */}
      <BecomeSellerBanner />
    </div>
  );
}
