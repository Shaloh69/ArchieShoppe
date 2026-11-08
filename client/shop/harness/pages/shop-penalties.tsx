"use client";

// Reference: design/references/pages/shop-penalties/
// My penalties as the route renders it, for the gate's evidence capture and the visual spec (frozen API responses).

import { ShopPenalties } from "@/components/shop-penalties/shop-penalties";

export default function ShopPenaltiesHarness() {
  return (
    <div data-harness-ready="">
      <ShopPenalties />
    </div>
  );
}
