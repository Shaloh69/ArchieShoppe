"use client";

// Reference: design/references/pages/admin-listing-id/
//
// The listing review's view on frozen data (the photos are the harness's local files), for the gate's evidence capture
// (review/current-<vp>.png). The real route /listings/[id] is covered state by state by the visual spec on frozen API responses
// and end to end by the works spec; this only renders ListingReviewView without the admin shell.

import { useEffect, useState } from "react";

import { ListingReviewView } from "@/components/listing-review/listing-review";
import type { ListingReview } from "@/lib/api-client";

export const FROZEN_LISTING: ListingReview = {
  item: {
    id: "frame-listing",
    title: "Casio fx-991ES Plus calculator",
    category: "Tech",
    condition: "GOOD",
    price: "450.00",
    description: "Used for one semester of Engineering Math. All keys work; the solar panel still charges in a dim room. Comes with its slide cover.",
    imageUrl: "/harness/imagery/calculator-9x16.jpg",
    imageUrls: ["/harness/imagery/calculator-9x16.jpg", "/harness/imagery/jacket-3x4.jpg", "/harness/imagery/mug-white-1x1.jpg"],
    videoUrl: "/harness/imagery/turning-item.webm",
    sellerId: "frame-seller",
    status: "DRAFT",
    slotId: "S-03",
    slot: { slotId: "S-03", status: "EMPTY" },
    subscriptionPlan: { id: "p", name: "Two weeks", durationDays: 14, price: "60.00" } as never,
    subscriptionEndsAt: "2026-11-18T02:00:00.000Z",
    stock: null,
    savedCount: 4,
    removedReason: null,
    removedAt: null,
    orders: [],
    createdAt: "2026-11-04T02:00:00.000Z",
    updatedAt: "2026-11-04T02:00:00.000Z",
  },
  seller: {
    id: "frame-seller",
    fullName: "Juan Dela Cruz",
    email: "juan@demo.uclm.edu.ph",
    createdAt: "2026-09-01T02:00:00.000Z",
    isVerified: true,
    deactivatedAt: null,
    rating: 4.7,
    reviewCount: 6,
    listings: { DRAFT: 1, ACTIVE: 2, SOLD: 5 },
    openPenalties: 0,
  },
  dropOff: { id: "cap-drop", url: "/harness/photo-compare/dropoff-4x3.jpg", createdAt: "2026-11-04T03:10:00.000Z", classification: null },
  history: [
    { action: "ITEM_CREATED", at: "2026-11-04T02:00:00.000Z", actorId: "frame-seller", metadata: { slotId: "S-03" } },
    { action: "ITEM_EDITED", at: "2026-11-04T02:30:00.000Z", actorId: "frame-seller", metadata: { price: { from: 500, to: 450 } } },
  ],
};

export default function ListingReviewHarness() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return (
    <main className="min-h-screen bg-paper-2 p-sp-4 md:p-sp-6" data-harness-ready={ready ? "" : undefined}>
      <ListingReviewView review={FROZEN_LISTING} onDecided={async () => {}} />
    </main>
  );
}
