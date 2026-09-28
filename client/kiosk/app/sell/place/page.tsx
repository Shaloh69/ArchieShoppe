"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardBody } from "@heroui/card";
import { Button } from "@heroui/button";

import { CameraCapturePanel } from "@/components/unithrift/camera-capture-panel";

function KioskSellPlaceContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const slot = searchParams.get("slot") ?? "N/A";
  const item = searchParams.get("item") ?? "Item";
  const code = searchParams.get("code") ?? "";
  const [captured, setCaptured] = useState<boolean | null>(null);

  if (captured === null) {
    return (
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-3xl flex-col items-center justify-center gap-6">
        <Card className="w-full border border-border-subtle bg-surface-bg-2">
          <CardBody className="space-y-5 p-8">
            <div>
              <h1 className="text-3xl font-semibold text-text-1">
                Photograph {item}
              </h1>
              <p className="mt-1 text-base text-text-3">
                Place the item in slot {slot}, frame it in the guide below,
                then capture. This becomes the reference photo used if the
                item is ever returned.
              </p>
            </div>
            <CameraCapturePanel
              captureType="PLACEMENT"
              code={code}
              slotId={slot}
              onDone={({ skipped }) => setCaptured(!skipped)}
            />
          </CardBody>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-3xl items-center">
      <Card className="w-full border border-status-success-600/40 bg-surface-bg-2">
        <CardBody className="items-center gap-4 p-10 text-center">
          <div className="kiosk-glow rounded-full border border-status-success-600/40 bg-status-success-100 p-5 text-4xl text-status-success-600">
            ✓
          </div>
          <h1 className="text-4xl font-semibold text-text-1">
            Listing Live in Slot #{slot}
          </h1>
          <p className="max-w-md text-lg text-text-2">
            {captured
              ? "Photographed on drop-off — buyers will see it's ready to browse."
              : "Your item is listed. A photo helps buyers trust the listing — an attendant can capture one later if needed."}
          </p>
          <Button
            className="h-16 min-w-48 text-lg btn-cta"
            onPress={() => router.replace("/welcome")}
          >
            Done
          </Button>
        </CardBody>
      </Card>
    </div>
  );
}

export default function KioskSellPlacePage() {
  return (
    <Suspense
      fallback={<div className="text-text-2">Loading placement status...</div>}
    >
      <KioskSellPlaceContent />
    </Suspense>
  );
}
