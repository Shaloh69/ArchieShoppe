"use client";

// Reference: design/references/pages/shop-refunds-new/
// Preview of the rebuilt refund request while the live /refunds/new still serves the old page. ?orderId= picks the order.

import { useSearchParams } from "next/navigation";

import { ShopRefundsNew } from "@/components/shop-refunds-new/shop-refunds-new";

export default function ShopRefundsNewHarness() {
  const orderId = useSearchParams().get("orderId");
  return (
    <div data-harness-ready="">
      <ShopRefundsNew orderId={orderId} />
    </div>
  );
}
