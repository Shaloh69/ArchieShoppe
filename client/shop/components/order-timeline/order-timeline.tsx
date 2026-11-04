"use client";

// Reference: design/references/components/order-timeline/
//
// What happened to an order, in the order it happened. A vertical line with a mark per step, each step a
// small date-time over one plain sentence, the step still to come drawn faded (Dtail Tracking History,
// ref-01); a bold title with who did it, then the date, then a sentence (MOJ Timeline, ref-02). Every
// step comes from the API: the order's events (ORDER_CREATED, ORDER_COMPLETED, HOLD_EXPIRED_AUTO_COMPLETE),
// its refund's times, and its holdEndsAt for the step to come. A kiosk pickup is not recorded where the
// shop can read it, so nothing here says "Picked up". Styles in order-timeline.css.

import { useCallback, useEffect, useState } from "react";

import { formatDeadline } from "@/components/code-display/code-display";
import { Icon } from "@/components/icon/icon";
import type { IconName } from "@/components/icon/map";
import { formatPeso } from "@/components/price/price";
import { orderSplit } from "@/components/receipt-summary/receipt-summary";
import { StateBlock, reasonOf, variantOf } from "@/components/state-block/state-block";
import { useAuth } from "@/contexts/auth-context";
import { ordersApi, type ApiOrder } from "@/lib/api-client";

import "./order-timeline.css";

export type TimelineViewer = "buyer" | "seller";
export type StepTone = "done" | "next" | "caution" | "critical";

export interface TimelineStep {
  key: string;
  title: string;
  by?: string;
  at?: string;
  text: string;
  tone: StepTone;
  icon: IconName;
}

const POLICY: Record<string, string> = {
  FULL: "Asked within 12 hours of buying, so the whole amount comes back if approved.",
  PARTIAL: "Asked 12 to 24 hours after buying, so 75% comes back if approved.",
  DENY: "Asked more than 24 hours after buying, so no refund is due.",
};

/** The steps of an order, oldest first, then the one still to come. */
export function timelineSteps(order: ApiOrder, viewer: TimelineViewer = "buyer", now: Date = new Date()): TimelineStep[] {
  const buyer = viewer === "buyer";
  const split = orderSplit(order);
  const peso = formatPeso;
  const done: TimelineStep[] = [];
  const events = order.events ?? [];

  const created = events.find((e) => e.event === "ORDER_CREATED");
  done.push({
    key: "paid",
    title: buyer ? "Paid" : "Sold",
    by: buyer ? "by you" : "by the buyer",
    at: created?.createdAt ?? order.createdAt,
    text: buyer
      ? `You paid ${peso(split.total)} from your wallet.`
      : `The buyer paid ${peso(split.total)}. Your share is ${peso(split.base)}.`,
    tone: "done",
    icon: "wallet",
  });

  const refund = order.refund;
  if (refund) {
    done.push({
      key: "refund-asked",
      title: "Refund asked",
      by: buyer ? "by you" : "by the buyer",
      at: refund.requestedAt,
      text: POLICY[refund.policy] ?? "A refund was asked for.",
      tone: "done",
      icon: "refund",
    });
    const auto = refund.policy === "DENY" && !refund.processedAt;
    if (refund.status === "APPROVED" || refund.status === "PARTIAL_APPROVED") {
      const back = Number(refund.buyerRefundAmount);
      const kept = Number(refund.sellerFeeAmount);
      done.push({
        key: "refund-decided",
        title: refund.status === "APPROVED" ? "Refund approved" : "Part refund approved",
        by: "by an admin",
        at: refund.processedAt,
        text: buyer
          ? `${peso(back)} came back to your wallet.`
          : kept > 0
            ? `${peso(back)} went back to the buyer; ${peso(kept)} reached your wallet.`
            : `${peso(back)} went back to the buyer. The item is on sale again.`,
        tone: "done",
        icon: "success",
      });
    } else if (refund.status === "DENIED") {
      done.push({
        key: "refund-decided",
        title: "Refund denied",
        by: auto ? "automatically" : "by an admin",
        at: refund.processedAt ?? refund.requestedAt,
        text: "The sale stands.",
        tone: "critical",
        icon: "error",
      });
    }
  }

  for (const e of events) {
    if (e.event !== "ORDER_COMPLETED" && e.event !== "HOLD_EXPIRED_AUTO_COMPLETE") continue;
    const expired = e.event === "HOLD_EXPIRED_AUTO_COMPLETE";
    done.push({
      key: "complete",
      title: "Sale complete",
      by: expired || e.actor === "SYSTEM" ? "automatically" : "by an admin",
      at: e.createdAt,
      text: expired
        ? buyer
          ? "The pickup time ended, so the sale settled."
          : `The pickup time ended, so the sale settled. ${peso(split.base)} reached your wallet.`
        : buyer
          ? "The sale is settled."
          : `${peso(split.base)} reached your wallet.`,
      tone: "done",
      icon: "success",
    });
  }

  // Oldest first; a stable sort keeps the recorded order for equal times.
  done.sort((a, b) => new Date(a.at ?? 0).getTime() - new Date(b.at ?? 0).getTime());

  if (order.status === "CANCELLED") {
    done.push({ key: "cancelled", title: "Cancelled", text: "This order was cancelled.", tone: "done", icon: "cancelled" });
  } else if (order.status === "HELD" && order.holdEndsAt) {
    const late = new Date(order.holdEndsAt) <= now;
    done.push(
      late
        ? {
            key: "next",
            title: "Pickup time ended",
            at: order.holdEndsAt,
            text: "The sale settles automatically within a few minutes.",
            tone: "caution",
            icon: "warning",
          }
        : {
            key: "next",
            title: `Pick up before ${formatDeadline(order.holdEndsAt)}`,
            text: buyer ? `Enter your pickup code at the kiosk to open locker ${order.slotId}.` : `The buyer collects it from locker ${order.slotId}.`,
            tone: "next",
            icon: "hold",
          },
    );
  } else if (order.status === "REFUND_REQUESTED") {
    done.push({
      key: "next",
      title: "Waiting for an admin",
      text: buyer ? "Put the item back with your return code. An admin checks the photos and decides." : "An admin checks the return photos and decides.",
      tone: "next",
      icon: "hold",
    });
  }
  return done;
}

