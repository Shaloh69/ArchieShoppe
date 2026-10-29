"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@heroui/button";
import { LockerUnlockAnimation } from "@unithrift/design-system/react";

import { ordersApi } from "@/lib/api-client";
import { notifyError } from "@/lib/unithrift-toast";
import { useLockerUnlock } from "@/hooks/use-locker-unlock";
import { KioskLoading } from "@/components/unithrift/kiosk-loading";
import { KioskScreenHeader } from "@/components/unithrift/kiosk-screen-header";
import { BUY_STEPS, KioskTaskLayout, LockerDoor } from "@/components/unithrift/kiosk-task-screens";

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

  const state = !unlocked ? "failed" : pollState;

  // Phase 5B §5B.7. Template: design/templates/kiosk-buy-success.png (Dribbble "kiosk order
  // success"): the code you must keep is the largest thing on the screen, next to the
  // locker it opens.
  return (
    <KioskTaskLayout
      actions={
        <div className="space-y-4">
          {!unlocked && code && (
            <Button className="h-20 w-full btn-cta text-xl font-semibold" isLoading={retrying} onPress={retryUnlock}>
              Try unlocking again
            </Button>
          )}

          {unlocked && status === "REFUND_REQUESTED" && (
            <Button
              className="h-20 w-full btn-cta text-xl font-semibold"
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
            <div className="flex items-center gap-5">
              <div className="flex-1">
                <p className="text-lg text-text-2">
                  Returning to welcome screen in {secondsLeft}s...
                </p>
                <div aria-hidden className="mt-2 h-2 overflow-hidden rounded-full bg-surface-bg-3">
                  <div
                    className="h-full rounded-full bg-brand-primary-500 transition-[width] duration-1000 ease-linear"
                    style={{ width: `${(secondsLeft / RETURN_DELAY_S) * 100}%` }}
                  />
                </div>
              </div>
              <Button
                className="h-20 min-w-56 bg-surface-bg-3 text-xl text-text-1 hover:bg-surface-bg-4"
                onPress={() => router.replace("/welcome")}
              >
                Return now
              </Button>
            </div>
          )}
        </div>
      }
      current={state === "failed" ? 2 : 3}
      header={
        <KioskScreenHeader
          description={
            !unlocked
              ? "We couldn't reach the locker hardware to unlock it automatically. Please see an attendant, or try again below."
              : pollState === "opening"
                ? "Sending the unlock signal to your locker…"
                : status === "REFUND_REQUESTED"
                  ? "Place the item back inside, then continue to photograph it for your refund review."
                  : "Please take your item and close the locker door."
          }
          eyebrow="Pickup"
          mascotPose={state === "confirmed" ? "celebrate" : "idle"}
          title={
            !unlocked
              ? "Order Confirmed"
              : pollState === "opening"
                ? "Unlocking Your Locker…"
                : "Locker Unlocked"
          }
        />
      }
      steps={BUY_STEPS}
    >
      {orderId ? (
        <>
          <div className="mx-auto mt-10 flex items-center gap-10">
            <LockerDoor slot={slotId} />
            <LockerUnlockAnimation state={state} />
          </div>
          <section className="mx-auto mt-8 w-full max-w-3xl rounded-[2rem] border border-border-subtle bg-surface-bg-1 p-8 shadow-[0_24px_60px_-28px_rgba(46,42,36,0.35)]">
            <div className="space-y-2 text-xl text-text-2">
              {itemTitle && <p>Item: <span className="font-semibold text-text-1">{itemTitle}</span></p>}
              <p>
                Slot: <span className="font-semibold text-text-1">{slotId}</span>
              </p>
            </div>
            {code && (
              <div className="mt-6 border-t border-border-subtle pt-6">
                <p className="text-base font-semibold uppercase tracking-[0.14em] text-text-3">Pickup code</p>
                <div aria-label={`Pickup code ${code}`} className="mt-3 flex gap-3" data-testid="pickup-code" role="img">
                  {code.split("").map((ch, i) => (
                    <span
                      key={i}
                      className="flex h-24 w-20 items-center justify-center rounded-2xl border-2 border-brand-primary-500 bg-surface-bg-2 font-mono text-5xl font-bold text-brand-primary-700"
                    >
                      {ch}
                    </span>
                  ))}
                </div>
                <p className="mt-4 text-lg text-text-3">
                  Keep this code — it also unlocks the same locker again if you
                  need to return the item for a refund.
                </p>
              </div>
            )}
          </section>
        </>
      ) : (
        <p className="mt-10 text-center text-xl text-status-danger-600">
          Order details unavailable — check My Purchases in the app.
        </p>
      )}
    </KioskTaskLayout>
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
