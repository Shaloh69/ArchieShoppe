"use client";

import { Suspense, useCallback, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { ordersApi } from "@/lib/api-client";
import { notifyError, notifySuccess } from "@/lib/unithrift-toast";
import { CodeEntryScreen } from "@/components/unithrift/code-entry-screen";
import {
  KioskCaptureScreen,
  KioskDoneScreen,
  KioskUnlockScreen,
  RETURN_STEPS,
} from "@/components/unithrift/kiosk-task-screens";
import { KioskLoading } from "@/components/unithrift/kiosk-loading";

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

  // Each press of "Open locker" re-checks the code with open: true (5 s unlock); the check
  // itself never changes the order, so pressing again is always safe.
  const sendOpen = useCallback(async () => {
    if (!activeCode) return false;
    try {
      const res = await ordersApi.verifyPersonalCode(activeCode, true);
      if (res.unlocked) {
        notifySuccess({
          title: `Slot ${slotId} unlocked`,
          description: "Pull the door open within 5 seconds and put the item back inside.",
        });
      } else {
        notifyError({
          title: "Locker didn't respond",
          description: "Your code is valid, but the locker board isn't connected. Try again, or ask an attendant.",
        });
      }
      return res.unlocked;
    } catch (e) {
      notifyError({ title: "Couldn't open the locker", description: (e as Error).message });
      return false;
    }
  }, [activeCode, slotId]);

  const verifyCode = async (code: string) => {
    try {
      // Check only; nothing opens until the buyer presses "Open locker" on the next step.
      const res = await ordersApi.verifyPersonalCode(code, false);
      if (res.order.status !== "REFUND_REQUESTED") {
        notifyError({
          title: "No return in progress for this code",
          description:
            "Request the refund first in the UniThrift app (My Purchases, Request refund), then come back with this code.",
        });
        throw new Error("not a return");
      }
      setSlotId(res.order.slotId);
      setActiveCode(res.order.personalCode);
      notifySuccess({
        title: "Return found",
        description: `Your item goes back in slot ${res.order.slotId}. Press Open locker when you're at it.`,
      });
      setStage("unlock");
    } catch (e) {
      if ((e as Error).message === "not a return") throw e;
      notifyError({
        title: "That code didn't work",
        description: (e as Error).message ?? "That code doesn't match a return in progress.",
      });
      throw e;
    }
  };

  if (stage === "code") {
    return (
      <CodeEntryScreen
        cancelLabel="Cancel"
        description="Enter the pickup code from your order to bring the item back for your refund."
        eyebrow="Return"
        submitLabel="Check code"
        title="Return an Item"
        onCancel={() => router.push("/welcome")}
        onSubmit={verifyCode}
        steps={RETURN_STEPS}
      />
    );
  }

  if (stage === "unlock") {
    return (
      <KioskUnlockScreen
        eyebrow="Return"
        sendOpen={sendOpen}
        slot={slotId}
        slotLine={`Slot ${slotId} is where your item goes back.`}
        steps={RETURN_STEPS}
        whatToDo="Put the item back inside, then continue to photograph it."
        onCancel={() => router.push("/welcome")}
        onContinue={() => setStage("capture")}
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
