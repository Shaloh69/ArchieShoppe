"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardBody } from "@heroui/card";
import { Button } from "@heroui/button";
import { LockerUnlockAnimation } from "@unithrift/design-system/react";

import { ordersApi } from "@/lib/api-client";
import { notifyError } from "@/lib/unithrift-toast";
import { AlphaKeypad } from "@/components/unithrift/alpha-keypad";
import { CameraCapturePanel } from "@/components/unithrift/camera-capture-panel";
import { useLockerUnlock } from "@/hooks/use-locker-unlock";

type Stage = "code" | "unlock" | "capture" | "done";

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
  // Only meaningful once stage is "unlock" — preUnlocked entries skip straight to
  // "capture" (see the comment above) and never read this.
  const [unlocked, setUnlocked] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const pollState = useLockerUnlock(slotId, unlocked);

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
      setSlotId(res.order.slotId);
      setActiveCode(res.order.personalCode);
      setUnlocked(res.unlocked);
      // Real bug fixed here (found while wiring up the real unlock animation): this used
      // to go straight to "capture" even when !res.unlocked, sending the buyer to "place
      // the item back" with a locker that was never actually opened. Route through the
      // same unlock-confirmation step /sell/slot and /buy/success already use instead.
      setStage("unlock");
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

  if (stage === "unlock") {
    const retryUnlock = async () => {
      if (!activeCode) return;
      setRetrying(true);
      try {
        const res = await ordersApi.verifyPersonalCode(activeCode);
        setUnlocked(res.unlocked);
        if (!res.unlocked) {
          notifyError({
            title: "Still unreachable",
            description: "Please see an attendant to open the slot manually.",
          });
        }
      } catch (e) {
        notifyError({ title: "Retry failed", description: (e as Error).message });
      } finally {
        setRetrying(false);
      }
    };

    return (
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-3xl items-center">
        <Card className="w-full border border-border-subtle bg-surface-bg-2">
          <CardBody className="space-y-5 p-8 text-center">
            <h1 className="text-3xl font-semibold text-text-1">
              Slot {slotId}
            </h1>
            <p className="text-lg text-text-2">
              {!unlocked
                ? "We couldn't reach the locker hardware. Try again, or see an attendant to open it."
                : pollState === "opening"
                  ? "Unlocking your slot…"
                  : pollState === "confirmed"
                    ? "The locker is unlocked — bring your item back to this slot."
                    : "Sent the unlock signal — go ahead and open your slot."}
            </p>
            <LockerUnlockAnimation state={!unlocked ? "failed" : pollState} />

            {!unlocked && (
              <Button
                className="h-16 w-full text-lg btn-cta"
                isLoading={retrying}
                onPress={retryUnlock}
              >
                Try unlocking again
              </Button>
            )}

            <div className="grid gap-3 md:grid-cols-2">
              <Button
                className="h-16 text-lg bg-surface-bg-3 text-text-1 hover:bg-surface-bg-4"
                onPress={() => router.push("/welcome")}
              >
                Cancel
              </Button>
              <Button
                className="h-16 text-lg btn-cta"
                isDisabled={!unlocked}
                onPress={() => setStage("capture")}
              >
                Continue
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
