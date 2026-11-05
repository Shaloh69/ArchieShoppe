"use client";

// Reference: design/references/pages/shop-error/
import { ShopError } from "@/components/shop-error/shop-error";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ShopError error={error} reset={reset} />;
}
