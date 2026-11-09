"use client";

// Reference: design/references/pages/admin-lockers/
//
// /lockers, rebuilt by the owner's request (Phase 5E E8.2, docs/decisions/admin-lockers-revamp.md): admin's shell around the
// template-built locker bank, panel, camera test and camera settings. The previous page is in git history (before 2026-11-10).

import { Suspense } from "react";

import { LockersAdmin } from "@/components/lockers-admin/lockers-admin";

export default function AdminLockersRoute() {
  return (
    <Suspense>
      <LockersAdmin />
    </Suspense>
  );
}
