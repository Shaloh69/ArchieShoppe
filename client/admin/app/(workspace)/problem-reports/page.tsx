"use client";

// Reference: design/references/pages/admin-problem-reports/
//
// NEW /problem-reports (Phase 5E E11.16/E11.18): admin's shell around the template-built problem-reports queue. /reports is the
// existing analytics page and is not touched.

import { Suspense } from "react";

import { ProblemReportsAdmin } from "@/components/problem-reports-admin/problem-reports-admin";

export default function AdminProblemReportsRoute() {
  return (
    <Suspense>
      <ProblemReportsAdmin />
    </Suspense>
  );
}
