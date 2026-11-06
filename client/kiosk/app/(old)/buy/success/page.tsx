"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@heroui/button";
import { LockerUnlockAnimation } from "@unithrift/design-system/react";

import { ordersApi } from "@/lib/api-client";
import { notifyError, notifySuccess } from "@/lib/unithrift-toast";
import { useOpenLocker } from "@/hooks/use-open-locker";
import { KioskLoading } from "@/components/unithrift/kiosk-loading";
import { KioskScreenHeader } from "@/components/unithrift/kiosk-screen-header";
import {
  BUY_STEPS,
  KioskTaskLayout,
  LockerDoor,
  OpenLockerButton,
  openLockerCopy,
} from "@/components/unithrift/kiosk-task-screens";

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
  const justBought = searchParams.get("new") === "1";
  const isReturn = status === "REFUND_REQUESTED";
  const [secondsLeft, setSecondsLeft] = useState(RETURN_DELAY_S);

  // Nothing opens until the buyer presses the button (owner request 2026-10-29). Each press
  // re-checks the pickup code with open: true; that never changes the order.
  const sendOpen = useCallback(async () => {
    if (!code) return false;
    try {
      const res = await ordersApi.verifyPersonalCode(code, true);
      if (res.unlocked) {
        notifySuccess({
          title: `Slot ${slotId} unlocked`,
          description: isReturn
            ? "Pull the door open within 5 seconds and put the item back inside."
            : "Pull the door open within 5 seconds and take your item.",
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
  }, [code, slotId, isReturn]);
  const locker = useOpenLocker(sendOpen);
  const copy = openLockerCopy(
    locker,
    isReturn ? "Put the item back inside, then continue to photograph it." : "Take your item and close the door.",
  );

  // Back to /welcome 15 s after the buyer has opened the locker and it has locked again,
  // never before they have had the chance to open it (or while it is open). Not for a
  // return, which continues to the photo step.
  const done = locker.opens > 0 && locker.state === "ready" && !isReturn;
  useEffect(() => {
    if (!done) {
      setSecondsLeft(RETURN_DELAY_S);
      return;
    }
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
  }, [router, done]);

  const title =
    locker.opens === 0 && locker.state === "ready"
      ? justBought
        ? "Order Confirmed"
        : isReturn
          ? "Ready for Your Return"
          : "Your Pickup Is Ready"
      : copy.title;

  // Phase 5B §5B.7. Template: design/templates/kiosk-buy-success.png (Dribbble "kiosk order
  // success"): the code you must keep is the largest thing on the screen, next to the
  // locker it opens.
  return (
    <KioskTaskLayout
      actions={
        <div className="space-y-4">
          {code ? <OpenLockerButton locker={locker} /> : null}

          {isReturn && locker.opens > 0 && (
            <Button
              className="h-20 w-full bg-surface-bg-3 text-xl text-text-1 hover:bg-surface-bg-4"
              onPress={() =>
                router.push(
                  `/return?orderId=${orderId}&slot=${slotId}&code=${code}&unlocked=true`,
                )
              }
            >
              Continue to photo
            </Button>
          )}

          {done ? (
            <div className="flex items-center gap-5">
              <div className="flex-1">
                <p className="text-lg text-text-2">
                  All done? Returning to the welcome screen in {secondsLeft}s...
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
          ) : (
            <Button
              className="h-16 w-full bg-transparent text-lg text-text-3 hover:bg-surface-bg-3"
              onPress={() => router.replace("/welcome")}
            >
              Leave without opening
            </Button>
          )}
        </div>
      }
      current={locker.opens > 0 ? 3 : 2}
      header={
        <KioskScreenHeader
          description={copy.message}
          eyebrow={isReturn ? "Return" : "Pickup"}
          mascotPose={locker.state === "open" ? "celebrate" : "idle"}
          title={title}
        />
      }
      steps={BUY_STEPS}
    >
      {orderId ? (
        <>
          <div className="mx-auto mt-10 flex items-center gap-10">
            <LockerDoor slot={slotId} />
            {copy.animation ? <LockerUnlockAnimation state={copy.animation} /> : null}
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
