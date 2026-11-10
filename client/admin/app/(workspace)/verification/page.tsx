"use client";

// Reference: design/references/pages/admin-verification/
//
// NEW /verification (Phase 5E E11.5): admin's shell around the template-built student-ID queue.

import { Suspense } from "react";

import { VerificationAdmin } from "@/components/verification-admin/verification-admin";

export default function AdminVerificationRoute() {
  return (
    <Suspense>
      <VerificationAdmin />
    </Suspense>
  );
}
