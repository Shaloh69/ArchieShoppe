"use client";

// Reference: design/references/motion/toast-motion/
//
// Harness for toast motion. Frames (drawn in place): a stack of three; the middle one leaving, held at its midpoint; the
// two left after the reflow. Live: ?live=stack has the real Toaster and buttons that show and close real toasts.

import { useEffect, useState, type ReactNode } from "react";

import { Button } from "@/components/button/button";
import { dismissToast, LeavingToast, showToast, Toast, Toaster, ToastStack, type ToastInput } from "@/components/toast/toast";

const A: ToastInput = { tone: "success", title: "Saved", detail: "Denim jacket, size M", duration: Infinity };
const B: ToastInput = { tone: "info", title: "Removed from Saved", detail: "Calculus textbook", duration: Infinity };
const C: ToastInput = { tone: "success", title: "Top-up sent for approval", duration: Infinity };

function Frame({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex max-w-md flex-col gap-sp-2" data-frame={id}>
      <span className="type-caption text-paper-11">{label}</span>
      {children}
    </div>
  );
}

function LiveStack() {
  const [ids, setIds] = useState<string[]>([]);
  // showToast outside the updater: dev StrictMode runs updaters twice
  const show = (t: ToastInput) => {
    const id = showToast(t);
    setIds((l) => [...l, id]);
  };
  return (
    <div className="flex flex-col items-start gap-sp-3" data-live-stack="">
      <div className="flex flex-wrap gap-sp-2">
        <Button size="sm" onClick={() => show(A)} data-show="a">
          Show "Saved"
        </Button>
        <Button size="sm" variant="outline" onClick={() => show(B)} data-show="b">
          Show "Removed"
        </Button>
        <Button size="sm" variant="outline" onClick={() => show(C)} data-show="c">
          Show "Top-up"
        </Button>
        <Button size="sm" variant="outline" onClick={() => show({ tone: "info", title: "Short one", duration: 1200 })} data-show="short">
          Show a 1.2 s toast
        </Button>
        <Button size="sm" variant="ghost" onClick={() => ids.forEach(dismissToast)} data-clear="">
          Clear
        </Button>
      </div>
      <Toaster />
    </div>
  );
}

export default function ToastMotionHarness() {
  const [live, setLive] = useState<string | null | undefined>(undefined);
  useEffect(() => setLive(new URLSearchParams(window.location.search).get("live")), []);
  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop motion</p>
        <h1 className="type-title-1 mb-sp-3">Toast in and out</h1>
        <p className="type-body text-paper-11">A closed toast steps aside and fades; the ones left move into the gap.</p>
      </header>
      {live === undefined ? null : live === "stack" ? (
        <LiveStack />
      ) : (
        <div className="grid gap-sp-6 md:grid-cols-3">
          <Frame id="before" label="Three toasts">
            <ToastStack>
              <Toast toast={{ ...A, id: "a" }} placement="inline" />
              <Toast toast={{ ...B, id: "b" }} placement="inline" />
              <Toast toast={{ ...C, id: "c" }} placement="inline" />
            </ToastStack>
          </Frame>
          <Frame id="leaving" label="The middle one leaving (90 ms, held)">
            <ToastStack>
              <Toast toast={{ ...A, id: "a2" }} placement="inline" />
              <LeavingToast toast={B} frozen />
              <Toast toast={{ ...C, id: "c2" }} placement="inline" />
            </ToastStack>
          </Frame>
          <Frame id="after" label="After the reflow">
            <ToastStack>
              <Toast toast={{ ...A, id: "a3" }} placement="inline" />
              <Toast toast={{ ...C, id: "c3" }} placement="inline" />
            </ToastStack>
          </Frame>
        </div>
      )}
    </main>
  );
}
