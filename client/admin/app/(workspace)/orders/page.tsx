"use client";

// Reference: design/references/pages/admin-orders/
//
// NEW /orders (Phase 5E E11.7a): admin's shell around the template-built orders page.

import { Suspense } from "react";

import { OrdersAdmin } from "@/components/orders-admin/orders-admin";

export default function AdminOrdersRoute() {
  return (
    <Suspense>
      <OrdersAdmin />
    </Suspense>
  );
}
