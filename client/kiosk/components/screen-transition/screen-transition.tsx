"use client";

// Reference: design/references/motion/screen-transitions/ (Material shared x-axis: forward arrives from the right, back from
// the left, the old screen gone before the new one is fully in; Material fade through: an unrelated destination fades in
// from slightly smaller after a short hold; the Yu-Hsin kiosk flow: only the screen's content moves, the frame stays still).
//
// The kiosk's two flows are linear wizards, so a move is classified by the route map (step level and parent), not URL depth:
// forward, back, reset (back to /welcome, a session ending) or top. App Router swaps the screen at once, so only the enter is
// drawn; the old screen is already gone, as the shared axis's outgoing fade is. Nothing moves under reduced motion or in QA
// mode. Every move focuses the new screen's heading (a kiosk has no address bar; the heading is where a screen reader starts).

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { resolveRouteMotion, type RouteMotionMap } from "@unithrift/design-system/react";

import "./screen-transition.css";

export type ScreenMotion = "none" | "forward" | "back" | "reset" | "top";

/** Levels come from the real push/replace calls in app/buy/** and app/sell/** (Phase 5B §5B.6, kept). */
export const KIOSK_ROUTE_MAP: RouteMotionMap = {
  home: "/welcome",
  routes: [
    { prefix: "/welcome", level: 0 },
    { prefix: "/help", level: 1 },
    { prefix: "/buy", level: 1 },
    { prefix: "/buy/login", level: 2, parent: "/buy" },
    { prefix: "/buy/orders", level: 3, parent: "/buy/login" },
    { prefix: "/buy/browse", level: 3 },
    { prefix: "/buy/item", level: 4, parent: "/buy/browse" },
    { prefix: "/buy/confirm", level: 5 },
    { prefix: "/buy/success", level: 6 },
    { prefix: "/sell/code", level: 1 },
    { prefix: "/sell/listings", level: 2 },
    { prefix: "/sell/slot", level: 2 },
    { prefix: "/sell/place", level: 3 },
    { prefix: "/return", level: 1 },
  ],
};

const pathOf = (route: string) => route.split(/[?#]/)[0] || "/";

/** Which motion a move from `prev` to `next` gets; `popped` when the browser's own back fired. */
export function screenMotionFor(prev: string | null, next: string, map: RouteMotionMap = KIOSK_ROUTE_MAP, popped = false): ScreenMotion {
  if (prev === null) return "none";
  const a = pathOf(prev);
  const b = pathOf(next);
  if (a === b) return "none";
  return resolveRouteMotion(a, b, map, popped);
}

function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export interface ScreenTransitionProps {
  /** The current route (in the layout: usePathname()). */
  route: string;
  children: ReactNode;
  map?: RouteMotionMap;
}

export function ScreenTransition({ route, children, map = KIOSK_ROUTE_MAP }: ScreenTransitionProps) {
  const path = pathOf(route);
  const last = useRef<string | null>(null);
  const popped = useRef<string | null>(null);
  const decided = useRef<{ path: string; kind: ScreenMotion }>({ path, kind: "none" });
  const root = useRef<HTMLDivElement>(null);

  // Decided once per path, during render, from the path drawn before it.
  if (decided.current.path !== path) {
    const kind = reducedMotion() ? "none" : screenMotionFor(last.current, path, map, popped.current === path);
    decided.current = { path, kind };
  }
  const kind = decided.current.kind;

  useLayoutEffect(() => {
    const onPop = () => {
      popped.current = window.location.pathname;
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useLayoutEffect(() => {
    const moved = last.current !== null && last.current !== path;
    last.current = path;
    popped.current = null;
    if (!moved) return;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
    const heading = root.current?.querySelector<HTMLElement>("h1, [data-page-heading]");
    if (heading) {
      if (!heading.hasAttribute("tabindex")) heading.setAttribute("tabindex", "-1");
      heading.focus({ preventScroll: true });
    }
  }, [path]);

  return (
    <div ref={root} className="screen-transition" data-screen-root="">
      <div key={path} className="screen-transition-screen" data-screen-motion={kind} data-screen-path={path}>
        {children}
      </div>
    </div>
  );
}
