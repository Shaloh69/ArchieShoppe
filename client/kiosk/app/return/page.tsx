"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { ordersApi } from "@/lib/api-client";
import { notifyError } from "@/lib/unithrift-toast";
import { CodeEntryScreen } from "@/components/unithrift/code-entry-screen";
import {
  KioskCaptureScreen,
  KioskDoneScreen,
  KioskUnlockScreen,
  RETURN_STEPS,
} from "@/components/unithrift/kiosk-task-screens";
import { KioskLoading } from "@/components/unithrift/kiosk-loading";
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
  const [slotId, setSlotId] = useState(preSlot ?? "");
  const [activeCode, setActiveCode] = useState(preCode ?? "");
  const [captureSkipped, setCaptureSkipped] = useState(false);
  // Only meaningful once stage is "unlock" — preUnlocked entries skip straight to
  // "capture" (see the comment above) and never read this.
  const [unlocked, setUnlocked] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const pollState = useLockerUnlock(slotId, unlocked);

  const verifyCode = async (code: string) => {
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
      throw e;
    }
  };

  if (stage === "code") {
    return (
      <CodeEntryScreen
        cancelLabel="Cancel"
        description="Enter the pickup code from your order to unlock the locker and bring the item back."
        eyebrow="Return"
        submitLabel="Unlock"
        title="Return an Item"
        onCancel={() => router.push("/welcome")}
        onSubmit={verifyCode}
        steps={RETURN_STEPS}
      />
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
      <KioskUnlockScreen
        eyebrow="Return"
        messages={{
          opening: "Sending the unlock signal to your locker…",
          confirmed: "The locker is unlocked — bring your item back to this slot.",
          unconfirmed: "Sent the unlock signal — go ahead and open your slot.",
        }}
        pollState={pollState}
        retrying={retrying}
        slot={slotId}
        slotLine={`Slot ${slotId} is where your item goes back.`}
        steps={RETURN_STEPS}
        unlocked={unlocked}
        onCancel={() => router.push("/welcome")}
        onContinue={() => setStage("capture")}
        onRetry={retryUnlock}
      />
    );
  }

  if (stage === "capture") {
    return (
      <KioskCaptureScreen
        captureType="RETURN"
        code={activeCode}
        description={`Place the item back in slot ${slotId}, frame it in the guide, then capture.`}
        eyebrow="Return"
        slot={slotId}
        steps={RETURN_STEPS}
        title="Photograph the Return"
        onDone={({ skipped }) => {
          setCaptureSkipped(skipped);
          setStage("done");
        }}
      />
    );
  }

  return (
    <KioskDoneScreen
      eyebrow="Return"
      message={
        captureSkipped
          ? "Your refund request is on file. An admin will review it — a photo helps but isn't required to continue."
          : "Photographed for review. An admin will check it against the drop-off photo and process your refund shortly."
      }
      mascotPose="wave"
      steps={RETURN_STEPS}
      title={captureSkipped ? "Return Started" : "Photo Captured"}
      onDone={() => router.replace("/welcome")}
    />
  );
}

export default function KioskReturnPage() {
  return (
    <Suspense fallback={<KioskLoading className="min-h-[calc(100vh-3rem)]" label="Loading…" />}>
      <KioskReturnContent />
    </Suspense>
  );
}
