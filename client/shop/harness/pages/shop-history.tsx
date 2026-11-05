"use client";

// Reference: design/references/pages/shop-history/
// Preview of the rebuilt Orders page while the live /history still serves the old one. The same component the route renders.

import { ShopHistory } from "@/components/shop-history/shop-history";

export default function ShopHistoryHarness() {
  return (
    <div data-harness-ready="">
      <ShopHistory />
    </div>
  );
}
