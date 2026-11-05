"use client";

// Reference: design/references/motion/page-transitions/
//
// Motion only where the place changes. Between top-level destinations the new page fades through (ref-01: a fade with a
// slight scale, 210 ms after a 60 ms hold); into a child it arrives from slightly smaller, back to the parent from
// slightly larger (ref-02, shared z-axis, 240 ms); the direction comes from the route depth. A search-only change
// (filters, sort, tabs) does not move or re-mount the page. Every route change scrolls to the top and puts focus on the
// new page's heading. Nothing moves under reduced motion. App Router replaces the old page at once, so only the enter
// is drawn. Styles in page-transition.css.

import { useLayoutEffect, useRef, type ReactNode } from "react";

import "./page-transition.css";

export type TransitionKind = "none" | "fade-through" | "forward" | "back";

const depth = (path: string) => path.split("/").filter(Boolean).length;
const pathOf = (route: string) => route.split(/[?#]/)[0] || "/";

/** Which transition a move from `prev` to `next` gets (routes as path + search). */
export function transitionFor(prev: string | null, next: string): TransitionKind {
  if (prev === null) return "none";
  const a = pathOf(prev);
  const b = pathOf(next);
  if (a === b) return "none";
  const da = depth(a);
  const db = depth(b);
  if (db > da) return "forward";
  if (db < da) return "back";
  return "fade-through";
}

function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export interface PageTransitionProps {
  /** The current route, path + search (in the layout: usePathname() + useSearchParams()). */
  route: string;
  children: ReactNode;
  className?: string;
}

export function PageTransition({ route, children, className = "" }: PageTransitionProps) {
  const path = pathOf(route);
  const last = useRef<{ path: string; route: string } | null>(null);
  const kindFor = useRef<{ path: string; kind: TransitionKind }>({ path, kind: "none" });

  // Decided once per path, during render, from the path drawn before it.
  if (kindFor.current.path !== path || last.current === null) {
    const kind = reducedMotion() ? "none" : transitionFor(last.current?.route ?? null, route);
    kindFor.current = { path, kind: last.current === null ? "none" : kind };
  }
  const kind = kindFor.current.kind;
  const root = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const first = last.current === null;
    const moved = !first && last.current!.path !== path;
    last.current = { path, route };
    if (!moved) return;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
    const heading = root.current?.querySelector<HTMLElement>("h1, [data-page-heading]");
    if (heading) {
      if (!heading.hasAttribute("tabindex")) heading.setAttribute("tabindex", "-1");
      heading.focus({ preventScroll: true });
    }
  }, [path, route]);

  return (
    <div ref={root} className={`page-transition ${className}`} data-transition-root="">
      <div key={path} className="page-transition-page" data-transition={kind} data-transition-path={path}>
        {children}
      </div>
    </div>
  );
}
