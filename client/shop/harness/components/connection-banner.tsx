"use client";

// Reference: design/references/components/connection-banner/
//
// Harness for the shop's connection banner. Frames (drawn in place, still): in context under the top bar with the
// page pushed down; offline with and without "last reached"; UniThrift unreachable; Try again running; back online.
// Live: ?live=connection[&every=<ms>] mounts the real banner polling GET /api/health on the local API, above a block
// of content, with a probe that says the state and when the shop was last reached.

import { useCallback, useEffect, useState, type ReactNode } from "react";

import { ConnectionBanner, formatReached, LiveConnectionBanner, type ConnectionStatus } from "@/components/connection-banner/connection-banner";
import { TopBar, type NavSession } from "@/components/nav/nav";

const noop = () => {};
const SESSION: NavSession = { kind: "in", user: { fullName: "Ana Reyes", role: "BUYER", walletBalance: "1250.00" } };
// A fixed time, so the frames never move: 2:14 pm.
const REACHED = new Date(2026, 10, 5, 14, 14, 0);

function Frame({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-sp-2" data-frame={id}>
      <span className="type-caption text-paper-11">{label}</span>
      <div className="overflow-hidden rounded-card border border-paper-6 bg-paper-1">{children}</div>
    </div>
  );
}

function Content() {
  return (
    <div className="flex flex-col gap-sp-3 p-sp-4" aria-hidden>
      <div className="h-5 w-40 rounded-control bg-paper-4" />
      <div className="grid grid-cols-2 gap-sp-3">
        <div className="h-24 rounded-card bg-paper-3" />
        <div className="h-24 rounded-card bg-paper-3" />
      </div>
    </div>
  );
}

function LiveConnection({ every }: { every: number }) {
  const [status, setStatus] = useState<ConnectionStatus | null>(null);
  const onStatus = useCallback((s: ConnectionStatus) => setStatus(s), []);
  return (
    <div data-live-connection="" className="overflow-hidden rounded-card border border-paper-6 bg-paper-1">
      <TopBar session={SESSION} pathname="/browse" placement="inline" />
      <LiveConnectionBanner every={every} everyDown={every} backFor={Math.max(every * 2, 1500)} onStatus={onStatus} />
      <div data-live-content="">
        <p
          className="type-body-sm px-sp-4 pt-sp-4 text-paper-11"
          data-connection-state={status?.state}
          data-connection-last={status?.lastReached ? status.lastReached.toISOString() : ""}
        >
          {status ? `State: ${status.state}. ${status.lastReached ? `Last reached ${formatReached(status.lastReached)}.` : "Not reached yet."}` : "Checking…"}
        </p>
        <Content />
      </div>
    </div>
  );
}

export default function ConnectionBannerHarness() {
  const [live, setLive] = useState<{ every: number } | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get("live") === "connection") setLive({ every: Number(q.get("every")) || 15_000 });
    setReady(true);
  }, []);
  if (!ready) return null;

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 pb-sp-10 pt-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop components</p>
        <h1 className="type-title-1 mb-sp-3">Connection banner</h1>
        <p className="type-body text-paper-11">
          Under the top bar when the shop cannot be reached, pushing the page down. It tells a device that is offline
          from a shop that is not answering, says what is safe and what waits, and goes away by itself when the
          connection is back.
        </p>
      </header>

      {live ? (
        <LiveConnection every={live.every} />
      ) : (
        <div className="flex flex-col gap-sp-6">
          <Frame id="context" label="In context: under the top bar, the page pushed down">
            <TopBar session={SESSION} pathname="/browse" placement="inline" />
            <ConnectionBanner state="offline" lastReached={REACHED} onRetry={noop} placement="inline" />
            <Content />
          </Frame>
          <Frame id="offline" label="Offline, last reached this visit">
            <ConnectionBanner state="offline" lastReached={REACHED} onRetry={noop} placement="inline" />
          </Frame>
          <Frame id="offline-first" label="Offline before the shop was ever reached">
            <ConnectionBanner state="offline" onRetry={noop} placement="inline" />
          </Frame>
          <Frame id="server" label="Online, but UniThrift is not answering">
            <ConnectionBanner state="server" lastReached={REACHED} onRetry={noop} placement="inline" />
          </Frame>
          <Frame id="checking" label="Try again, running">
            <ConnectionBanner state="server" lastReached={REACHED} checking onRetry={noop} placement="inline" />
          </Frame>
          <Frame id="back" label="Back online (hides by itself)">
            <ConnectionBanner state="back" placement="inline" />
          </Frame>
        </div>
      )}
    </main>
  );
}
