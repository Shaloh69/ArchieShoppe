"use client";

// Reference: design/references/pages/shop-refunds-new/
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";

import { ShopRefundsNew } from "@/components/shop-refunds-new/shop-refunds-new";

function WithOrder() {
  return <ShopRefundsNew orderId={useSearchParams().get("orderId")} />;
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <WithOrder />
    </Suspense>
  );
}
