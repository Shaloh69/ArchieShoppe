import type { NavItem } from "@/components/unithrift/shell-nav";

export const adminNav: NavItem[] = [
  {
    label: "Overview",
    shortLabel: "Overview",
    href: "/overview",
    group: "operations",
  },
  // Owner request 2026-10-26: money on hand, owed, held, refunded, earned. Second in the
  // list because money now moves only by admin action, so this is what an admin checks first.
  {
    label: "Money",
    shortLabel: "Money",
    href: "/money",
    group: "operations",
  },
  {
    label: "Transactions",
    shortLabel: "Trans",
    href: "/transactions",
    group: "operations",
  },
  {
    label: "Refunds",
    shortLabel: "Refunds",
    href: "/refunds",
    group: "operations",
  },
  // Manual top-ups (PAYMENT_MODE=MANUAL): the only way money enters a wallet while PayMongo
  // is off, so it sits next to Cashouts, the queue for money leaving one.
  {
    label: "Top-ups",
    shortLabel: "Top-ups",
    href: "/top-ups",
    group: "operations",
  },
  {
    label: "Cashouts",
    shortLabel: "Cashouts",
    href: "/cashouts",
    group: "operations",
  },
  {
    label: "Lockers",
    shortLabel: "Lockers",
    href: "/lockers",
    group: "operations",
  },
  {
    label: "Monitor",
    shortLabel: "Monitor",
    href: "/monitor",
    group: "operations",
  },
  {
    label: "Kiosk Ads",
    shortLabel: "Kiosk Ads",
    href: "/kiosk-ads",
    group: "operations",
  },
  {
    label: "Listings",
    shortLabel: "Listings",
    href: "/listings",
    group: "operations",
  },
  { label: "Users", shortLabel: "Users", href: "/users", group: "operations" },
  {
    label: "Reports",
    shortLabel: "Reports",
    href: "/reports",
    group: "operations",
  },
  // Analytics — the three new pages from ADMIN-METRICS.md §3. Their own group rather than
  // more entries under Operations: these are for understanding the system, not running it,
  // and burying them in a ten-item Operations list would hide them.
  {
    label: "Order funnel",
    shortLabel: "Orders",
    href: "/analytics/orders",
    group: "analytics",
  },
  {
    label: "Verification",
    shortLabel: "Verify",
    href: "/analytics/verification",
    group: "analytics",
  },
  {
    label: "Inventory",
    shortLabel: "Stock",
    href: "/analytics/inventory",
    group: "analytics",
  },

  { label: "Audit", shortLabel: "Audit", href: "/audit", group: "governance" },
  {
    label: "Settings",
    shortLabel: "Settings",
    href: "/settings",
    group: "governance",
  },

  // Phase 5E (E1-E7): the marketplace pages, each built from the one template. Their own group, last, so the groups above keep
  // their place (E8.1: no existing admin baseline moves).
  { label: "Payment proofs", shortLabel: "Proofs", href: "/payment-proofs", group: "marketplace" },
  { label: "Penalties", shortLabel: "Penalties", href: "/penalties", group: "marketplace" },
  { label: "Locker rentals", shortLabel: "Rentals", href: "/subscriptions", group: "marketplace" },
  { label: "Locker openings", shortLabel: "Openings", href: "/openings", group: "marketplace" },
  { label: "Stock reports", shortLabel: "Stock", href: "/stock", group: "marketplace" },
  { label: "Chat reports", shortLabel: "Chat", href: "/chat-moderation", group: "marketplace" },
  { label: "Problem reports", shortLabel: "Problems", href: "/problem-reports", group: "marketplace" },
  // Phase 5E E11.7a: every order.
  { label: "Orders", shortLabel: "Orders", href: "/orders", group: "marketplace" },
  // Owner 2026-11-18 ("I still cant see the ID Images"): the student-ID queue was reachable only from the overview tile, and the
  // sidebar's "Verification" (analytics, the camera checks) has no ID photos. Last in the group, so no other entry moves.
  { label: "Student IDs", shortLabel: "IDs", href: "/verification", group: "marketplace" },
];
