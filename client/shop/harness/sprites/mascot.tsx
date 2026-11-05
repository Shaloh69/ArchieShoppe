"use client";

// Reference: design/references/sprites/mascot/
//
// Harness for Tote, the shop's mascot. Frames: the eight poses at lg on paper, each with its name and
// where a page uses it; the five sizes; three poses on a raised card. Live: ?live=mascot has a button per
// pose, Replay for the one-shot gestures, a label switch, and a count of onDone calls.

import { useEffect, useState } from "react";

import { Button } from "@/components/button/button";
import { Mascot, MASCOT_POSES, MASCOT_SIZES, type MascotPose, type MascotSize } from "@/components/mascot/mascot";

const USE: Record<MascotPose, string> = {
  idle: "At rest, beside a heading",
  wave: "Home, sign in: hello",
  point: "Sell: the next step",
  search: "Browse: nothing matches",
  carry: "Order ready for pickup",
  celebrate: "Top-up approved, sale done",
  oops: "Errors, offline",
  rest: "Nothing here yet",
};

function LiveMascot() {
  const [pose, setPose] = useState<MascotPose>("idle");
  const [play, setPlay] = useState(0);
  const [labelled, setLabelled] = useState(false);
  const [done, setDone] = useState<string[]>([]);
  return (
    <div data-live-mascot="" className="flex flex-col items-start gap-sp-5">
      <div className="flex flex-wrap gap-sp-2" role="group" aria-label="Pose">
        {MASCOT_POSES.map((p) => (
          <Button key={p} size="sm" variant={p === pose ? "primary" : "outline"} aria-pressed={p === pose} data-pose-button={p} onClick={() => setPose(p)}>
            {p}
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap gap-sp-2">
        <Button size="sm" variant="secondary" data-replay="" onClick={() => setPlay((n) => n + 1)}>
          Replay
        </Button>
        <Button size="sm" variant="ghost" aria-pressed={labelled} data-label-toggle="" onClick={() => setLabelled((v) => !v)}>
          {labelled ? "Labelled" : "Decorative"}
        </Button>
      </div>
      <Mascot
        pose={pose}
        size="xl"
        play={play}
        label={labelled ? `Tote the mascot, ${pose}` : undefined}
        onDone={(p) => setDone((d) => [...d, p])}
      />
      <p className="type-body-sm text-paper-11" data-mascot-done={done.length} data-mascot-done-list={done.join(",")}>
        {done.length ? `Gestures finished: ${done.join(", ")}` : "No gesture finished yet."}
      </p>
    </div>
  );
}

export default function MascotHarness() {
  const [live, setLive] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    setLive(new URLSearchParams(window.location.search).get("live"));
  }, []);

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop sprites</p>
        <h1 className="type-title-1 mb-sp-3">Tote, the mascot</h1>
        <p className="type-body text-paper-11">One canvas tote, eight poses. The page says the message; Tote only shows the mood.</p>
      </header>

      {live === undefined ? null : live === "mascot" ? (
        <section aria-labelledby="live">
          <h2 id="live" className="sr-only">Live: switch poses</h2>
          <LiveMascot />
        </section>
      ) : (
        <div className="flex flex-col gap-sp-8">
          <section aria-labelledby="poses">
            <h2 id="poses" className="type-title-3 mb-sp-4">Poses</h2>
            <ul className="grid grid-cols-2 gap-sp-5 md:grid-cols-4">
              {MASCOT_POSES.map((p) => (
                <li key={p} className="flex flex-col items-center gap-sp-2 text-center" data-frame={p}>
                  <Mascot pose={p} size="lg" />
                  <span className="type-body font-semibold">{p}</span>
                  <span className="type-caption text-paper-11">{USE[p]}</span>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="sizes">
            <h2 id="sizes" className="type-title-3 mb-sp-4">Sizes</h2>
            <ul className="flex flex-wrap items-end gap-sp-5">
              {(Object.keys(MASCOT_SIZES) as MascotSize[]).map((s) => (
                <li key={s} className="flex flex-col items-center gap-sp-2" data-frame={`size-${s}`}>
                  <Mascot pose="idle" size={s} />
                  <span className="type-caption text-paper-11">
                    {s} {MASCOT_SIZES[s]} px
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="card">
            <h2 id="card" className="type-title-3 mb-sp-4">On a card</h2>
            <div className="surface-raised flex flex-wrap items-center gap-sp-6 rounded-card p-sp-6" data-frame="card">
              {(["wave", "carry", "oops"] as MascotPose[]).map((p) => (
                <div key={p} className="flex items-center gap-sp-3">
                  <Mascot pose={p} size="md" />
                  <span className="type-body-sm text-paper-11">{USE[p]}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
