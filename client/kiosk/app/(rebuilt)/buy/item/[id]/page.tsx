"use client";

// Reference: design/references/pages/kiosk-buy-item-id/
import { useParams } from "next/navigation";

import { BuyItemScreen } from "@/components/buy-item/buy-item-screen";

export default function KioskBuyItemPage() {
  const { id } = useParams<{ id: string }>();
  return <BuyItemScreen id={id} />;
}
