"use client";

// Reference: design/references/components/seller-banner/
//
// Harness for the shop's become-a-seller prompt. Frames (frozen fixture facts: an 8 % fee and a ₱149 one-week locker, as
// the local API serves them; the live cell reads them from the API): the invite, the facts loading and failed, the confirm,
// the confirm running, the API's refusal, offline, done. Live: ?live=seller mounts the real banner for whoever is signed in,
// with a probe that says the signed-in role and the dismissed flag.

import { useEffect, useState, type ReactNode } from "react";

import { LiveSellerBanner, readDismissed, SellerBanner, SELLER_BANNER_DISMISSED_KEY, type SellerFactsState } from "@/components/seller-banner/seller-banner";
import { useAuth } from "@/contexts/auth-context";

const noop = () => {};
const READY: SellerFactsState = { kind: "ready", facts: { feePct: 8, plan: { name: "1 Week", price: "149" } } };

function Frame({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex max-w-[960px] flex-col gap-sp-2" data-frame={id}>
      <span className="type-caption text-paper-11">{label}</span>
      {children}
    </div>
  );
}

function LiveSeller() {
  const { user, loading } = useAuth();
  const [dismissed, setDismissed] = useState<boolean | null>(null);
  useEffect(() => {
    const read = () => setDismissed(readDismissed());
    read();
    const t = setInterval(read, 300);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="flex max-w-[960px] flex-col gap-sp-3" data-live-seller="">
      <p
        className="type-body-sm text-paper-11"
        data-live-role={loading ? undefined : (user?.role ?? "OUT")}
        data-live-dismissed={dismissed === null ? undefined : String(dismissed)}
      >
        {loading ? "Reading who is signed in…" : user ? `Signed in as a ${user.role}.` : "Nobody is signed in."}{" "}
        {dismissed ? `${SELLER_BANNER_DISMISSED_KEY} is set.` : ""}
      </p>
      <LiveSellerBanner />
    </div>
  );
}

export default function SellerBannerHarness() {
  const [live, setLive] = useState<string | null | undefined>(undefined);
  useEffect(() => setLive(new URLSearchParams(window.location.search).get("live")), []);
  if (live === undefined) return null;

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 pb-sp-10 pt-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop components</p>
        <h1 className="type-title-1 mb-sp-3">Become a seller</h1>
        <p className="type-body text-paper-11">
          An invitation in the page, never over it, for a signed-in buyer. It says what selling costs, read from the API,
          asks once before changing the account, and goes away for good when dismissed.
        </p>
      </header>

      {live === "seller" ? (
        <LiveSeller />
      ) : (
        <div className="flex flex-col gap-sp-6">
          <Frame id="invite" label="Invite (fee and locker from the API)">
            <SellerBanner step="invite" facts={READY} onStart={noop} onDismiss={noop} />
          </Frame>
          <Frame id="facts-loading" label="Invite, the fees still loading">
            <SellerBanner step="invite" facts={{ kind: "loading" }} onStart={noop} onDismiss={noop} />
          </Frame>
          <Frame id="facts-failed" label="Invite, the fees could not be read (the line is left out)">
            <SellerBanner step="invite" facts={{ kind: "failed" }} onStart={noop} onDismiss={noop} />
          </Frame>
          <Frame id="confirm" label="Confirm">
            <SellerBanner step="confirm" facts={READY} onConfirm={noop} onCancel={noop} onDismiss={noop} />
          </Frame>
          <Frame id="confirm-busy" label="Confirm, running">
            <SellerBanner step="confirm" facts={READY} busy onConfirm={noop} onCancel={noop} onDismiss={noop} />
          </Frame>
          <Frame id="error" label="The API refused (its own reason)">
            <SellerBanner step="confirm" facts={READY} error="Role upgrade only available for BUYER accounts." onConfirm={noop} onCancel={noop} onDismiss={noop} />
          </Frame>
          <Frame id="offline" label="Offline">
            <SellerBanner step="confirm" facts={READY} error="You're offline." onConfirm={noop} onCancel={noop} onDismiss={noop} />
          </Frame>
          <Frame id="done" label="Done">
            <SellerBanner step="done" facts={READY} />
          </Frame>
        </div>
      )}
    </main>
  );
}
