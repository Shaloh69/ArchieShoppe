"use client";

// Reference: design/references/pages/shop-messages/
import { Suspense } from "react";

import { ShopMessages } from "@/components/shop-messages/shop-messages";

export default function Page() {
  // useSearchParams (?thread=) needs a Suspense boundary for the production build.
  return (
    <Suspense fallback={null}>
      <ShopMessages />
    </Suspense>
  );
}
