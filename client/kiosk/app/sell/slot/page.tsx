"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardBody } from "@heroui/card";
import { Button } from "@heroui/button";
import { LockerUnlockAnimation } from "@unithrift/design-system/react";

import { itemsApi } from "@/lib/api-client";
import { notifyError, notifyInfo } from "@/lib/unithrift-toast";
import { useLockerUnlock } from "@/hooks/use-locker-unlock";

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
    <div className="mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-3xl items-center">
      <Card className="w-full border border-border-subtle bg-surface-bg-2">
        <CardBody className="space-y-5 p-8 text-center">
          <h1 className="text-3xl font-semibold text-text-1">
            Your slot is #{slot}
          </h1>
          <p className="text-lg text-text-2">
            {!unlocked
              ? "We couldn't reach the locker hardware. Try again, or see an attendant to open it."
              : pollState === "opening"
                ? "Unlocking your slot…"
                : pollState === "confirmed"
                  ? "The locker is unlocked — open it and place your item inside."
                  : "Sent the unlock signal — go ahead and open your slot."}
          </p>
          <LockerUnlockAnimation
            state={!unlocked ? "failed" : pollState}
          />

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
              className="h-16 text-lg bg-surface-bg-3 text-text-1 hover:bg-surface-bg-1"
              onPress={() => {
                notifyInfo({
                  title: "Returning",
                  description: "Sell flow cancelled.",
                });
                router.push("/welcome");
              }}
            >
              Cancel
            </Button>
            <Button
              className="h-16 text-lg btn-cta"
              isDisabled={!unlocked}
              onPress={onContinue}
            >
              Continue
            </Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}

export default function KioskSellSlotPage() {
  return (
    <Suspense
      fallback={<div className="text-text-2">Loading slot details...</div>}
    >
      <KioskSellSlotContent />
    </Suspense>
  );
}
