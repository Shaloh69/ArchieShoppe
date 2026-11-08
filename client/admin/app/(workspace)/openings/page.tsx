"use client";

// Reference: design/references/pages/admin-openings/
//
// NEW /openings (Phase 5E E4.4): admin's shell around the template-built locker openings page.

import { Suspense } from "react";

import { OpeningsAdmin } from "@/components/openings-admin/openings-admin";

export default function AdminOpeningsRoute() {
  return (
    <Suspense>
      <OpeningsAdmin />
    </Suspense>
  );
}
