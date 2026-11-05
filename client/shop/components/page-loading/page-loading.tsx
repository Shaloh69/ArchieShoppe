"use client";

// Reference: design/references/loading/page-loading/
//
// Two waits, two parts. RouteProgress: a 3 px marigold bar on the top edge while the next route is on its way (ref-01:
// sweeps while we cannot know how long, completes on arrival, goes), shown only after 150 ms so a fast move never
// flashes, trickling toward 80 %, then 100 % and a 200 ms fade. PageLoading: the content's own wait, said in the
// content in the page's words (ref-02: "Getting your files"), role=status, shown after 250 ms, replaced at once.
// No spinner over the page being left, no progress number. Styles in page-loading.css.

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import "./page-loading.css";

export type RouteProgressPhase = "idle" | "pending" | "waiting" | "arriving";

export const ROUTE_PROGRESS_DELAY_MS = 150;
const ARRIVE_MS = 200;
const GIVE_UP_MS = 15_000;

function isRouteLink(e: MouseEvent): string | null {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
  const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
  if (!a || a.target && a.target !== "_self" || a.hasAttribute("download")) return null;
  const to = new URL(a.href, window.location.href);
  if (to.origin !== window.location.origin) return null;
  const here = window.location;
  if (to.pathname === here.pathname && to.search === here.search) return null; // same page or only a #hash
  return to.pathname + to.search;
}

function RouteProgressInner({ top = 0 }: { top?: number }) {
  const pathname = usePathname();
  const search = useSearchParams();
  const [phase, setPhase] = useState<RouteProgressPhase>("idle");
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const timers = useRef<number[]>([]);
  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  const start = useCallback(() => {
    clear();
    setPhase("pending");
    timers.current.push(window.setTimeout(() => setPhase((p) => (p === "pending" ? "waiting" : p)), ROUTE_PROGRESS_DELAY_MS));
    timers.current.push(window.setTimeout(() => setPhase("idle"), GIVE_UP_MS));
  }, []);

  const url = `${pathname}?${search?.toString() ?? ""}`;
  const rendered = useRef(url);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (isRouteLink(e)) start();
    };
    // Back / forward: the router often draws a cached route before this listener runs. Start only if the URL the
    // router renders is still not the one the browser moved to (found by the works spec: the bar stuck after Back).
    const onPop = () => {
      const now = `${window.location.pathname}?${new URLSearchParams(window.location.search).toString()}`;
      if (now !== rendered.current) start();
    };
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPop);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPop);
    };
  }, [start]);

  // The route arrived: the URL the router renders changed.
  const first = useRef(true);
  useEffect(() => {
    rendered.current = url;
    if (first.current) {
      first.current = false;
      return;
    }
    const p = phaseRef.current;
    if (p === "idle") return;
    clear();
    if (p === "pending") return setPhase("idle"); // arrived before the bar was due: never drawn
    setPhase("arriving");
    timers.current.push(window.setTimeout(() => setPhase("idle"), ARRIVE_MS));
  }, [url]);

  useEffect(() => clear, []);

  if (phase === "idle" || phase === "pending") return <span hidden data-route-progress={phase} />;
  return (
    <div className="route-progress" data-route-progress={phase} style={{ top }} role="progressbar" aria-label="Loading the next page" aria-busy={phase === "waiting"}>
      <span className="route-progress-bar" />
    </div>
  );
}

/** The route bar. Mount once, at the top of the layout; `top` puts it on the top bar's bottom edge. */
export function RouteProgress({ top }: { top?: number }) {
  return (
    <Suspense fallback={null}>
      <RouteProgressInner top={top} />
    </Suspense>
  );
}

export interface PageLoadingProps {
  /** What is loading, in the page's words: "Loading your orders". */
  label: string;
  sub?: ReactNode;
  /** Shown only after this long, so a fast answer never shows it. */
  delay?: number;
  /** The skeleton (loading/skeletons) that sits under the label, when the page has one. */
  children?: ReactNode;
  className?: string;
}

export function PageLoading({ label, sub, delay = 250, children, className = "" }: PageLoadingProps) {
  const [shown, setShown] = useState(delay <= 0);
  useEffect(() => {
    if (delay <= 0) return;
    const t = window.setTimeout(() => setShown(true), delay);
    return () => window.clearTimeout(t);
  }, [delay]);
  return (
    <div className={`page-loading ${className}`} role="status" aria-busy="true" aria-live="polite" data-page-loading={shown ? "shown" : "waiting"}>
      {shown && (
        <>
          <p className="type-body text-paper-11">
            {label}
            <span aria-hidden>…</span>
          </p>
          {sub && <p className="type-body-sm text-paper-11">{sub}</p>}
          {children}
        </>
      )}
    </div>
  );
}
