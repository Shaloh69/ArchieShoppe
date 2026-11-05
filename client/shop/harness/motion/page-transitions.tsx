"use client";

// Reference: design/references/motion/page-transitions/
//
// Harness for route transitions. Frames: the shop's real route moves and the transition each one gets (from
// transitionFor, the function the layout uses), and a page drawn inside PageTransition at rest. Live:
// ?live=routes&path=<route> wraps a stand-in page in the real PageTransition; its links are real app-router links
// that change `path`, as usePathname changes in the layout.

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

import { PageTransition, transitionFor, type TransitionKind } from "@/components/page-transition/page-transition";

const MOVES: [string, string, string][] = [
  ["/browse", "/saved", "nav: Browse to Saved"],
  ["/wallet", "/history", "nav: Wallet to History"],
  ["/browse", "/item/abc123", "open an item"],
  ["/item/abc123", "/browse", "back to Browse"],
  ["/history", "/history/ord42", "open an order"],
  ["/listings/it9", "/listings", "back to My listings"],
  ["/browse", "/browse?category=Books", "a filter"],
  ["/history?tab=sales", "/history?tab=purchases", "a tab"],
];

const WORDS: Record<TransitionKind, string> = {
  "fade-through": "fade through, 210 ms",
  forward: "forward (z), 240 ms",
  back: "back (z), 240 ms",
  none: "no motion",
};

function LiveRoutes() {
  const route = useSearchParams().get("path") ?? "/browse";
  const to = (p: string) => `/harness/motion/page-transitions?live=routes&path=${encodeURIComponent(p)}`;
  return (
    <div data-live-routes="">
      <nav className="mb-sp-5 flex flex-wrap gap-sp-4" aria-label="Stand-in routes">
        {[
          ["/browse", "Browse"],
          ["/saved", "Saved"],
          ["/browse/item", "An item"],
          ["/browse?sort=price", "Sort by price"],
        ].map(([p, label]) => (
          <Link key={p} href={to(p)} className="type-body underline" data-route-link={p}>
            {label}
          </Link>
        ))}
      </nav>
      <PageTransition route={route}>
        <section className="flex flex-col gap-sp-4" data-stand-in={route}>
          <h1 className="type-title-1">{route}</h1>
          {Array.from({ length: 12 }, (_, i) => (
            <p key={i} className="surface-raised rounded-card p-sp-6 type-body text-paper-11">
              Row {i + 1} of the page at {route}.
            </p>
          ))}
        </section>
      </PageTransition>
    </div>
  );
}

export default function PageTransitionsHarness() {
  const [live, setLive] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    setLive(new URLSearchParams(window.location.search).get("live"));
  }, []);

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      {live === undefined ? null : live === "routes" ? (
        <Suspense fallback={null}>
          <LiveRoutes />
        </Suspense>
      ) : (
        <>
          <header className="mb-sp-7 max-w-3xl">
            <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop motion</p>
            <h1 className="type-title-1 mb-sp-3">Route transitions</h1>
            <p className="type-body text-paper-11">Motion only where the place changes; filters, sorts and tabs never move the page.</p>
          </header>
          <section aria-labelledby="moves" className="mb-sp-8" data-frame="moves">
            <h2 id="moves" className="type-title-3 mb-sp-4">The shop&apos;s moves</h2>
            <table className="w-full max-w-4xl border-collapse text-left">
              <thead>
                <tr className="type-caption text-paper-11">
                  <th className="py-sp-2 pr-sp-4 font-semibold">From</th>
                  <th className="py-sp-2 pr-sp-4 font-semibold">To</th>
                  <th className="hidden py-sp-2 pr-sp-4 font-semibold md:table-cell">What it is</th>
                  <th className="py-sp-2 font-semibold">Transition</th>
                </tr>
              </thead>
              <tbody>
                {MOVES.map(([a, b, what]) => {
                  const kind = transitionFor(a, b);
                  return (
                    <tr key={a + b} className="type-body-sm border-t border-paper-5" data-move={kind}>
                      <td className="py-sp-3 pr-sp-4 font-mono text-paper-12">{a}</td>
                      <td className="py-sp-3 pr-sp-4 font-mono text-paper-12">{b}</td>
                      <td className="hidden py-sp-3 pr-sp-4 text-paper-11 md:table-cell">{what}</td>
                      <td className="py-sp-3 text-paper-12">{WORDS[kind]}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
          <section aria-labelledby="rest" data-frame="rest">
            <h2 id="rest" className="type-title-3 mb-sp-4">A page at rest inside the transition</h2>
            <div className="max-w-xl">
              <PageTransition route="/browse">
                <div className="surface-raised rounded-card p-sp-6">
                  <p className="type-title-3" data-page-heading="">
                    Browse
                  </p>
                  <p className="type-body text-paper-11">The page draws as it is; only its arrival moves.</p>
                </div>
              </PageTransition>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
