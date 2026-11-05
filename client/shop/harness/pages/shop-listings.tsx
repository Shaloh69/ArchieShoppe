"use client";

// Reference: design/references/pages/shop-listings/
// Preview of the rebuilt My listings while the live /listings still serves the old page. The same component the route renders.

import { ShopListings } from "@/components/shop-listings/shop-listings";

export default function ShopListingsHarness() {
  return (
    <div data-harness-ready="">
      <ShopListings />
    </div>
  );
}
