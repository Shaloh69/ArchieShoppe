"use client";

// Reference: design/references/components/event-timeline/
//
// Harness for the admin's refund history (components/order-timeline's look, the admin's wording): waiting for the return
// (deadline faded), returned with and without a photo (waiting for a decision), approved, part refunded, denied by an admin
// with the reason, closed automatically (not returned in time) and the sale settled, an unknown event, loading.

import { useEffect, useState, type ReactNode } from "react";

import { EventTimeline, EventTimelineSkeleton, refundSteps } from "@/components/event-timeline/event-timeline";
import type { RefundReview } from "@/lib/api-client";

type R = Pick<RefundReview, "refund" | "order" | "events" | "returned">;

const BASE: R = {
  refund: {
    id: "frame-refund",
    status: "REQUESTED",
    policy: "FULL",
    amount: "472.50",
    buyerRefundAmount: "472.50",
    sellerFeeAmount: "0.00",
    adminNotes: null,
    requestedAt: "2026-11-04T08:00:00.000Z",
    processedAt: null,
    returnDeadline: "2026-11-05T08:00:00.000Z",
    windowHours: 24,
  },
  order: { id: "frame-order", status: "REFUND_REQUESTED", slotId: "S-03", amount: "472.50", createdAt: "2026-11-04T06:00:00.000Z" },
  events: [{ event: "ORDER_CREATED", actor: "frame-buyer", at: "2026-11-04T06:00:00.000Z" }],
  returned: null,
};

const RETURNED_AT = "2026-11-04T15:20:00.000Z";
const withReturn = (photo: boolean): R => ({
  ...BASE,
  refund: { ...BASE.refund, status: "PROCESSING" },
  events: [...BASE.events, { event: "ITEM_RETURNED", actor: "KIOSK", at: RETURNED_AT }],
  returned: { at: RETURNED_AT, actor: "KIOSK", photo, captureId: photo ? "cap-1" : null },
});
const decided = (status: string, extra: Partial<R["refund"]> = {}, events: R["events"] = withReturn(true).events): R => ({
  ...withReturn(true),
  refund: { ...BASE.refund, status, processedAt: "2026-11-04T17:05:00.000Z", ...extra },
  events,
});

const FRAMES: [string, string, R | null][] = [
  ["waiting", "Waiting for the return", BASE],
  ["returned-photo", "Returned with a photo", withReturn(true)],
  ["returned-no-photo", "Returned without a photo", withReturn(false)],
  ["approved", "Approved", decided("APPROVED")],
  ["partial", "Part refunded", decided("PARTIAL_APPROVED", { policy: "PARTIAL", buyerRefundAmount: "354.38", sellerFeeAmount: "118.12" })],
  [
    "denied",
    "Denied by an admin",
    decided("DENIED", { adminNotes: "A different calculator came back" }, [
      ...withReturn(true).events,
      { event: "ORDER_COMPLETED", actor: "frame-admin", at: "2026-11-04T17:05:01.000Z" },
    ]),
  ],
  [
    "expired",
    "Not returned in time",
    {
      ...BASE,
      refund: { ...BASE.refund, status: "DENIED", adminNotes: "Not returned in time", processedAt: "2026-11-05T08:05:00.000Z" },
      events: [
        ...BASE.events,
        { event: "RETURN_EXPIRED", actor: "SYSTEM", at: "2026-11-05T08:05:00.000Z" },
        { event: "ORDER_COMPLETED", actor: "SYSTEM", at: "2026-11-05T08:05:01.000Z" },
      ],
    },
  ],
  ["unknown", "An unknown event", { ...BASE, events: [...BASE.events, { event: "LOCKER_REOPENED", actor: "frame-admin", at: "2026-11-04T09:00:00.000Z" }] }],
  ["loading", "Loading", null],
];

function Frame({ name, label, children }: { name: string; label: string; children: ReactNode }) {
  return (
    <section data-frame={name} className="grid content-start gap-sp-3 rounded-card bg-paper-1 p-sp-4 shadow-raised">
      <h2 className="type-caption font-semibold uppercase tracking-wide text-paper-11">{label}</h2>
      {children}
    </section>
  );
}

export default function EventTimelineHarness() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return (
    <main className="min-h-screen bg-paper-2 p-sp-4 font-[family-name:var(--font-text)] text-paper-12 md:p-sp-6" data-harness-ready={ready ? "" : undefined}>
      <h1 className="type-title-3 mb-sp-5 font-[family-name:var(--font-title)]">components/event-timeline</h1>
      <div className="grid gap-sp-5 md:grid-cols-2 xl:grid-cols-3">
        {FRAMES.map(([name, label, r]) => (
          <Frame key={name} name={name} label={label}>
            {r ? <EventTimeline steps={refundSteps(r)} /> : <EventTimelineSkeleton />}
          </Frame>
        ))}
      </div>
    </main>
  );
}
