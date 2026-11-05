"use client";

// Reference: design/references/pages/shop-home/ (see components/shop-browse). Preview of the rebuilt /browse; the same
// component the route renders.

import { ShopBrowse } from "@/components/shop-browse/shop-browse";

export default function ShopBrowseHarness() {
  return (
    <div data-harness-ready="">
      <ShopBrowse />
    </div>
  );
}
