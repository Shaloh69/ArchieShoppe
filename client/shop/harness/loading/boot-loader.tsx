"use client";

// Reference: design/references/loading/boot-loader/
//
// Harness for the shop's first load. Frames (drawn in place): opening, slow, unreachable, offline. Live:
// ?live=boot mounts the real BootGate around a stand-in page that says who the real session is.

import { useEffect, useState, type ReactNode } from "react";

import { BootGate, BootLoaderView, type BootState } from "@/components/boot-loader/boot-loader";
import { useAuth } from "@/contexts/auth-context";

const noop = () => {};

function Frame({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-sp-2" data-frame={id}>
      <span className="type-caption text-paper-11">{label}</span>
      {children}
    </div>
  );
}

function StandIn() {
  const { user } = useAuth();
  return (
    <section className="flex flex-col gap-sp-2 p-sp-6" data-boot-page="">
      <h2 className="type-title-2">The shop</h2>
      <p className="type-body text-paper-11" data-boot-user={user?.email ?? "OUT"}>
        {user ? `Signed in as ${user.fullName}.` : "Signed out."}
      </p>
    </section>
  );
}

export default function BootLoaderHarness() {
  const [live, setLive] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    setLive(new URLSearchParams(window.location.search).get("live"));
  }, []);

  if (live === "boot") {
    return (
      <main data-harness-ready data-live-boot="" className="surface-default min-h-screen text-paper-12">
        <BootGate>
          <StandIn />
        </BootGate>
      </main>
    );
  }

  const frames: [Exclude<BootState, "ready">, string][] = [
    ["opening", "Opening (first category; the roll runs when motion is on)"],
    ["slow", "Slow: still opening after 8 s"],
    ["unreachable", "The API does not answer"],
    ["offline", "The device is offline"],
  ];

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop loading</p>
        <h1 className="type-title-1 mb-sp-3">First load</h1>
        <p className="type-body text-paper-11">Shown only while the shop really cannot draw yet, then gone in 200 ms.</p>
      </header>
      {live === undefined ? null : (
        <div className="grid gap-sp-6 md:grid-cols-2">
          {frames.map(([s, label]) => (
            <Frame key={s} id={s} label={label}>
              <div className="surface-raised rounded-card">
                <BootLoaderView state={s} placement="inline" onRetry={noop} />
              </div>
            </Frame>
          ))}
        </div>
      )}
    </main>
  );
}
