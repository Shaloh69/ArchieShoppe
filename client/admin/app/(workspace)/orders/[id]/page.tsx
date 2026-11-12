"use client";

// Reference: design/references/pages/admin-order-id/
//
// NEW /orders/[id] (Phase 5E E11.7b): admin's shell around components/order-detail-admin.

import { use } from "react";

import { OrderDetailAdmin } from "@/components/order-detail-admin/order-detail-admin";

export default function AdminOrderDetailRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <OrderDetailAdmin id={id} />;
}
