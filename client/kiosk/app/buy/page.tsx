"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import NextLink from "next/link";
import { Card, CardBody } from "@heroui/card";
import { Button } from "@heroui/button";

import { ordersApi } from "@/lib/api-client";
import { notifyError } from "@/lib/unithrift-toast";
import { AlphaKeypad } from "@/components/unithrift/alpha-keypad";

/**
 * The primary Buy entry point: a returning buyer who already paid (from the shop app on
 * their own phone, or from an earlier kiosk purchase) enters their pickup code to unlock
 * their locker. "Buy something right now" is the secondary path, since most buyers
 * arriving at the physical kiosk are here to collect something they already bought —
 * see docs/decisions/kiosk-pickup-code-endpoint.md.
 */
export default function KioskBuyPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);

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
      const params = new URLSearchParams({
        orderId: res.order.id,
        slot: res.order.slotId,
        code: res.order.personalCode,
        status: res.order.status,
        unlocked: String(res.unlocked),
        item: res.order.item?.title ?? "",
      });
      router.push(`/buy/success?${params.toString()}`);
    } catch (e) {
      notifyError({
        title: "Code not accepted",
        description:
          (e as Error).message ?? "That code doesn't match a pending order.",
      });
      setCode("");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-3xl flex-col items-center justify-center gap-6">
      <Card className="w-full border border-border-subtle bg-surface-bg-2">
        <CardBody className="space-y-5 p-8">
          <div>
            <h1 className="text-3xl font-semibold text-text-1">
              Enter Your Pickup Code
            </h1>
            <p className="mt-1 text-base text-text-3">
              The 6-character code from your order — for a first pickup or to
              return an item for a refund.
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
              onPress={() => setCode("")}
            >
              Clear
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

      <NextLink
        className="text-base font-medium text-brand-primary-400 underline-offset-4 hover:underline active:opacity-60"
        href="/buy/login"
      >
        New here? Buy something right now instead →
      </NextLink>
    </div>
  );
}
