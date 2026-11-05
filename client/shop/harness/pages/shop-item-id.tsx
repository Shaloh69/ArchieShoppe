"use client";

// Reference: design/references/pages/shop-item-id/
// Preview of the rebuilt item detail while the live /item/[id] still serves the old page. The same component the route renders.
// ?id= picks the item (the local DB's one active item by default).

import { useSearchParams } from "next/navigation";

import { ShopItem } from "@/components/shop-item/shop-item";

export default function ShopItemHarness() {
  const id = useSearchParams().get("id") ?? "cmusqvwee000p12vq5nruw0id";
  return (
    <div data-harness-ready="">
      <ShopItem id={id} />
    </div>
  );
}
