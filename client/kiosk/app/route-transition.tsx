"use client";

// Reference: design/references/motion/screen-transitions/
// Phase 5D: every kiosk screen moves through the gated ScreenTransition (forward, back, reset, top; enter-only, nothing
// under reduced motion or QA mode), replacing Phase 5B's PageTransition + FrozenRoute. This adapter only bridges
// usePathname(): the component and its route map live in components/screen-transition/.

import { usePathname } from "next/navigation";

import { ScreenTransition } from "@/components/screen-transition/screen-transition";

export function RouteTransition({ children }: { children: React.ReactNode }) {
  return <ScreenTransition route={usePathname()}>{children}</ScreenTransition>;
}
