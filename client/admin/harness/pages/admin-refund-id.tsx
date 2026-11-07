"use client";

// Reference: design/references/pages/admin-refund-id/
//
// The Return review's view on frozen data (the photos are the harness's local files), for the gate's evidence capture
// (review/current-<vp>.png). The real route /refunds/[id] is covered state by state by the visual spec on frozen API responses
// and end to end by the works spec; this only renders RefundReviewView without the admin shell.

import { useEffect, useState } from "react";

import { RefundReviewView } from "@/components/refund-review/refund-review";
import type { RefundReview } from "@/lib/api-client";

const REVIEW: RefundReview = {
  refund: {
    id: "frame-refund",
    status: "PROCESSING",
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
  item: { id: "frame-item", title: "Casio fx-991ES Plus calculator", imageUrl: null, price: "450.00", condition: "GOOD" },
  buyer: { id: "frame-buyer", fullName: "Maria Santos", email: "maria@demo.uclm.edu.ph" },
  seller: { id: "frame-seller", fullName: "Juan Dela Cruz", email: "juan@demo.uclm.edu.ph" },
  dropOffPhoto: { id: "cap-drop", url: "/harness/photo-compare/dropoff-4x3.jpg", createdAt: "2026-11-04T02:10:00.000Z" },
  returnPhotos: [
    {
      id: "cap-ret",
      url: "/harness/photo-compare/other-4x3.jpg",
      createdAt: "2026-11-04T15:20:00.000Z",
      comparison: { decision: "REJECTED", confidence: 23.8, message: "Items do not match" },
    },
  ],
  comparison: { decision: "REJECTED", confidence: 23.8, message: "Items do not match" },
  returned: { at: "2026-11-04T15:20:00.000Z", actor: "KIOSK", photo: true, captureId: "cap-ret" },
  events: [
    { event: "ORDER_CREATED", actor: "frame-buyer", at: "2026-11-04T06:00:00.000Z" },
    { event: "ITEM_RETURNED", actor: "KIOSK", at: "2026-11-04T15:20:00.000Z" },
  ],
  opening: null,
};

export default function RefundReviewHarness() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return (
    <main className="min-h-screen bg-paper-2 p-sp-4 md:p-sp-6" data-harness-ready={ready ? "" : undefined}>
      <RefundReviewView review={REVIEW} onDecided={async () => {}} />
    </main>
  );
}
