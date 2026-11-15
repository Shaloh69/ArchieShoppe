"use client";

// Reference: design/references/pages/shop-penalties/ (the banner is components/connection-banner's band, caution tone).
//
// Phase 5E E3.3: under the nav on every shop page while the user owes a penalty or the account is on hold, and the hook that
// reads GET /api/penalties/mine (My penalties uses it too). Renders nothing otherwise, or when the call fails.

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { Icon } from "@/components/icon/icon";
import { formatPeso } from "@/components/price/price";
import { useAuth } from "@/contexts/auth-context";
import { penaltiesApi, type MyPenalties } from "@/lib/api-client";

import "@/components/connection-banner/connection-banner.css";
import "./hold-banner.css";

export type State = { kind: "loading" } | { kind: "failed"; error: unknown } | { kind: "ready"; data: MyPenalties };

/** The user's penalties, loaded when signed in; `reload` after paying or asking for a review. */
export function useMyPenalties(enabled: boolean) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const load = useCallback(async () => {
    if (!enabled) return;
    try {
      setState({ kind: "ready", data: await penaltiesApi.mine() });
    } catch (error) {
      setState({ kind: "failed", error });
    }
  }, [enabled]);
  useEffect(() => {
    void load();
  }, [load]);
  return { state, reload: load };
}

/**
 * Under the nav on every shop page while the user owes a penalty or the account is on hold: connection-banner's band in its
 * caution tone, one sentence and a link to My penalties. Renders nothing otherwise (and nothing when the call fails).
 */
export function AccountHoldBanner() {
  const { user } = useAuth();
  const { state } = useMyPenalties(!!user);
  if (!user) return null;
  const owing = state.kind === "ready" && (state.data.restricted || state.data.owed > 0);
  // 2026-11-15: buying, listing and renting need an approved student ID too. Shown only when nothing is owed (one band at a time).
  if (!owing && user.isVerified === false && user.role !== "ADMIN") return <UnverifiedBanner />;
  if (state.kind !== "ready") return null;
  const { restricted, owed } = state.data;
  if (!restricted && owed <= 0) return null;
  return (
    <section className="connection-banner hold-banner" data-hold-banner={restricted ? "hold" : "owed"} role="status" aria-label={restricted ? "Your account is on hold" : "You owe a penalty"}>
      <div className="connection-inner hold-inner">
        <span className="connection-glyph" aria-hidden>
          <Icon name="warning" size="md" weight="fill" />
        </span>
        <div className="connection-text">
          <p className="connection-title">{restricted ? "Your account is on hold" : `You owe ${formatPeso(owed)} in penalties`}</p>
          <p className="connection-detail">
            {restricted
              ? "You cannot buy, list or rent a locker until an admin reviews it. "
              : "Pay it before you can buy, list or rent a locker. "}
            <Link href="/penalties" className="hold-link" data-hold-link="">
              See why
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}


/** The student ID is not approved yet: the same band, pointing at the profile's verification section. */
function UnverifiedBanner() {
  return (
    <section className="connection-banner hold-banner" data-hold-banner="unverified" role="status" aria-label="Verify your student ID">
      <div className="connection-inner hold-inner">
        <span className="connection-glyph" aria-hidden>
          <Icon name="warning" size="md" weight="fill" />
        </span>
        <div className="connection-text">
          <p className="connection-title">Verify your student ID to buy or sell</p>
          <p className="connection-detail">
            Send a photo of your UCLM student ID; once an admin approves it you can buy, list and rent a locker.{" "}
            <Link href="/profile#profile-verify-title" className="hold-link" data-hold-link="">
              Verify now
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
