"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@heroui/button";

import { useAuth } from "@/contexts/auth-context";
import { assetUrl, itemsApi, ordersApi, type ApiItem } from "@/lib/api-client";
import { conditionLabel } from "@/lib/unithrift-mocks";
import { peso } from "@/lib/unithrift-format";
import { notifyError, notifySuccess } from "@/lib/unithrift-toast";
import { KioskLoading } from "@/components/unithrift/kiosk-loading";
import { KioskScreenHeader } from "@/components/unithrift/kiosk-screen-header";
import { BUY_STEPS, KioskTaskLayout } from "@/components/unithrift/kiosk-task-screens";

function KioskBuyConfirmContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const [item, setItem] = useState<ApiItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const itemId = searchParams.get("itemId");

  useEffect(() => {
    if (!itemId) {
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const res = await itemsApi.getById(itemId);
        if (res.item.status === "ACTIVE") setItem(res.item);
      } catch {
        // item unavailable
      } finally {
        setLoading(false);
      }
    })();
  }, [itemId]);

  const onConfirm = async () => {
    if (!item) {
      notifyError({
        title: "Cannot continue",
        description: "Selected item is no longer available.",
      });
      router.push("/buy/browse");
      return;
    }
    setSubmitting(true);
    try {
      const res = await ordersApi.create(item.id);
      notifySuccess({
        title: "Order confirmed",
        description: `Code ${res.order.personalCode} — unlocking slot ${res.order.slotId} now.`,
      });
      // The buyer is standing right here — unlock immediately with the code the order
      // just returned, rather than sending them back to /buy to re-type it themselves.
      let unlocked = false;
      try {
        const verify = await ordersApi.verifyPersonalCode(res.order.personalCode);
        unlocked = verify.unlocked;
      } catch {
        // The order is real either way; success screen re-checks and shows a manual retry.
      }
      const params = new URLSearchParams({
        orderId: res.order.id,
        slot: res.order.slotId,
        code: res.order.personalCode,
        status: res.order.status,
        unlocked: String(unlocked),
        item: item.title,
      });
      router.push(`/buy/success?${params.toString()}`);
    } catch (e) {
      notifyError({
        title: "Purchase failed",
        description: (e as Error).message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] max-w-3xl items-center justify-center">
        <KioskLoading label="Getting your order ready…" />
      </div>
    );
  }

  const total = item ? (item.displayPrice ?? Number(item.price)) : 0;
  const balance = user ? Number(user.walletBalance ?? 0) : null;

  // Phase 5B §5B.7. Template: design/templates/kiosk-buy-confirm.png (Dribbble "kiosk
  // checkout"): an order summary ending in one large total, then Cancel / Confirm.
  return (
    <KioskTaskLayout
      actions={
        <div className="grid grid-cols-2 gap-4">
          <Button
            className="h-20 bg-surface-bg-3 text-xl text-text-1 hover:bg-surface-bg-4"
            onPress={() => router.back()}
          >
            Cancel
          </Button>
          <Button
            className="h-20 btn-cta text-xl font-semibold"
            isDisabled={!item}
            isLoading={submitting}
            onPress={onConfirm}
          >
            Confirm
          </Button>
        </div>
      }
      current={2}
      header={
        <KioskScreenHeader
          description="Paid from your UniThrift wallet. Your locker opens right after."
          eyebrow="Checkout"
          title="Confirm Purchase"
        />
      }
      steps={BUY_STEPS}
    >
      <section className="mx-auto mt-10 w-full max-w-3xl rounded-[2rem] border border-border-subtle bg-surface-bg-1 p-8 shadow-[0_24px_60px_-28px_rgba(46,42,36,0.35)]">
        {item ? (
          <>
            <div className="flex items-center gap-5">
              {item.imageUrl ? (
                <img
                  alt=""
                  className="h-24 w-24 shrink-0 rounded-2xl object-cover"
                  src={assetUrl(item.imageUrl)}
                />
              ) : (
                <div className="h-24 w-24 shrink-0 rounded-2xl bg-gradient-to-br from-brand-primary-900 to-brand-primary-700" />
              )}
              <div>
                <p className="text-2xl font-semibold text-text-1">{item.title}</p>
                <p className="text-lg text-text-2">{conditionLabel(item.condition)}</p>
              </div>
            </div>
            <dl className="mt-6 space-y-3 border-t border-border-subtle pt-6 text-xl">
              <div className="flex justify-between">
                <dt className="text-text-2">Locker slot</dt>
                <dd className="font-semibold text-text-1">{item.slotId ?? "N/A"}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-text-2">Service fee (included)</dt>
                <dd className="text-text-1">{peso(item.serviceFee ?? 0)}</dd>
              </div>
              <div className="flex items-baseline justify-between border-t border-border-subtle pt-4">
                <dt className="text-2xl font-semibold text-text-1">Total</dt>
                <dd className="text-5xl font-bold text-brand-primary-800">{peso(total)}</dd>
              </div>
              {balance !== null ? (
                <div className="flex justify-between text-lg">
                  <dt className="text-text-3">Wallet after purchase</dt>
                  <dd className={balance - total < 0 ? "font-semibold text-status-danger-600" : "text-text-2"}>
                    {peso(balance - total)}
                  </dd>
                </div>
              ) : null}
            </dl>
            <p className="mt-6 rounded-2xl border border-status-warning-600/40 bg-status-warning-100 px-5 py-3 text-lg text-text-1">
              Payment held up to 24 hours (refund rules apply).
            </p>
          </>
        ) : (
          <p className="text-center text-xl text-status-danger-600">
            Item context missing. Return to browse.
          </p>
        )}
      </section>
    </KioskTaskLayout>
  );
}

export default function KioskBuyConfirmPage() {
  return (
    <Suspense
      fallback={
        <KioskLoading
          label="Getting your order ready…"
          className="min-h-[calc(100vh-3rem)]"
        />
      }
    >
      <KioskBuyConfirmContent />
    </Suspense>
  );
}
