"use client";

// Reference: design/references/shop/elements/button/
//
// The shop button on its own (Phase 5D): every variant at rest, disabled and loading (Radix
// variants and loading, ref-03 and ref-04), the three sizes with leading and trailing icons and
// full width (M3 configurations, ref-01), the link that looks like a button, the outline's edge on
// each paper, and counters the works spec presses. Hover, focus-visible and active are captured
// on the real buttons by the visual spec (M3 state layers, ref-02). With ?live=topup, a live cell
// signs in through the refresh cookie and requests a real ₱100 top-up (the works spec drives it).
import { useEffect, useState } from "react";

import { Button, ButtonLink, type ButtonSize, type ButtonVariant } from "@/components/button/button";
import { silentRefresh, walletApi } from "@/lib/api-client";

const VARIANTS: [ButtonVariant, string, string][] = [
  ["primary", "Buy for ₱450", "Ink. The one main action of a screen."],
  ["secondary", "Save for later", "Paper. A second action beside the main one."],
  ["outline", "Message seller", "An edge on paper. Equal choices side by side."],
  ["ghost", "Not now", "Text only. Dismiss, skip, the least of three."],
  ["danger", "Cancel listing", "Brick. Undoing something: cancel, withdraw."],
];

const SIZES: [ButtonSize, string, string][] = [
  ["sm", "36 px", "Dense rows on a desktop table"],
  ["md", "44 px", "The default, the same hit area as an icon button"],
  ["lg", "52 px", "A page's main action, full width on a phone"],
];

const PAPERS = [
  ["paper-1", "bg-paper-1"],
  ["paper-2", "bg-paper-2"],
  ["paper-3", "bg-paper-3"],
] as const;

function Counter({ id, label, ...props }: { id: string; label: string } & Parameters<typeof Button>[0]) {
  const [count, setCount] = useState(0);
  return (
    <div className="flex items-center gap-sp-3">
      <Button {...props} data-press={id} onClick={() => setCount((c) => c + 1)}>
        {label}
      </Button>
      <output className="type-body-sm tnum text-paper-11" data-count={id}>
        {count}
      </output>
    </div>
  );
}

type Live = { phase: "signing-in" } | { phase: "signed-out" } | { phase: "ready" } | { phase: "sending" } | { phase: "sent"; reference: string } | { phase: "failed"; message: string };

function LiveTopUp() {
  const [live, setLive] = useState<Live>({ phase: "signing-in" });

  useEffect(() => {
    silentRefresh().then((ok) => setLive(ok ? { phase: "ready" } : { phase: "signed-out" }));
  }, []);

  const request = async () => {
    setLive({ phase: "sending" });
    try {
      const res = await walletApi.topUp({ amount: 10_000 });
      setLive({ phase: "sent", reference: res.checkoutSessionId });
    } catch (err) {
      setLive({ phase: "failed", message: err instanceof Error ? err.message : "The request failed" });
    }
  };

  return (
    <section aria-labelledby="live" className="mb-sp-8 max-w-3xl" data-live-cell={live.phase}>
      <h2 id="live" className="type-title-2 mb-sp-4">Live: a real top-up request</h2>
      <div className="surface-raised rounded-card flex flex-col items-start gap-sp-3 p-sp-5">
        {live.phase === "signed-out" ? (
          <p className="type-body text-paper-11">Not signed in.</p>
        ) : (
          <Button icon="wallet" loading={live.phase === "sending"} disabled={live.phase === "signing-in"} onClick={request} data-live-button="">
            Request a ₱100 top-up
          </Button>
        )}
        {live.phase === "sent" && (
          <p className="type-body" data-live-reference={live.reference}>
            Requested. Put <strong className="tnum">{live.reference}</strong> in the GCash note.
          </p>
        )}
        {live.phase === "failed" && (
          <p role="alert" className="type-body text-critical-11">
            {live.message}
          </p>
        )}
      </div>
    </section>
  );
}

