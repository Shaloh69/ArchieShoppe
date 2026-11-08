"use client";

// Reference: design/references/pages/admin-payment-proofs/
//
// NEW /payment-proofs (Phase 5E E6.3): admin's shell around the template-built GCash proofs page.

import { Suspense } from "react";

import { ProofsAdmin } from "@/components/proofs-admin/proofs-admin";

export default function AdminPaymentProofsRoute() {
  return (
    <Suspense>
      <ProofsAdmin />
    </Suspense>
  );
}
