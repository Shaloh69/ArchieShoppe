"use client";

// Reference: design/references/components/seller-banner/
//
// The shop's become-a-seller prompt: an in-flow block in a calm "discovery" tint with a glyph at the top left, a bold
// title and a short body (Atlassian's discovery section message, ref-01); one solid action under the text and a close X at
// the top right (Dribbble 9332492's upgrade card, ref-02). It says what selling really costs, read from the API (the
// buyer's service fee, the cheapest locker plan), never typed. Start selling asks once in place, then calls
// PATCH /api/users/me/role. Shown only to a signed-in BUYER who has not dismissed it. Styles in seller-banner.css.

import { Storefront } from "@phosphor-icons/react";
import { useCallback, useEffect, useId, useState } from "react";

import { Button, ButtonLink } from "@/components/button/button";
import { Icon, IconButton } from "@/components/icon/icon";
import { formatPeso } from "@/components/price/price";
import { isOffline } from "@/components/state-block/state-block";
import { useAuth } from "@/contexts/auth-context";
import { configApi, lockersApi, usersApi, type ApiLockerPlan } from "@/lib/api-client";

import "./seller-banner.css";

export const SELLER_BANNER_DISMISSED_KEY = "ut_seller_banner_dismissed";

export type SellerBannerStep = "invite" | "confirm" | "done";

export interface SellerFacts {
  feePct: number;
  /** The cheapest locker plan. */
  plan: Pick<ApiLockerPlan, "name" | "price">;
}

export type SellerFactsState = { kind: "loading" } | { kind: "failed" } | { kind: "ready"; facts: SellerFacts };

export interface SellerBannerProps {
  step: SellerBannerStep;
  facts: SellerFactsState;
  busy?: boolean;
  /** The API's reason, or the offline line, after a failed upgrade. */
  error?: string | null;
  onStart?: () => void;
  onConfirm?: () => void;
  onCancel?: () => void;
  onDismiss?: () => void;
  className?: string;
  [data: `data-${string}`]: string | undefined;
}

const STEPS = ["List it with a photo and a price", "Drop it in a campus locker", "Your full price goes to your wallet when the sale completes"];

function Facts({ facts }: { facts: SellerFactsState }) {
  if (facts.kind === "loading") {
    return <span className="seller-facts-skeleton" role="status" aria-label="Reading the fees" data-seller-facts="loading" />;
  }
  if (facts.kind === "failed") return null;
  const { feePct, plan } = facts.facts;
  return (
    <p className="seller-facts" data-seller-facts="ready">
      You keep your full price; buyers pay the <span data-seller-fee="">{feePct}%</span> service fee. A locker is from{" "}
      <span data-seller-locker="">{formatPeso(Number(plan.price))}</span> for {plan.name.toLowerCase()}.
    </p>
  );
}

