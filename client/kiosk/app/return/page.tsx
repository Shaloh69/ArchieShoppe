"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardBody } from "@heroui/card";
import { Button } from "@heroui/button";

import { ordersApi } from "@/lib/api-client";
import { notifyError } from "@/lib/unithrift-toast";
import { AlphaKeypad } from "@/components/unithrift/alpha-keypad";
import { CameraCapturePanel } from "@/components/unithrift/camera-capture-panel";

type Stage = "code" | "capture" | "done";

/**
 * Refund return flow (Phase 2 §2.1, previously unbuilt) + camera capture (Phase 4 §4.3).
 * Reachable two ways: from /buy/success's "Continue to photo" button, already unlocked
 * (?orderId & ?slot & ?code & unlocked=true in the URL — skips straight to the camera),
 * or directly, for a buyer who already has their pickup code and wants to start here —
 * same verify-personal-code endpoint, same code, matched against REFUND_REQUESTED.
 */
function KioskReturnContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preSlot = searchParams.get("slot");
  const preCode = searchParams.get("code");
  const preOrderId = searchParams.get("orderId");
  const preUnlocked = searchParams.get("unlocked") === "true";

  const [stage, setStage] = useState<Stage>(
    preUnlocked && preSlot && preCode && preOrderId ? "capture" : "code",
  );
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [slotId, setSlotId] = useState(preSlot ?? "");
  const [activeCode, setActiveCode] = useState(preCode ?? "");
  const [captureSkipped, setCaptureSkipped] = useState(false);

  const verifyCode = async () => {
    if (code.length !== 6) {
      notifyError({
        title: "Invalid code",
        description: "Pickup codes are 6 characters.",
      });
      return;
    }
    setLoading(true);
    try {
      const res = await ordersApi.verifyPersonalCode(code);
      if (!res.unlocked) {
        notifyError({
          title: "Locker hardware unreachable",
          description: "Your code is valid — please see an attendant.",
        });
      }
      setSlotId(res.order.slotId);
      setActiveCode(res.order.personalCode);
      setStage("capture");
    } catch (e) {
      notifyError({
        title: "Code not accepted",
        description: (e as Error).message ?? "That code doesn't match a return in progress.",
      });
      setCode("");
    } finally {
      setLoading(false);
    }
  };

  if (stage === "code") {
    return (
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-3xl flex-col items-center justify-center gap-6">
        <Card className="w-full border border-border-subtle bg-surface-bg-2">
          <CardBody className="space-y-5 p-8">
            <div>
              <h1 className="text-3xl font-semibold text-text-1">
                Return an Item
              </h1>
              <p className="mt-1 text-base text-text-3">
                Enter the pickup code from your order to unlock the locker
                and bring the item back.
              </p>
            </div>
            <div className="flex h-20 items-center justify-center rounded-xl border border-border-subtle bg-surface-bg-3 text-4xl font-bold tracking-[0.6em] text-text-1">
              {code.padEnd(6, "·")}
            </div>
            <AlphaKeypad disabled={loading} value={code} onChange={setCode} />
            <div className="grid gap-3 md:grid-cols-2">
              <Button
                className="h-16 bg-surface-bg-3 text-lg text-text-1 hover:bg-surface-bg-4"
                isDisabled={loading}
                onPress={() => router.push("/welcome")}
              >
                Cancel
              </Button>
              <Button
                className="h-16 btn-cta text-lg"
                isDisabled={code.length !== 6 || loading}
                isLoading={loading}
                onPress={verifyCode}
              >
                Unlock
              </Button>
            </div>
          </CardBody>
        </Card>
      </div>
    );
  }

  if (stage === "capture") {
    return (
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-3xl flex-col items-center justify-center gap-6">
        <Card className="w-full border border-border-subtle bg-surface-bg-2">
          <CardBody className="space-y-5 p-8">
            <div>
              <h1 className="text-3xl font-semibold text-text-1">
                Photograph the Return
              </h1>
              <p className="mt-1 text-base text-text-3">
                Place the item back in slot {slotId}, frame it in the guide
                below, then capture.
              </p>
            </div>
            <CameraCapturePanel
              captureType="RETURN"
              code={activeCode}
              slotId={slotId}
              onDone={({ skipped }) => {
                setCaptureSkipped(skipped);
                setStage("done");
              }}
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
            {captureSkipped ? "Return Started" : "Photo Captured"}
          </h1>
          <p className="max-w-md text-lg text-text-2">
            {captureSkipped
              ? "Your refund request is on file. An admin will review it — a photo helps but isn't required to continue."
              : "Photographed for review. An admin will check it against the drop-off photo and process your refund shortly."}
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

export default function KioskReturnPage() {
  return (
    <Suspense fallback={<div className="text-text-2">Loading…</div>}>
      <KioskReturnContent />
    </Suspense>
  );
}