export interface OrderTimelineProps {
  order: ApiOrder;
  viewer?: TimelineViewer;
  now?: Date;
  className?: string;
  [data: `data-${string}`]: string | undefined;
}

export function OrderTimeline({ order, viewer = "buyer", now, className = "", ...data }: OrderTimelineProps) {
  const steps = timelineSteps(order, viewer, now);
  return (
    <section className={`timeline ${className}`} aria-label="Order history" data-timeline={order.id} data-viewer={viewer} {...data}>
      <ol className="timeline-list">
        {steps.map((s) => (
          <li key={s.key} className="timeline-step" data-step={s.key} data-tone={s.tone}>
            <span className="timeline-mark" aria-hidden>
              <Icon name={s.icon} size="sm" />
            </span>
            <div className="timeline-body">
              <p className="timeline-title">
                <strong data-step-title="">{s.title}</strong>
                {s.by && <span className="timeline-by"> {s.by}</span>}
              </p>
              {s.at && (
                <time className="timeline-at" dateTime={s.at} data-step-at={s.at}>
                  {formatDeadline(s.at)}
                </time>
              )}
              <p className="timeline-text" data-step-text="">
                {s.text}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function OrderTimelineSkeleton() {
  return (
    <div className="timeline" data-timeline="loading" aria-busy="true" aria-label="Loading the order history">
      <ol className="timeline-list">
        {[0, 1, 2].map((i) => (
          <li key={i} className="timeline-step" data-tone="next">
            <span className="timeline-mark" aria-hidden />
            <div className="timeline-body">
              <span className="timeline-bar" style={{ width: 140, height: 18 }} />
              <span className="timeline-bar" style={{ width: 110, height: 14 }} />
              <span className="timeline-bar" style={{ width: "80%", height: 16 }} />
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Reads GET /api/orders/:id for the signed-in account and draws its history. */
export function LiveOrderTimeline({ id }: { id: string }) {
  const { user } = useAuth();
  const [order, setOrder] = useState<ApiOrder>();
  const [error, setError] = useState<unknown>();
  const [retrying, setRetrying] = useState(false);

  const load = useCallback(async () => {
    try {
      setOrder((await ordersApi.getById(id)).order);
      setError(undefined);
    } catch (e) {
      setError(e);
    }
  }, [id]);
  useEffect(() => {
    void load();
  }, [load]);

  if (error) {
    return (
      <StateBlock
        variant={variantOf(error)}
        title="The order history did not load"
        reason={reasonOf(error)}
        action={{
          label: "Try again",
          busy: retrying,
          onClick: () => {
            setRetrying(true);
            void load().finally(() => setRetrying(false));
          },
        }}
        data-timeline="failed"
      />
    );
  }
  if (!order) return <OrderTimelineSkeleton />;
  return <OrderTimeline order={order} viewer={user?.id === order.sellerId ? "seller" : "buyer"} data-live-timeline="" />;
}
