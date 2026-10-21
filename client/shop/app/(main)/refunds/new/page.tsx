"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import NextLink from "next/link";
import { motion } from "framer-motion";
import { Button } from "@heroui/button";
import { Textarea } from "@heroui/input";
import { Skeleton } from "@heroui/skeleton";
import { LoadingStage } from "@unithrift/design-system/react";

import { ordersApi, refundsApi, type ApiOrder } from "@/lib/api-client";
import { peso, shortDateTime } from "@/lib/unithrift-format";
import { notifyError, notifySuccess } from "@/lib/unithrift-toast";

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

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold text-text-1">Request a Refund</h1>
        <p className="text-sm text-text-3">
          For {order.item?.title ?? "this order"} — {peso(amount)}, purchased{" "}
          {shortDateTime(order.createdAt)}.
        </p>
      </div>

      {!eligible ? (
        <div className="rounded-2xl border border-border-subtle bg-surface-bg-1 p-5 text-center">
          <p className="text-3xl">⚠️</p>
          <p className="mt-2 font-semibold text-text-2">
            {order.refund
              ? "A refund has already been requested for this order."
              : "This order is no longer eligible for a refund request."}
          </p>
          <p className="mt-1 text-sm text-text-4">
            Only orders still waiting in the locker (not yet picked up or completed) can
            request one.
          </p>
          <Button as={NextLink} className="mt-4" href="/history" variant="flat">
            Back to History
          </Button>
        </div>
      ) : (
        <>
          <div className="rounded-2xl border border-border-subtle bg-surface-bg-1 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-text-4">
              Refund policy — based on time since purchase
            </p>
            <p className={`mt-1 font-semibold ${POLICY_COPY[preview!.policy].tone}`}>
              {POLICY_COPY[preview!.policy].label}
            </p>
            <p className="mt-2 text-2xl font-bold text-text-1">
              {peso(previewAmount)}{" "}
              <span className="text-sm font-normal text-text-4">
                estimated — recalculated when you submit
              </span>
            </p>
          </div>

          <Textarea
            classNames={{ inputWrapper: "bg-surface-bg-1 border border-border-subtle" }}
            label="Reason for refund"
            labelPlacement="outside"
            maxRows={6}
            minRows={3}
            placeholder="What went wrong? (minimum 10 characters)"
            value={reason}
            onValueChange={setReason}
          />
          <p className="text-right text-xs text-text-4">{reason.trim().length}/500</p>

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
        </>
      )}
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
