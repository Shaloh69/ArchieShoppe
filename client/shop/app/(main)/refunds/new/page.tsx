"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import NextLink from "next/link";
import { motion } from "framer-motion";
import { Button } from "@heroui/button";
import { Textarea } from "@heroui/input";
import { Skeleton } from "@heroui/skeleton";
import { LoadingStage } from "@unithrift/design-system/react";

import { assetUrl, ordersApi, refundsApi, type ApiOrder } from "@/lib/api-client";
import { peso, shortDateTime } from "@/lib/unithrift-format";
import { notifyError, notifySuccess } from "@/lib/unithrift-toast";
import { StatusChip } from "@/components/unithrift/status-chip";

/**
 * Mirrors `determineRefundPolicy()` in server/src/services/refundService.ts exactly —
 * this is a live PREVIEW only, computed client-side from `order.createdAt` so the buyer
 * can see roughly what they'll get before typing a reason. The server recomputes the
 * real figure at submit time from its own clock; if the two ever land in different
 * bands (the buyer sat on this page past the 12h/24h line), the confirmation after
 * submit shows the server's real number, not this one.
 */
function previewPolicy(createdAt: string) {
  const hoursElapsed = (Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60);
  if (hoursElapsed < 12) return { policy: "FULL" as const, buyerPct: 1 };
  if (hoursElapsed < 24) return { policy: "PARTIAL" as const, buyerPct: 0.75 };
  return { policy: "DENY" as const, buyerPct: 0 };
}

const POLICY_COPY: Record<string, { label: string; tone: string }> = {
  FULL: { label: "Full refund — within 12 hours of purchase", tone: "text-brand-green-600" },
  PARTIAL: { label: "75% refund — between 12 and 24 hours", tone: "text-status-warning-600" },
  DENY: { label: "No refund — more than 24 hours have passed", tone: "text-status-danger-600" },
};

/** What happens after a request, in the order it really happens. */
const REFUND_STEPS = [
  { title: "Request it here", body: "Tell us what went wrong. The amount depends on how long ago you bought it." },
  { title: "Return it at the kiosk", body: "Enter your pickup code, put the item back in its locker and photograph it there." },
  { title: "An admin reviews it", body: "They compare it with the drop-off photo and decide; an approved refund goes to your wallet." },
];

function RefundsNewContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId");

  const [order, setOrder] = useState<ApiOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<{ amount: number; policy: string } | null>(null);

  useEffect(() => {
    if (!orderId) {
      setLoading(false);
      return;
    }
    ordersApi
      .getById(orderId)
      .then((res) => setOrder(res.order))
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [orderId]);

  const preview = useMemo(() => (order ? previewPolicy(order.createdAt) : null), [order]);
  const amount = order ? Number(order.amount) : 0;
  const previewAmount = preview ? amount * preview.buyerPct : 0;

  const eligible = order?.status === "HELD" && !order.refund;

  const onSubmit = async () => {
    if (!order || reason.trim().length < 10) {
      notifyError({
        title: "Tell us a bit more",
        description: "Reason must be at least 10 characters.",
      });
      return;
    }
    setSubmitting(true);
    try {
      const res = await refundsApi.request({ orderId: order.id, reason: reason.trim() });
      setSubmitted({
        amount: Number(res.refund.buyerRefundAmount),
        policy: res.refund.policy,
      });
      notifySuccess({
        title: "Refund requested",
        description: "An admin will review it shortly.",
      });
    } catch (e) {
      notifyError({ title: "Couldn't submit", description: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <LoadingStage label="Loading your order…">
        <div className="space-y-4">
          <Skeleton className="h-8 w-48 rounded-lg" />
          <Skeleton className="h-40 w-full rounded-2xl" />
          <Skeleton className="h-32 w-full rounded-2xl" />
        </div>
      </LoadingStage>
    );
  }

  if (!orderId || notFound || !order) {
    return (
      <div className="space-y-4 py-10 text-center">
        <p className="text-4xl">🔍</p>
        <p className="font-semibold text-text-2">Order not found</p>
        <p className="text-sm text-text-4">
          Start a refund from an order in your{" "}
          <NextLink className="text-brand-primary-600 underline" href="/history">
            purchase history
          </NextLink>
          .
        </p>
      </div>
    );
  }

  if (submitted) {
    return (
      <motion.div
        animate={{ opacity: 1, y: 0 }}
        className="space-y-4 rounded-2xl border border-border-subtle bg-surface-bg-1 p-6 text-center"
        initial={{ opacity: 0, y: 8 }}
      >
        <p className="text-4xl">📤</p>
        <h1 className="text-xl font-bold text-text-1">Refund Requested</h1>
        <p className="text-sm text-text-3">
          {submitted.policy === "DENY"
            ? "This order is past the refund window, so no amount is due — an admin will still review it."
            : `You'll receive ${peso(submitted.amount)} back if approved.`}
        </p>
        <Button
          as={NextLink}
          className="btn-cta"
          href="/history"
        >
          Back to History
        </Button>
      </motion.div>
    );
  }

  // Phase 5B §5B.7. Template: design/templates/shop-refunds-new.png (Dribbble "refund
  // request"): the order as a receipt beside the request, and what happens after you
  // submit, in the order it really happens (the kiosk /return flow, then admin review).
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-text-1">Request a Refund</h1>
        <p className="text-sm text-text-3">
          For {order.item?.title ?? "this order"} — {peso(amount)}, purchased{" "}
          {shortDateTime(order.createdAt)}.
        </p>
      </div>

      <ol className="grid gap-3 sm:grid-cols-3">
        {REFUND_STEPS.map((step, i) => (
          <li
            key={step.title}
            className="flex gap-3 rounded-2xl border border-border-subtle bg-surface-bg-1 p-4"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-primary-100 text-sm font-bold text-brand-primary-700">
              {i + 1}
            </span>
            <span>
              <span className="block text-sm font-semibold text-text-1">{step.title}</span>
              <span className="block text-xs leading-relaxed text-text-3">{step.body}</span>
            </span>
          </li>
        ))}
      </ol>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <aside className="h-fit overflow-hidden rounded-2xl border border-border-subtle bg-surface-bg-1">
          {order.item?.imageUrl ? (
            <img
              alt={order.item.title}
              className="aspect-[16/10] w-full object-cover"
              src={assetUrl(order.item.imageUrl)}
            />
          ) : (
            <div className="aspect-[16/10] bg-gradient-to-br from-brand-primary-900 to-brand-primary-700" />
          )}
          <div className="p-5">
            <div className="flex items-start justify-between gap-3">
              <p className="font-semibold text-text-1">{order.item?.title ?? "Your order"}</p>
              <StatusChip kind="order" value={order.status} />
            </div>
            <dl className="mt-4 space-y-2 border-t border-dashed border-border-subtle pt-4 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-text-3">Paid</dt>
                <dd className="font-semibold text-text-1">{peso(amount)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-text-3">Purchased</dt>
                <dd className="text-text-1">{shortDateTime(order.createdAt)}</dd>
              </div>
              {order.slotId ? (
                <div className="flex justify-between gap-4">
                  <dt className="text-text-3">Locker</dt>
                  <dd className="text-text-1">{order.slotId}</dd>
                </div>
              ) : null}
            </dl>
          </div>
        </aside>

        {!eligible ? (
          <div className="flex h-fit flex-col items-center rounded-2xl border border-border-subtle bg-surface-bg-1 p-8 text-center">
            <p aria-hidden className="text-3xl">⚠️</p>
            <p className="mt-2 font-semibold text-text-1">
              {order.refund
                ? "A refund has already been requested for this order."
                : "This order is no longer eligible for a refund request."}
            </p>
            <p className="mt-1 max-w-md text-sm text-text-3">
              Only orders still waiting in the locker (not yet picked up or completed) can
              request one.
            </p>
            <Button as={NextLink} className="mt-5" href="/history" variant="flat">
              Back to History
            </Button>
          </div>
        ) : (
          <div className="h-fit space-y-4 rounded-2xl border border-border-subtle bg-surface-bg-1 p-5">
            <div className="rounded-xl bg-surface-bg-3 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-text-3">
                Refund policy — based on time since purchase
              </p>
              <p className={`mt-1 font-semibold ${POLICY_COPY[preview!.policy].tone}`}>
                {POLICY_COPY[preview!.policy].label}
              </p>
              <p className="mt-2 text-2xl font-bold text-text-1">
                {peso(previewAmount)}{" "}
                <span className="text-sm font-normal text-text-3">
                  estimated — recalculated when you submit
                </span>
              </p>
            </div>

            <Textarea
              classNames={{ inputWrapper: "bg-surface-bg-1 border border-border-subtle" }}
              label="Reason for refund"
              labelPlacement="outside-top"
              maxRows={6}
              minRows={3}
              placeholder="What went wrong? (minimum 10 characters)"
              value={reason}
              onValueChange={setReason}
            />
            <p className="text-right text-xs text-text-3">{reason.trim().length}/500</p>

            <div className="grid grid-cols-2 gap-3">
              <Button variant="flat" onPress={() => router.back()}>
                Cancel
              </Button>
              <Button
                className="btn-cta"
                isDisabled={reason.trim().length < 10}
                isLoading={submitting}
                onPress={onSubmit}
              >
                Submit Request
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function RefundsNewPage() {
  return (
    <Suspense
      fallback={
        <LoadingStage label="Loading your order…">
          <Skeleton className="h-64 w-full rounded-2xl" />
        </LoadingStage>
      }
    >
      <RefundsNewContent />
    </Suspense>
  );
}
