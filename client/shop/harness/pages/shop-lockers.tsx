"use client";

// Reference: design/references/pages/shop-lockers/
// The My lockers page as the route renders it, for the gate's evidence capture and the visual spec (frozen API responses).

import { ShopLockers } from "@/components/shop-lockers/shop-lockers";

export default function ShopLockersHarness() {
  return (
    <div data-harness-ready="">
      <ShopLockers />
    </div>
  );
}
