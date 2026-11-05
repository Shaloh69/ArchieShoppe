"use client";

// Reference: design/references/pages/shop-home/
//
// Preview of the rebuilt home while the live "/" still serves the old page (it is switched when the old page's visual
// baseline is replaced). The same component the route renders.

import { ShopHome } from "@/components/shop-home/shop-home";

export default function ShopHomeHarness() {
  return (
    <div data-harness-ready="">
      <ShopHome />
    </div>
  );
}
