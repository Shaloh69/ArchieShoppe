"use client";

// Reference: design/references/sprites/onboarding-art/
//
// Harness for the how-it-works illustrations. Frames: the eight arts at md with their register, in tour
// order; the illustrated tour drawn in place at Buying step 1 and Selling's last step; the three sizes.
// Live: ?live=tour opens the real illustrated tour in the top layer, beside the plain one for comparison.

import { useEffect, useState, type ReactNode } from "react";

import { Button } from "@/components/button/button";
import { ONBOARDING_ARTS, ONBOARDING_ART_REGISTER, OnboardingArt } from "@/components/imagery/onboarding-art";
import { hasTutorialBeenSeen, TutorialDialog } from "@/components/tutorial/tutorial";

const noop = () => {};

function Frame({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-sp-2" data-frame={id}>
      <span className="type-caption text-paper-11">{label}</span>
      {children}
    </div>
  );
}

function LiveTour() {
  const [open, setOpen] = useState<"illustrated" | "plain" | null>(null);
  const [seen, setSeen] = useState<boolean | null>(null);
  useEffect(() => setSeen(hasTutorialBeenSeen()), [open]);
  return (
    <div data-live-tour="" className="flex flex-col items-start gap-sp-3">
      <div className="flex gap-sp-2">
        <Button variant="primary" onClick={() => setOpen("illustrated")} data-tour-open="illustrated">
          How it works
        </Button>
        <Button variant="outline" onClick={() => setOpen("plain")} data-tour-open="plain">
          Plain tour
        </Button>
      </div>
      <p className="type-body-sm text-paper-11" data-tour-seen={seen === null ? undefined : String(seen)}>
        {seen ? "Seen." : "Not seen yet."}
      </p>
      <TutorialDialog open={open === "illustrated"} onClose={() => setOpen(null)} illustrated data-live-dialog="illustrated" />
      <TutorialDialog open={open === "plain"} onClose={() => setOpen(null)} data-live-dialog="plain" />
    </div>
  );
}

export default function OnboardingArtHarness() {
  const [live, setLive] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    setLive(new URLSearchParams(window.location.search).get("live"));
  }, []);

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop sprites</p>
        <h1 className="type-title-1 mb-sp-3">How-it-works art</h1>
        <p className="type-body text-paper-11">One moment of each step, marigold on the thing you act on, green when you are paid.</p>
      </header>

      {live === undefined ? null : live === "tour" ? (
        <section aria-labelledby="live">
          <h2 id="live" className="sr-only">Live: the illustrated tour</h2>
          <LiveTour />
        </section>
      ) : (
        <div className="flex flex-col gap-sp-9">
          <section aria-labelledby="arts">
            <h2 id="arts" className="type-title-2 mb-sp-5">The steps</h2>
            <ul className="grid grid-cols-2 gap-sp-5 md:grid-cols-4">
              {ONBOARDING_ARTS.map((a, i) => (
                <li key={a} className="flex flex-col items-center gap-sp-2 text-center" data-frame={`art-${a}`}>
                  <OnboardingArt name={a} />
                  <span className="type-body font-semibold">
                    {i < 4 ? `Buy ${i + 1}` : `Sell`}: {a}
                  </span>
                  <span className="type-caption text-paper-11">{ONBOARDING_ART_REGISTER[a]}</span>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="tour">
            <h2 id="tour" className="type-title-2 mb-sp-5">In the tour</h2>
            <div className="grid gap-sp-8 xl:grid-cols-2">
              <Frame id="tour-buy-first" label="Buying, step 1">
                <TutorialDialog open onClose={noop} initialTrack="buy" initialStep={0} placement="inline" illustrated />
              </Frame>
              <Frame id="tour-sell-last" label="Selling, last step">
                <TutorialDialog open onClose={noop} initialTrack="sell" initialStep={4} placement="inline" illustrated />
              </Frame>
            </div>
          </section>

          <section aria-labelledby="sizes">
            <h2 id="sizes" className="type-title-2 mb-sp-5">Sizes</h2>
            <div className="flex flex-wrap items-end gap-sp-6">
              {(["sm", "md", "lg"] as const).map((s) => (
                <Frame key={s} id={`size-${s}`} label={`${s} ${s === "sm" ? 112 : s === "md" ? 160 : 224} px`}>
                  <OnboardingArt name="code" size={s} />
                </Frame>
              ))}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
