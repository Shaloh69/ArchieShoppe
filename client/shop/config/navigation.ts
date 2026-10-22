import type { RouteMotionMap } from "@unithrift/design-system/react";

export const shopNav = [
  { label: "Browse",   href: "/browse",   icon: "grid"    },
  { label: "Sell",     href: "/sell",     icon: "plus"    },
  { label: "History",  href: "/history",  icon: "clock"   },
  { label: "Wallet",   href: "/wallet",   icon: "wallet"  },
  { label: "Listings", href: "/listings", icon: "list"    },
  { label: "Profile",  href: "/profile",  icon: "person"  },
];

/**
 * Phase 5B §5B.6: every tab above is a top-level destination (level 0, a fade-through).
 * The two drill-downs slide forward from the page that links to them, and back again.
 */
export const shopRouteMotion: RouteMotionMap = {
  routes: [
    { prefix: "/item", level: 1, parent: "/browse" },
    { prefix: "/refunds", level: 1, parent: "/history" },
  ],
};
