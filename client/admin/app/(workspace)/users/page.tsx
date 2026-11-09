"use client";

// Reference: design/references/pages/admin-users/
//
// /users, rebuilt by the owner's request (Phase 5E E8.3, docs/decisions/admin-lockers-revamp.md): admin's shell around the
// template-built account list and panel (verify, role, deactivate / reactivate / delete with reasons). The previous page is in
// git history (before 2026-11-10).

import { Suspense } from "react";

import { UsersAdmin } from "@/components/users-admin/users-admin";

export default function AdminUsersRoute() {
  return (
    <Suspense>
      <UsersAdmin />
    </Suspense>
  );
}
