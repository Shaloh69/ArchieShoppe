"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardBody } from "@heroui/card";
import { Button } from "@heroui/button";
import { Spinner } from "@heroui/spinner";

import { itemsApi } from "@/lib/api-client";
import { notifyError, notifySuccess } from "@/lib/unithrift-toast";
import { AlphaKeypad } from "@/components/unithrift/alpha-keypad";
import { HowItWorksOverlay } from "@/components/unithrift/how-it-works-overlay";

export default function KioskSellCodePage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);

  const verifyCode = async () => {
    if (code.length !== 6) {
      notifyError({
        title: "Invalid code",
        description: "Seller code must be 6 characters.",
      });
      return;
    }

    setLoading(true);
    try {
      const res = await itemsApi.verifySellerCode(code);
      if (res.unlocked) {
        notifySuccess({
          title: "Code accepted",
          description: `Slot ${res.item.slotId} is now unlocked. Place your item inside.`,
        });
      } else {
        notifyError({
          title: "Code accepted, but the locker didn't respond",
          description: "Please see an attendant to open the slot manually.",
        });
      }
      router.push(
        `/sell/slot?code=${code}&slot=${res.item.slotId}&item=${encodeURIComponent(res.item.title)}&itemId=${res.item.id}&unlocked=${res.unlocked}`,
      );
    } catch (e) {
      notifyError({
        title: "Invalid code",
        description:
          (e as Error).message ?? "Code not found or item not yet approved.",
      });
      setCode("");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-3xl items-center">
      <Card className="w-full border border-border-subtle bg-surface-bg-2">
        <CardBody className="space-y-5 p-8">
          <h1 className="text-3xl font-semibold text-text-1">
            Enter Seller Code
          </h1>
          <p className="text-sm text-text-3">
            Find your 6-character code in the UniThrift app under My Listings.{" "}
            <button
              className="focus-ring font-semibold text-brand-primary-600 underline-offset-2 hover:underline"
              type="button"
              onClick={() => setTutorialOpen(true)}
            >
              What's this?
            </button>
          </p>

          <div className="flex h-20 items-center justify-center rounded-xl border border-border-subtle bg-surface-bg-3 text-4xl font-bold tracking-[0.6em] text-text-1">
            {code.padEnd(6, "·")}
          </div>

          <AlphaKeypad disabled={loading} value={code} onChange={setCode} />

          <div className="grid gap-3 md:grid-cols-2">
            <Button
              className="h-16 text-lg bg-surface-bg-3 text-text-1 hover:bg-surface-bg-1"
              isDisabled={loading}
              onPress={() => router.push("/welcome")}
            >
              Cancel
            </Button>
            <Button
              className="h-16 text-lg btn-cta"
              isDisabled={code.length !== 6 || loading}
              isLoading={loading}
              onPress={verifyCode}
            >
              {loading ? <Spinner size="sm" /> : "Verify"}
            </Button>
          </div>
        </CardBody>
      </Card>

      <HowItWorksOverlay initialTrack="sell" isOpen={tutorialOpen} onClose={() => setTutorialOpen(false)} />
    </div>
  );
}
