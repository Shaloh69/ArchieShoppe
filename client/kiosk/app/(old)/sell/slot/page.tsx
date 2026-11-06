"use client";

import { Suspense, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { itemsApi } from "@/lib/api-client";
import { notifyError, notifyInfo, notifySuccess } from "@/lib/unithrift-toast";
import { KioskUnlockScreen, SELL_STEPS } from "@/components/unithrift/kiosk-task-screens";
import { KioskLoading } from "@/components/unithrift/kiosk-loading";

function KioskSellSlotContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const slot = searchParams.get("slot") ?? "N/A";
  const code = searchParams.get("code") ?? "";
  const item = searchParams.get("item") ?? "Item";

  // The code was already checked on /sell/code (without opening anything). Each press of
  // "Open locker" checks it again with open: true, which sends the 5 s unlock; that call
  // never changes the item, so pressing again is always safe.
  const sendOpen = useCallback(async () => {
    try {
      const res = await itemsApi.verifySellerCode(code, true);
      if (res.unlocked) {
        notifySuccess({
          title: `Slot ${slot} unlocked`,
          description: "Pull the door open within 5 seconds, then place your item inside.",
        });
      } else {
        notifyError({
          title: "Locker didn't respond",
          description: "The locker board isn't connected right now. Try again, or ask an attendant.",
        });
      }
      return res.unlocked;
    } catch (e) {
      notifyError({ title: "Couldn't open the locker", description: (e as Error).message });
      return false;
    }
  }, [code, slot]);

  return (
    <KioskUnlockScreen
      eyebrow="Drop off"
      sendOpen={sendOpen}
      slot={slot}
      slotLine={`Your slot is #${slot}, for ${item}.`}
      steps={SELL_STEPS}
      whatToDo="Place your item inside and close the door."
      onCancel={() => {
        notifyInfo({
          title: "Drop-off cancelled",
          description: "Nothing was changed. Your listing and seller code still work.",
        });
        router.push("/welcome");
      }}
      onContinue={() =>
        router.push(`/sell/place?slot=${slot}&item=${encodeURIComponent(item)}&code=${code}`)
      }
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
