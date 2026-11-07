"use client";

// Reference: design/references/components/event-timeline/
//
// A refund's history for the admin, drawn with the gated components/order-timeline look (its order-timeline.css, ported):
// a vertical line with a mark per step, a bold title with who did it, the date and time, one sentence, the step still to come
// faded (Dtail Tracking History and MOJ Timeline, the order-timeline references). Only the wording is the admin's. Every step
// comes from GET /api/refunds/:id/review: the order's events, the refund's times and its return deadline.

import { Icon } from "@/components/icon/icon";
import type { IconName } from "@/components/icon/map";
import { formatPeso } from "@/components/price/price";
import type { RefundReview } from "@/lib/api-client";

import "./order-timeline.css";

export type StepTone = "done" | "next" | "caution" | "critical";

export interface EventStep {
  key: string;
  title: string;
  by?: string;
  at?: string;
  text: string;
  tone: StepTone;
  icon: IconName;
}

const WHEN = new Intl.DateTimeFormat("en-PH", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Manila",
});

export function formatWhen(iso: string) {
  const p = Object.fromEntries(WHEN.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return `${p.weekday} ${p.day} ${p.month}, ${p.hour}:${p.minute} ${String(p.dayPeriod).toUpperCase()}`;
}

const POLICY: Record<string, string> = {
  FULL: "Asked within 12 hours of buying: everything the buyer paid comes back if approved.",
  PARTIAL: "Asked 12 to 24 hours after buying: 75% comes back if approved, the seller keeps 25%.",
  DENY: "Asked more than 24 hours after buying: no refund is due.",
};

const sentence = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ");

/** The steps of a refund, oldest first, then the one still to come. */
export function refundSteps(r: Pick<RefundReview, "refund" | "order" | "events" | "returned">): EventStep[] {
  const steps: EventStep[] = [];
  const peso = (v: string | number) => formatPeso(Number(v));
  const expired = r.refund.status === "DENIED" && r.refund.adminNotes === "Not returned in time";

  for (const e of r.events) {
    if (e.event === "ORDER_CREATED") {
      steps.push({ key: "paid", title: "Paid", by: "by the buyer", at: e.at, text: `The buyer paid ${peso(r.order.amount)} from their wallet.`, tone: "done", icon: "wallet" });
    } else if (e.event === "ITEM_RETURNED") {
      steps.push({
        key: "returned",
        title: "Returned at the kiosk",
        by: "by the buyer",
        at: e.at,
        text: r.returned?.photo ? "The item went back into its locker and was photographed." : "The item went back into its locker without a photo.",
        tone: "done",
        icon: "locker",
      });
    } else if (e.event === "RETURN_EXPIRED") {
      steps.push({ key: "expired", title: "Return window closed", by: "automatically", at: e.at, text: "The item was not returned in time, so the sale stood.", tone: "caution", icon: "hold" });
    } else if (e.event === "ORDER_COMPLETED" || e.event === "HOLD_EXPIRED_AUTO_COMPLETE") {
      steps.push({ key: `settled-${e.at}`, title: "Sale settled", by: e.actor === "SYSTEM" ? "automatically" : "by an admin", at: e.at, text: "The seller was paid their share.", tone: "done", icon: "success" });
    } else {
      steps.push({ key: `${e.event}-${e.at}`, title: sentence(e.event), at: e.at, text: "Recorded on the order.", tone: "done", icon: "info" });
    }
  }

  steps.push({ key: "asked", title: "Refund asked", by: "by the buyer", at: r.refund.requestedAt, text: POLICY[r.refund.policy] ?? "", tone: "done", icon: "refund" });

  const s = r.refund.status;
  if (r.refund.processedAt && !expired && s !== "REQUESTED" && s !== "PROCESSING") {
    const note = r.refund.adminNotes ? ` Reason: ${r.refund.adminNotes}` : "";
    if (s === "DENIED") {
      steps.push({ key: "decided", title: "Refund denied", by: "by an admin", at: r.refund.processedAt, text: `The buyer gets nothing back.${note}`, tone: "critical", icon: "error" });
    } else {
      steps.push({
        key: "decided",
        title: s === "APPROVED" ? "Refund approved" : "Part refunded",
        by: "by an admin",
        at: r.refund.processedAt,
        text: `${peso(r.refund.buyerRefundAmount)} went back to the buyer's wallet.${note}`,
        tone: "done",
        icon: "success",
      });
    }
  }

  steps.sort((a, b) => new Date(a.at ?? 0).getTime() - new Date(b.at ?? 0).getTime());

  if (s === "REQUESTED") {
    steps.push({ key: "due", title: `Return due by ${formatWhen(r.refund.returnDeadline)}`, text: "If it is not back in its locker by then, the refund closes and the sale stands.", tone: "next", icon: "hold" });
  } else if (s === "PROCESSING") {
    steps.push({ key: "decide", title: "Waiting for a decision", text: "The item is back. Compare the photos, then approve or deny.", tone: "next", icon: "in-progress" });
  }
  return steps;
}

export interface EventTimelineProps {
  steps: EventStep[];
  label?: string;
  className?: string;
  [data: `data-${string}`]: string | undefined;
}

export function EventTimeline({ steps, label = "History", className = "", ...data }: EventTimelineProps) {
  return (
    <section className={`timeline ${className}`} aria-label={label} data-event-timeline="" {...data}>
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
                  {formatWhen(s.at)}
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

export function EventTimelineSkeleton() {
  return (
    <div className="timeline" data-event-timeline="loading" aria-busy="true" aria-label="Loading the history">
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
