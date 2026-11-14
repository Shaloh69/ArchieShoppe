"use client";

// Reference: design/references/pages/shop-seller/
// The seller dashboard as the route renders it, for the gate's evidence capture and the visual spec (frozen API responses).

import { ShopSeller } from "@/components/shop-seller/shop-seller";

export default function ShopSellerHarness() {
  return (
    <div data-harness-ready="">
      <ShopSeller />
    </div>
  );
}