export function SellerBanner({ step, facts, busy = false, error = null, onStart, onConfirm, onCancel, onDismiss, className = "", ...data }: SellerBannerProps) {
  const done = step === "done";
  const titleId = useId();
  return (
    <section {...data} className={`seller-banner ${className}`} data-seller-banner={step} aria-labelledby={titleId}>
      <span className="seller-glyph" aria-hidden>
        <Icon glyph={Storefront} size="lg" weight="duotone" />
      </span>
      <div className="seller-body">
        <h2 id={titleId} className="seller-title">
          {done ? "You're a seller now" : step === "confirm" ? "Make this a seller account?" : "Sell on UniThrift"}
        </h2>

        {step === "invite" && (
          <>
            <p className="seller-line">Turn what you no longer use into wallet money, picked up from a campus locker.</p>
            <ol className="seller-steps">
              {STEPS.map((s, i) => (
                <li key={s}>
                  <span className="seller-step-n" aria-hidden>
                    {i + 1}
                  </span>
                  {s}
                </li>
              ))}
            </ol>
            <Facts facts={facts} />
          </>
        )}
        {step === "confirm" && (
          <p className="seller-line">Your account becomes a seller account straight away. You can still buy as before.</p>
        )}
        {done && <p className="seller-line">Sell and Listings are in your menu. Your first listing starts with a photo.</p>}

        {error && (
          <p className="seller-error" role="alert" data-seller-error="">
            {error} Nothing on your account was changed.
          </p>
        )}

        <div className="seller-actions">
          {step === "invite" && (
            <>
              <Button onClick={onStart} data-seller-start="">
                Start selling
              </Button>
              <Button variant="ghost" onClick={onDismiss} data-seller-not-now="">
                Not now
              </Button>
            </>
          )}
          {step === "confirm" && (
            <>
              <Button onClick={onConfirm} loading={busy} data-seller-confirm="">
                {error ? "Try again" : "Yes, make me a seller"}
              </Button>
              <Button variant="ghost" onClick={onCancel} disabled={busy} data-seller-cancel="">
                Cancel
              </Button>
            </>
          )}
          {done && (
            <ButtonLink href="/sell" icon="sell" data-seller-list="">
              List an item
            </ButtonLink>
          )}
        </div>
      </div>
      {!done && (
        <IconButton name="close" label="Close" className="seller-close" onClick={onDismiss} disabled={busy} data-seller-close="" />
      )}
    </section>
  );
}

// ── live ──────────────────────────────────────────────────────────────────────

export function readDismissed(): boolean {
  try {
    return localStorage.getItem(SELLER_BANNER_DISMISSED_KEY) === "1";
  } catch {
    return false;
  }
}

function writeDismissed() {
  try {
    localStorage.setItem(SELLER_BANNER_DISMISSED_KEY, "1");
  } catch {
    /* storage blocked: it just comes back next visit */
  }
}

/** Reads the buyer's fee and the cheapest locker plan from the API. */
export function useSellerFacts(): SellerFactsState {
  const [facts, setFacts] = useState<SellerFactsState>({ kind: "loading" });
  useEffect(() => {
    let alive = true;
    Promise.all([configApi.platformFee(), lockersApi.plans()]).then(
      ([fee, { plans }]) => {
        if (!alive) return;
        const cheapest = [...plans].sort((a, b) => Number(a.price) - Number(b.price))[0];
        setFacts(cheapest ? { kind: "ready", facts: { feePct: fee.feePct, plan: cheapest } } : { kind: "failed" });
      },
      () => alive && setFacts({ kind: "failed" }),
    );
    return () => {
      alive = false;
    };
  }, []);
  return facts;
}

/** The banner for whoever is signed in: only a BUYER who has not dismissed it sees it. */
export function LiveSellerBanner({ className = "" }: { className?: string }) {
  const { user, loading, refreshUser } = useAuth();
  const facts = useSellerFacts();
  const [step, setStep] = useState<SellerBannerStep>("invite");
  const [dismissed, setDismissed] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setDismissed(readDismissed()), []);

  const dismiss = useCallback(() => {
    writeDismissed();
    setDismissed(true);
  }, []);

  const confirm = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      await usersApi.upgradeToSeller();
      setStep("done");
      await refreshUser().catch(() => {});
    } catch (e) {
      setError(isOffline(e) ? "You're offline." : ((e as Error).message || "That did not go through."));
    } finally {
      setBusy(false);
    }
  }, [refreshUser]);

  if (loading || dismissed === null || dismissed) return null;
  // Once upgraded, "done" stays on screen even though the role is now SELLER.
  if (step !== "done" && (!user || user.role !== "BUYER")) return null;

  return (
    <SellerBanner
      className={className}
      step={step}
      facts={facts}
      busy={busy}
      error={error}
      onStart={() => setStep("confirm")}
      onConfirm={confirm}
      onCancel={() => {
        setError(null);
        setStep("invite");
      }}
      onDismiss={dismiss}
    />
  );
}
