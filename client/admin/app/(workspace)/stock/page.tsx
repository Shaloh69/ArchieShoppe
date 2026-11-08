"use client";

// Reference: design/references/pages/admin-stock/
//
// NEW /stock (Phase 5E E5.4): admin's shell around the template-built stock reports page.

import { Suspense } from "react";

import { StockAdmin } from "@/components/stock-admin/stock-admin";

export default function AdminStockRoute() {
  return (
    <Suspense>
      <StockAdmin />
    </Suspense>
  );
}
