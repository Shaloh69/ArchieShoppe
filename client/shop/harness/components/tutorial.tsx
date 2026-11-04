"use client";

// Reference: design/references/components/tutorial/
//
// Harness for the shop's how-it-works tour. Frames (drawn in place): Buying at the first, a middle and the
// last step; Selling at its first and last. Live: ?live=tutorial has a button that opens the real dialog in
// the top layer, and says whether the seen flag is written.

import { useEffect, useState, type ReactNode } from "react";

import { Button } from "@/components/button/button";
import { hasTutorialBeenSeen, TutorialDialog, TUTORIAL_SEEN_KEY, type TutorialTrack } from "@/components/tutorial/tutorial";

const noop = () => {};

function Frame({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-sp-3" data-frame={id}>
      <span className="type-caption text-paper-11">{label}</span>
      {children}
    </div>
  );
}

function LiveTour() {
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState<boolean | null>(null);
  useEffect(() => setSeen(hasTutorialBeenSeen()), [open]);
  return (
    <div data-live-tour="" className="flex flex-col items-start gap-sp-3">
      <Button variant="primary" onClick={() => setOpen(true)} data-tour-open="">
        How it works
      </Button>
      <p className="type-body-sm text-paper-11" data-tour-seen={seen === null ? undefined : String(seen)}>
        {seen === null ? "Reading…" : seen ? `Seen: ${TUTORIAL_SEEN_KEY} is set.` : `Not seen yet: ${TUTORIAL_SEEN_KEY} is not set.`}
      </p>
      <TutorialDialog open={open} onClose={() => setOpen(false)} data-live-dialog="" />
    </div>
  );
}

export default function TutorialHarness() {
  const [live, setLive] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    setLive(new URLSearchParams(window.location.search).get("live"));
  }, []);

  const frame = (id: string, label: string, track: TutorialTrack, step: number) => (
    <Frame id={id} label={label}>
      <TutorialDialog open onClose={noop} initialTrack={track} initialStep={step} placement="inline" />
    </Frame>
  );

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop components</p>
        <h1 className="type-title-1 mb-sp-3">How it works</h1>
        <p className="type-body text-paper-11">A short tour of buying and selling at a locker, one idea at a time.</p>
      </header>

      {live === undefined ? null : live === "tutorial" ? (
        <section aria-labelledby="live">
          <h2 id="live" className="sr-only">Live: the real dialog</h2>
          <LiveTour />
        </section>
      ) : (
        <div className="grid gap-sp-8 xl:grid-cols-2">
          {frame("buy-first", "Buying, step 1 (Back is off)", "buy", 0)}
          {frame("buy-middle", "Buying, step 3 (finished steps are buttons)", "buy", 2)}
          {frame("buy-last", "Buying, last step (Got it)", "buy", 3)}
          {frame("sell-first", "Selling, step 1", "sell", 0)}
          {frame("sell-last", "Selling, last step", "sell", 4)}
        </div>
      )}
    </main>
  );
}
