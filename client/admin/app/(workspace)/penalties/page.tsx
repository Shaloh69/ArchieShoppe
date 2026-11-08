"use client";

// Reference: design/references/pages/admin-penalties/
//
// NEW /penalties (Phase 5E E3.4): admin's shell around the template-built penalties page.

import { Suspense } from "react";

import { PenaltiesAdmin } from "@/components/penalties-admin/penalties-admin";

export default function AdminPenaltiesRoute() {
  return (
    <Suspense>
      <PenaltiesAdmin />
    </Suspense>
  );
}
