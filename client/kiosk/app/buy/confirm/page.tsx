"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardBody } from "@heroui/card";
import { Button } from "@heroui/button";

import { itemsApi, ordersApi, type ApiItem } from "@/lib/api-client";
import { conditionLabel } from "@/lib/unithrift-mocks";
import { peso } from "@/lib/unithrift-format";
import { notifyError, notifySuccess } from "@/lib/unithrift-toast";
import { KioskLoading } from "@/components/unithrift/kiosk-loading";

function KioskBuyConfirmContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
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

  return (
    <div className="mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-3xl items-center">
      <Card className="w-full border border-border-subtle bg-surface-bg-2">
        <CardBody className="space-y-5 p-8">
          <h1 className="text-3xl font-semibold text-text-1">
            Confirm Purchase
          </h1>
          {item ? (
            <>
              <div className="rounded-lg border border-border-subtle bg-surface-bg-3 p-4 text-lg text-text-2">
                <p>Item: {item.title}</p>
                <p>Condition: {conditionLabel(item.condition)}</p>
                <p>
                  Total: {peso(item.displayPrice ?? Number(item.price))}{" "}
                  <span className="text-sm text-text-3">
                    (incl. {peso(item.serviceFee ?? 0)} service fee)
                  </span>
                </p>
                <p>Slot: {item.slotId ?? "N/A"}</p>
              </div>
              <p className="text-sm text-status-warning-600">
                Payment held up to 24 hours (refund rules apply).
              </p>
            </>
          ) : (
            <p className="text-status-danger-600">
              Item context missing. Return to browse.
            </p>
          )}
          <div className="grid gap-3 md:grid-cols-2">
            <Button
              className="h-16 text-lg bg-surface-bg-3 text-text-1 hover:bg-surface-bg-1"
              onPress={() => router.back()}
            >
              Cancel
            </Button>
            <Button
              className="h-16 text-lg btn-cta"
              isDisabled={!item}
              isLoading={submitting}
              onPress={onConfirm}
            >
              Confirm
            </Button>
          </div>
        </CardBody>
      </Card>
    </div>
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
