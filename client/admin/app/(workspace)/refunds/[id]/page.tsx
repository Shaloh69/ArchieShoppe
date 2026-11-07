"use client";

// Reference: design/references/pages/admin-refund-id/
//
// NEW /refunds/[id] (Phase 5E E1.3): the Return review. Admin's shell (sidebar, top bar) around a page built from the
// template; the page itself is components/refund-review.

import { use } from "react";

import { RefundReviewPage } from "@/components/refund-review/refund-review";

export default function AdminRefundReviewRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <RefundReviewPage id={id} />;
}
