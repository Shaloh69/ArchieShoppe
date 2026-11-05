"use client";

// Reference: design/references/pages/shop-item-id/
import { useParams } from "next/navigation";

import { ShopItem } from "@/components/shop-item/shop-item";

export default function ItemPage() {
  const { id } = useParams<{ id: string }>();
  return <ShopItem id={id} />;
}
