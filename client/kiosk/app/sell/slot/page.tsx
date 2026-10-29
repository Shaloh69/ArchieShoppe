"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { itemsApi } from "@/lib/api-client";
import { notifyError, notifyInfo } from "@/lib/unithrift-toast";
import { useLockerUnlock } from "@/hooks/use-locker-unlock";
import { KioskUnlockScreen, SELL_STEPS } from "@/components/unithrift/kiosk-task-screens";
import { KioskLoading } from "@/components/unithrift/kiosk-loading";

function KioskSellSlotContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const slot = searchParams.get("slot") ?? "N/A";
  const code = searchParams.get("code") ?? "";
  const item = searchParams.get("item") ?? "Item";
  const [unlocked, setUnlocked] = useState(searchParams.get("unlocked") === "true");
  const [retrying, setRetrying] = useState(false);
  const pollState = useLockerUnlock(slot, unlocked);

  const onContinue = () => {
    router.push(
      `/sell/place?slot=${slot}&item=${encodeURIComponent(item)}&code=${code}`,
    );
  };

  // Same recovery pattern as /buy/success: don't strand the seller on a dead-end screen
  // just because the ESP32 didn't respond the first time — re-send the exact same code,
  // which re-triggers the same unlock command (verify-seller-code is idempotent, it
  // never mutates item state either time).
  const retryUnlock = async () => {
    if (!code) return;
    setRetrying(true);
    try {
      const res = await itemsApi.verifySellerCode(code);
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
      eyebrow="Drop off"
      messages={{
        opening: "Sending the unlock signal to your locker…",
        confirmed: "The locker is unlocked — open it and place your item inside.",
        unconfirmed: "Sent the unlock signal — go ahead and open your slot.",
      }}
      pollState={pollState}
      retrying={retrying}
      slot={slot}
      slotLine={`Your slot is #${slot}, for ${item}.`}
      steps={SELL_STEPS}
      unlocked={unlocked}
      onCancel={() => {
        notifyInfo({
          title: "Returning",
          description: "Sell flow cancelled.",
        });
        router.push("/welcome");
      }}
      onContinue={onContinue}
      onRetry={retryUnlock}
    />
  );
}

export default function KioskSellSlotPage() {
  return (
    <Suspense
      fallback={<KioskLoading className="min-h-[calc(100vh-3rem)]" label="Loading your slot…" />}
    >
      <KioskSellSlotContent />
    </Suspense>
  );
}
