"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import {
  KioskCaptureScreen,
  KioskDoneScreen,
  SELL_STEPS,
} from "@/components/unithrift/kiosk-task-screens";
import { KioskLoading } from "@/components/unithrift/kiosk-loading";

function KioskSellPlaceContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const slot = searchParams.get("slot") ?? "N/A";
  const item = searchParams.get("item") ?? "Item";
  const code = searchParams.get("code") ?? "";
  const [captured, setCaptured] = useState<boolean | null>(null);

  if (captured === null) {
    return (
      <KioskCaptureScreen
        captureType="PLACEMENT"
        code={code}
        description={`Place the item in slot ${slot}, frame it in the guide, then capture. This becomes the reference photo used if the item is ever returned.`}
        eyebrow="Drop off"
        slot={slot}
        steps={SELL_STEPS}
        title={`Photograph ${item}`}
        onDone={({ skipped }) => setCaptured(!skipped)}
      />
    );
  }

  return (
    <KioskDoneScreen
      eyebrow="Drop off"
      message={
        captured
          ? "Photographed on drop-off — buyers will see it's ready to browse."
          : "Your item is listed. A photo helps buyers trust the listing — an attendant can capture one later if needed."
      }
      steps={SELL_STEPS}
      title={`Listing Live in Slot #${slot}`}
      onDone={() => router.replace("/welcome")}
    />
  );
}

export default function KioskSellPlacePage() {
  return (
    <Suspense
      fallback={<KioskLoading className="min-h-[calc(100vh-3rem)]" label="Loading placement status…" />}
    >
      <KioskSellPlaceContent />
    </Suspense>
  );
}
