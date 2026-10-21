"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardBody } from "@heroui/card";
import { Button } from "@heroui/button";
import { LockerUnlockAnimation } from "@unithrift/design-system/react";

import { ordersApi } from "@/lib/api-client";
import { notifyError } from "@/lib/unithrift-toast";
import { useLockerUnlock } from "@/hooks/use-locker-unlock";
import { KioskLoading } from "@/components/unithrift/kiosk-loading";

const RETURN_DELAY_S = 15;

/**
 * Reads order details from the URL rather than re-fetching `GET /api/orders/:id` — that
 * route requires `authenticate` and checks `buyerId === caller`, but the primary path
 * here (/buy's pickup-code entry) never logs in at all. verify-personal-code's own
 * response already carries everything this screen needs, so /buy and /buy/confirm both
 * pass it straight through instead of an id this page would have no session to resolve.
 */
function KioskBuySuccessContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId") ?? "";
  const slotId = searchParams.get("slot") ?? "N/A";
  const code = searchParams.get("code") ?? "";
  const status = searchParams.get("status") ?? "HELD";
  const itemTitle = searchParams.get("item");
  const [unlocked, setUnlocked] = useState(
    searchParams.get("unlocked") === "true",
  );
  const [retrying, setRetrying] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(RETURN_DELAY_S);
  const pollState = useLockerUnlock(slotId, unlocked);

  const pausedForReturn = unlocked && status === "REFUND_REQUESTED";
  // Don't auto-return to /welcome while still waiting on the real unlock confirmation —
  // the 15s countdown previously ran regardless, which could yank the buyer away before
  // they ever saw whether the locker actually opened.
  const paused = pausedForReturn || pollState === "opening";

  useEffect(() => {
    if (paused) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          router.replace("/welcome");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [router, paused]);

  const retryUnlock = async () => {
    if (!code) return;
    setRetrying(true);
    try {
      const res = await ordersApi.verifyPersonalCode(code);
      setUnlocked(res.unlocked);
      if (!res.unlocked) {
        notifyError({
          title: "Locker hardware unreachable",
          description: "Your code is valid — please see an attendant.",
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
      <Card
        className={`w-full border bg-surface-bg-2 ${
          unlocked && pollState === "confirmed"
            ? "border-status-success-600/40"
            : "border-status-warning-600/40"
        }`}
      >
        <CardBody className="items-center gap-4 p-10 text-center">
          <LockerUnlockAnimation state={!unlocked ? "failed" : pollState} />
          <h1 className="text-4xl font-semibold text-text-1">
            {!unlocked
              ? "Order Confirmed"
              : pollState === "opening"
                ? "Unlocking Your Locker…"
                : "Locker Unlocked"}
          </h1>

          {orderId ? (
            <div className="w-full space-y-1 rounded-xl border border-border-subtle bg-surface-bg-3 p-4 text-left text-lg text-text-2">
              {itemTitle && <p>Item: {itemTitle}</p>}
              <p>
                Slot: <span className="font-semibold text-text-1">{slotId}</span>
              </p>
              {code && (
                <p>
                  Pickup code:{" "}
                  <span className="font-mono font-semibold tracking-widest text-brand-primary-600">
                    {code}
                  </span>
                </p>
              )}
              <p className="text-sm text-text-3">
                Keep this code — it also unlocks the same locker again if you
                need to return the item for a refund.
              </p>
            </div>
          ) : (
            <p className="text-status-danger-600">
              Order details unavailable — check My Purchases in the app.
            </p>
          )}

          <p className="text-lg text-text-2">
            {!unlocked
              ? "We couldn't reach the locker hardware to unlock it automatically. Please see an attendant, or try again below."
              : pollState === "opening"
                ? "Sending the unlock signal to your locker…"
                : status === "REFUND_REQUESTED"
                  ? "Place the item back inside, then continue to photograph it for your refund review."
                  : "Please take your item and close the locker door."}
          </p>

          {!unlocked && code && (
            <Button
              className="h-16 min-w-48 text-lg btn-cta"
              isLoading={retrying}
              onPress={retryUnlock}
            >
              Try unlocking again
            </Button>
          )}

          {unlocked && status === "REFUND_REQUESTED" && (
            <Button
              className="h-16 min-w-56 text-lg btn-cta"
              onPress={() =>
                router.push(
                  `/return?orderId=${orderId}&slot=${slotId}&code=${code}&unlocked=true`,
                )
              }
            >
              Continue to photo
            </Button>
          )}

          {!paused && (
            <>
              <p className="text-sm text-text-3">
                Returning to welcome screen in {secondsLeft}s...
              </p>
              <Button
                className="h-16 min-w-48 text-lg bg-surface-bg-3 text-text-1 hover:bg-surface-bg-4"
                onPress={() => router.replace("/welcome")}
              >
                Return now
              </Button>
            </>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

export default function KioskBuySuccessPage() {
  return (
    <Suspense
      fallback={
        <KioskLoading
          label="Opening your locker…"
          className="min-h-[calc(100vh-3rem)]"
        />
      }
    >
      <KioskBuySuccessContent />
    </Suspense>
  );
}
