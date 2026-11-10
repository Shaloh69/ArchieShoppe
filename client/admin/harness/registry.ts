import type { ComponentType } from "react";

import EventTimelineHarness from "./components/event-timeline";
import PhotoCompareHarness from "./components/photo-compare";
import RefundReviewHarness from "./pages/admin-refund-id";
import ListingReviewHarness from "./pages/admin-listing-id";

/**
 * Phase 5D §5D.1: the admin harness, one entry per element, component or theming item
 * (CLAUDE.md §1.2: "Components and elements are gated in isolation (a harness page per app
 * showing every variant and state) before any page uses them").
 *
 * Key: "<kind>/<item>" as in design/references/<kind>/<item>/, served at
 * /harness/<kind>/<item>. The component renders every variant and state of the item, and
 * sets data-harness-ready on its root once it has (the gate waits for it). Entries are
 * admin-only: nothing here is shared with the other apps (owner, 2026-10-30).
 */
export interface HarnessEntry {
  title: string;
  /** design/references/<kind>/<item>/ */
  reference: string;
  component: ComponentType;
}

export const HARNESS: Record<string, HarnessEntry> = {
  "components/event-timeline": {
    title: "Event timeline",
    reference: "design/references/components/event-timeline/",
    component: EventTimelineHarness,
  },
  "pages/admin-listing-id": {
    title: "Listing review (page view on frozen data)",
    reference: "design/references/pages/admin-listing-id/",
    component: ListingReviewHarness,
  },
  "pages/admin-refund-id": {
    title: "Return review (page view on frozen data)",
    reference: "design/references/pages/admin-refund-id/",
    component: RefundReviewHarness,
  },
  "components/photo-compare": {
    title: "Photo compare",
    reference: "design/references/components/photo-compare/",
    component: PhotoCompareHarness,
  },
};
