"use client";

// Reference: design/references/components/locker-unlock/
// ?view=ready|sending|open|ended|unreachable holds each state (a stub send that never resolves, succeeds or fails, so the
// captures are deterministic); ?view=real&code= presses through the real API (verify-personal-code, open:true).

import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";

import { LockerUnlock } from "@/components/locker-unlock/locker-unlock";
import { useOpenLocker } from "@/hooks/use-open-locker";
import { ordersApi } from "@/lib/api-client";

function Views() {
  const q = useSearchParams();
  const view = q.get("view") ?? "ready";
  const code = q.get("code") ?? "";
  const [help, setHelp] = useState(0);
  const send = useCallback(async () => {
    if (view === "real") return (await ordersApi.verifyPersonalCode(code, true)).unlocked;
    if (view === "sending") return new Promise<boolean>(() => {});
    return view !== "unreachable";
  }, [view, code]);
  const locker = useOpenLocker(send);
  const pressed = useRef(false);
  useEffect(() => {
    // Bring the held views to their state: one press (open, sending, unreachable); for "ended" the 5 s window runs out.
    if (pressed.current || view === "ready" || view === "real" || view === "stub") return;
    pressed.current = true;
    void locker.press();
  }, [view, locker]);
  return (
    <main data-harness-ready="" style={{ minHeight: "100vh", padding: 48, background: "var(--color-paper-2)", display: "flex", flexDirection: "column", gap: 24 }}>
      <p className="type-caption">KIOSK COMPONENTS · locker unlock · {view}</p>
      <LockerUnlock slotId={q.get("slot") ?? "S-02"} locker={locker} whatToDo="Take your item" onHelp={() => setHelp((h) => h + 1)} />
      <p className="type-body" data-unlock-opens={locker.opens} data-unlock-help-count={help} />
    </main>
  );
}

export default function LockerUnlockHarness() {
  return (
    <Suspense fallback={null}>
      <Views />
    </Suspense>
  );
}