export default function ButtonHarness() {
  const [liveMode, setLiveMode] = useState(false);
  useEffect(() => setLiveMode(new URLSearchParams(window.location.search).get("live") === "topup"), []);

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop elements</p>
        <h1 className="type-title-1 mb-sp-3">Button</h1>
        <p className="type-body text-paper-11">
          Five variants ranked by how loud they are, three sizes, one shape. Ink for the main action,
          never marigold. Filled buttons have a pressed-paper edge that flattens when you press
          them; every state is the label&apos;s own colour laid over the button.
        </p>
      </header>

      {liveMode && <LiveTopUp />}

      <section aria-labelledby="variants" className="mb-sp-8">
        <h2 id="variants" className="type-title-2 mb-sp-4">Variants and states</h2>
        <ul className="surface-raised rounded-card divide-y divide-paper-5 px-sp-4">
          {VARIANTS.map(([variant, label, use]) => (
            <li key={variant} className="grid gap-sp-3 py-sp-4 md:grid-cols-[12rem_1fr] md:items-center">
              <div>
                <span className="type-body-sm block font-semibold">{variant}</span>
                <span className="type-caption block text-paper-11">{use}</span>
              </div>
              <div className="flex flex-wrap items-end gap-sp-4">
                {(["rest", "disabled", "loading"] as const).map((state) => (
                  <figure key={state} className="flex flex-col items-start gap-sp-2" data-cell={`${variant}-${state}`}>
                    <figcaption className="type-caption text-paper-11">{state}</figcaption>
                    <Button
                      variant={variant}
                      disabled={state === "disabled"}
                      loading={state === "loading"}
                      data-rest={state === "rest" ? variant : undefined}
                    >
                      {label}
                    </Button>
                  </figure>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="sizes" className="mb-sp-8 max-w-3xl">
        <h2 id="sizes" className="type-title-2 mb-sp-4">Sizes and icons</h2>
        <ul className="surface-raised rounded-card divide-y divide-paper-5 px-sp-4">
          {SIZES.map(([size, px, use]) => (
            <li key={size} className="flex flex-wrap items-center gap-sp-3 py-sp-4" data-size-row={size}>
              <span className="type-caption tnum w-full text-paper-11 md:w-40">
                <span className="type-body-sm font-semibold text-paper-12">{size}</span> {px} · {use}
              </span>
              <Button size={size} data-size-sample={size}>Top up</Button>
              <Button size={size} variant="secondary" icon="wallet">Wallet</Button>
              <Button size={size} variant="outline" iconEnd="next">Next</Button>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="block" className="mb-sp-8 max-w-md">
        <h2 id="block" className="type-title-2 mb-sp-4">Full width</h2>
        <div className="surface-raised rounded-card flex flex-col gap-sp-3 p-sp-4">
          <Button size="lg" block icon="bag" data-block="">Buy for ₱450</Button>
          <Button size="lg" block variant="ghost">Keep browsing</Button>
        </div>
      </section>

      <section aria-labelledby="link" className="mb-sp-8 max-w-3xl">
        <h2 id="link" className="type-title-2 mb-sp-2">A link that looks like a button</h2>
        <p className="type-body-sm mb-sp-4 max-w-2xl text-paper-11">
          Navigation stays a real link: it opens in a new tab and a search engine can follow it.
        </p>
        <div className="flex flex-wrap gap-sp-3">
          <ButtonLink href="/harness/theming/iconography" iconEnd="next" data-link="">Browse the shop</ButtonLink>
          <ButtonLink href="/harness/theming/imagery" variant="outline">List an item</ButtonLink>
        </div>
      </section>

      <section aria-labelledby="papers" className="mb-sp-8">
        <h2 id="papers" className="type-title-2 mb-sp-4">On every paper</h2>
        <div className="grid gap-sp-3 md:grid-cols-3">
          {PAPERS.map(([paper, bg]) => (
            <div key={paper} className={`${bg} rounded-card flex flex-wrap items-center gap-sp-3 border border-paper-5 p-sp-4`} data-paper={paper}>
              <span className="type-caption w-full text-paper-11">{paper}</span>
              <Button variant="primary">Pay</Button>
              <Button variant="outline">Edit</Button>
              <Button variant="ghost">Skip</Button>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="press" className="mb-sp-8 max-w-3xl">
        <h2 id="press" className="type-title-2 mb-sp-2">Pressing</h2>
        <p className="type-body-sm mb-sp-4 max-w-2xl text-paper-11">
          Each press adds one. Disabled and loading never count, by mouse, Enter or Space.
        </p>
        <div className="surface-raised rounded-card flex flex-col gap-sp-3 p-sp-4">
          <Counter id="live" label="Press me" />
          <Counter id="disabled" label="Disabled" disabled />
          <Counter id="loading" label="Loading" loading />
        </div>
      </section>
    </main>
  );
}
