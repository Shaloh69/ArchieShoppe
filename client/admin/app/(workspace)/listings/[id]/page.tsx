"use client";

// Reference: design/references/pages/admin-listing-id/
//
// NEW /listings/[id] (Phase 5E E11.4): the listing review. Admin's shell (sidebar, top bar) around a page built from the
// template; the page itself is components/listing-review.

import { use } from "react";

import { ListingReviewPage } from "@/components/listing-review/listing-review";

export default function AdminListingReviewRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <ListingReviewPage id={id} />;
}
