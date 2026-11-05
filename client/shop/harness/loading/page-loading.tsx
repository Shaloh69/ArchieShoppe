"use client";

// Reference: design/references/loading/page-loading/
//
// Harness for route loading. Frames: the route bar waiting (still, as QA mode and reduced motion draw it) on a top-bar
// stand-in, and arriving at 100 %; PageLoading with a label and with a sub-line. Live: ?live=nav mounts the real
// RouteProgress; its links move between two real routes of the app router, and step 2 fetches GET /api/items from the
// real API behind a PageLoading.

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";

import { PageLoading, RouteProgress } from "@/components/page-loading/page-loading";
import { API_BASE } from "@/lib/api-client";

function Frame({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-sp-2" data-frame={id}>
      <span className="type-caption text-paper-11">{label}</span>
      {children}
    </div>
  );
}

function TopBarStandIn({ phase }: { phase: "waiting" | "arriving" }) {
  return (
    <div className="surface-raised relative overflow-hidden rounded-card">
      <div className="flex h-14 items-center border-b border-paper-6 px-sp-4">
        <span className="type-title-3">UniThrift</span>
      </div>
      <div className="route-progress" data-route-progress={phase} style={{ position: "absolute", top: 56 }}>
        <span className="route-progress-bar" />
      </div>
      <div className="h-40 p-sp-4">
        <span className="type-body-sm text-paper-11">The page you are leaving stays as it is.</span>
      </div>
    </div>
  );
}

function ItemsStep() {
  const [state, setState] = useState<{ kind: "loading" } | { kind: "ready"; total: number } | { kind: "failed" }>({ kind: "loading" });
  useEffect(() => {
    fetch(`${API_BASE}/api/items?limit=6`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((b: { total: number }) => setState({ kind: "ready", total: b.total }), () => setState({ kind: "failed" }));
  }, []);
  if (state.kind === "loading") return <PageLoading label="Loading the shop" />;
  if (state.kind === "failed") return <p data-items-failed="">That did not load.</p>;
  return (
    <p className="type-body" data-items-total={state.total}>
      {state.total} items in the shop.
    </p>
  );
}

function LiveNav({ step }: { step: string }) {
  return (
    <div data-live-nav={step} className="flex flex-col gap-sp-4">
      <nav className="flex flex-wrap gap-sp-4" aria-label="Harness routes">
        <Link href="/harness/loading/page-loading?live=nav&step=2" data-nav="step-2" className="type-body underline">
          Go to step 2
        </Link>
        <Link href="/harness/loading/page-loading?live=nav&step=1" data-nav="step-1" className="type-body underline">
          Back to step 1
        </Link>
        <a href="#here" data-nav="hash" className="type-body underline">
          Jump on this page
        </a>
      </nav>
      <h2 id="here" className="type-title-2">
        Step {step}
      </h2>
      {step === "2" ? <ItemsStep /> : <p className="type-body text-paper-11">Pick a link.</p>}
    </div>
  );
}

export default function PageLoadingHarness() {
  const [q, setQ] = useState<{ live: string | null; step: string } | undefined>(undefined);
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    setQ({ live: p.get("live"), step: p.get("step") ?? "1" });
  }, []);

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop loading</p>
        <h1 className="type-title-1 mb-sp-3">Route loading</h1>
        <p className="type-body text-paper-11">A thin bar while the next page is on its way; the page says what it is loading.</p>
      </header>
      {q === undefined ? null : q.live === "nav" ? (
        <LiveNavKeyed step={q.step} />
      ) : (
        <div className="grid gap-sp-6 md:grid-cols-2">
          <Frame id="bar-waiting" label="Route bar, waiting (drawn still)">
            <TopBarStandIn phase="waiting" />
          </Frame>
          <Frame id="bar-arriving" label="Route bar, arriving (100 %, then gone)">
            <TopBarStandIn phase="arriving" />
          </Frame>
          <Frame id="content" label="Content wait">
            <div className="surface-raised rounded-card">
              <PageLoading label="Loading your orders" delay={0} />
            </div>
          </Frame>
          <Frame id="content-sub" label="Content wait, with a sub-line">
            <div className="surface-raised rounded-card">
              <PageLoading label="Loading your wallet" sub="Top-ups waiting for an admin show up here too." delay={0} />
            </div>
          </Frame>
        </div>
      )}
    </main>
  );
}

/** One route bar for the whole cell; the step comes from the URL the router renders. */
function LiveNavKeyed({ step: initial }: { step: string }) {
  return (
    <>
      <RouteProgress />
      <Suspense fallback={<LiveNav step={initial} />}>
        <StepFromUrl />
      </Suspense>
    </>
  );
}

function StepFromUrl() {
  const step = useSearchParams().get("step") ?? "1";
  return <LiveNav key={step} step={step} />;
}
