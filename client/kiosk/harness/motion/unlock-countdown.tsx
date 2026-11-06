"use client";

// Reference: design/references/motion/unlock-countdown/
// Frames: the gated locker ring held at 5, 3 and 1 seconds left and after the window ended (a held locker state, no timer).
// ?live=stub: the real useOpenLocker hook with a send that answers "unlocked", for the works spec's fake clock.

import { useSearchParams } from "next/navigation";
import { Suspense, useCallback } from "react";

import { LockerUnlock } from "@/components/locker-unlock/locker-unlock";
import { useOpenLocker } from "@/hooks/use-open-locker";

type Locker = ReturnType<typeof useOpenLocker>;

const held = (state: Locker["state"], secondsLeft: number, opens = 1): Locker =>
  ({ state, secondsLeft, opens, press: async () => {} }) as unknown as Locker;

function Live() {
  const send = useCallback(async () => true, []);
  const locker = useOpenLocker(send);
  return <LockerUnlock slotId="S-02" locker={locker} whatToDo="Take your item" />;
}

function Frames() {
  return (
    <>
      <header>
        <p className="type-caption">KIOSK MOTION</p>
        <h1 className="type-title-1" style={{ margin: 0 }}>
          Unlock countdown
        </h1>
      </header>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 40 }}>
        {(
          [
            ["5 s left", held("open", 5)],
            ["3 s left", held("open", 3)],
            ["1 s left", held("open", 1)],
            ["Window ended", held("ready", 0)],
          ] as const
        ).map(([label, locker]) => (
          <figure key={label} style={{ margin: 0, display: "flex", flexDirection: "column", gap: 12, transform: "scale(0.9)", transformOrigin: "top center" }} data-frame={label}>
            <figcaption className="type-body-lg" style={{ fontWeight: 700, textAlign: "center" }}>
              {label}
            </figcaption>
            <LockerUnlock slotId="S-02" locker={locker} whatToDo="Take your item" />
          </figure>
        ))}
      </div>
    </>
  );
}

function Views() {
  const live = useSearchParams().get("live");
  return (
    <main data-harness-ready="" style={{ minHeight: "100vh", padding: 48, background: "var(--color-paper-2)", display: "flex", flexDirection: "column", gap: 32 }}>
      {live ? <Live /> : <Frames />}
    </main>
  );
}

export default function UnlockCountdownHarness() {
  return (
    <Suspense fallback={null}>
      <Views />
    </Suspense>
  );
}
