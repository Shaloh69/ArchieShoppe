"use client";

// Reference: design/references/pages/admin-subscriptions/
//
// NEW /subscriptions (Phase 5E E2.4): admin's shell around the template-built rentals page.

import { Suspense } from "react";

import { SubscriptionsAdmin } from "@/components/subscriptions-admin/subscriptions-admin";

export default function AdminSubscriptionsRoute() {
  return (
    <Suspense>
      <SubscriptionsAdmin />
    </Suspense>
  );
}
