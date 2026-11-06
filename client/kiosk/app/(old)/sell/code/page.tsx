"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { itemsApi } from "@/lib/api-client";
import { notifyError, notifySuccess } from "@/lib/unithrift-toast";
import { CodeEntryScreen } from "@/components/unithrift/code-entry-screen";
import { HowItWorksOverlay } from "@/components/unithrift/how-it-works-overlay";
import { SELL_STEPS } from "@/components/unithrift/kiosk-task-screens";

export default function KioskSellCodePage() {
  const router = useRouter();
  const [tutorialOpen, setTutorialOpen] = useState(false);

  const verifyCode = async (code: string) => {
    try {
      // Check only; the locker opens when the seller presses "Open locker" on the next screen.
      const res = await itemsApi.verifySellerCode(code, false);
      notifySuccess({
        title: "Code accepted",
        description: `"${res.item.title}" goes in slot ${res.item.slotId}. Press Open locker when you're at the slot.`,
      });
      router.push(
        `/sell/slot?code=${code}&slot=${res.item.slotId}&item=${encodeURIComponent(res.item.title)}&itemId=${res.item.id}`,
      );
    } catch (e) {
      notifyError({
        title: "That code didn't work",
        description:
          (e as Error).message ??
          "Check the 6 characters in My Listings. A new listing works only after an admin approves it.",
      });
      throw e;
    }
  };

  return (
    <>
      <CodeEntryScreen
        cancelLabel="Cancel"
        description={
          <>
            Find your 6-character code in the UniThrift app under My Listings.{" "}
            <button
              className="focus-ring font-semibold text-brand-primary-700 underline underline-offset-4"
              type="button"
              onClick={() => setTutorialOpen(true)}
            >
              What's this?
            </button>
          </>
        }
        eyebrow="Drop off"
        submitLabel="Verify"
        title="Enter Seller Code"
        onCancel={() => router.push("/welcome")}
        onSubmit={verifyCode}
        steps={SELL_STEPS}
      />

      <HowItWorksOverlay initialTrack="sell" isOpen={tutorialOpen} onClose={() => setTutorialOpen(false)} />
    </>
  );
}
