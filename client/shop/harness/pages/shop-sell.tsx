"use client";

// Reference: design/references/pages/shop-sell/
// Preview of the rebuilt Sell page while the live /sell still serves the old one. The same component the route renders.

import { ShopSell } from "@/components/shop-sell/shop-sell";

export default function ShopSellHarness() {
  return (
    <div data-harness-ready="">
      <ShopSell />
    </div>
  );
}
