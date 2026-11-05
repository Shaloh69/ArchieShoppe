"use client";

// Reference: design/references/pages/shop-wallet/
// Preview of the rebuilt Wallet while the live /wallet still serves the old page. The same component the route renders.

import { ShopWallet } from "@/components/shop-wallet/shop-wallet";

export default function ShopWalletHarness() {
  return (
    <div data-harness-ready="">
      <ShopWallet />
    </div>
  );
}
