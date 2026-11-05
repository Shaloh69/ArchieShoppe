"use client";

// Reference: design/references/pages/shop-profile/
// Preview of the rebuilt Profile while the live /profile still serves the old page. The same component the route renders.

import { ShopProfile } from "@/components/shop-profile/shop-profile";

export default function ShopProfileHarness() {
  return (
    <div data-harness-ready="">
      <ShopProfile />
    </div>
  );
}
