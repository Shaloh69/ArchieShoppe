"use client";

// Reference: design/references/pages/shop-profile/ (this page's own raised-card look, as "Sell your own things" below it), with the
// gated template items elements/button, elements/status-pill (its colours through the card's data-tone), components/toast.
//
// Phase 5E E11.5 (docs/decisions/account-verification.md): the student sends a photo of their student ID; an admin approves or
// refuses it with a reason, read here. Four states: not sent, waiting, refused (the reason + send again), verified. The photo is
// private: only admins see it, and it is deleted with the account. Nothing here claims buyers see a badge (they do not, yet).

import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/button/button";
import { showToast } from "@/components/toast/toast";
import { verificationApi, type VerificationRequestView } from "@/lib/api-client";

const MAX_BYTES = 8 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];
const day = (iso: string) => new Date(iso).toLocaleDateString("en-PH", { month: "long", day: "numeric", year: "numeric", timeZone: "Asia/Manila" });

export type VerifyState =
  | { kind: "loading" }
  | { kind: "failed" }
  | { kind: "ready"; isVerified: boolean; request: VerificationRequestView | null };

/** The student's verification, loaded with the profile (the page is "ready" only once this has answered). */
export function useVerification(enabled: boolean) {
  const [state, setState] = useState<VerifyState>({ kind: "loading" });
  const load = useCallback(async () => {
    try {
      const r = await verificationApi.mine();
      setState({ kind: "ready", isVerified: r.isVerified, request: r.request });
    } catch {
      setState({ kind: "failed" });
    }
  }, []);
  useEffect(() => {
    if (enabled) void load();
  }, [enabled, load]);
  return { state, setState, reload: load };
}

export function VerifySection({ verify }: { verify: ReturnType<typeof useVerification> }) {
  const { state, setState, reload } = verify;
  const [busy, setBusy] = useState(false);
  // A refusal (the page's own check or the server's) is said in the card, beside the button, and announced.
  const [problem, setProblem] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const send = async (file: File | undefined) => {
    if (!file) return;
    setProblem("");
    try {
      if (!TYPES.includes(file.type)) return setProblem("Not a photo we can read: choose a JPG, PNG or WebP picture of your ID.");
      if (file.size > MAX_BYTES) return setProblem("That photo is too large: choose one under 8 MB.");
      setBusy(true);
      const form = new FormData();
      form.append("photo", file);
      const { request } = await verificationApi.submit(form);
      setState({ kind: "ready", isVerified: false, request });
      showToast({ tone: "success", title: "Photo sent", detail: "An admin will check it. You get a notification when they do." });
    } catch (e) {
      setProblem(`The photo was not sent: ${(e as Error).message}`);
      void reload();
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  if (state.kind === "loading") return null;
  if (state.kind === "failed") {
    return (
      <section className="profile-verify surface-raised" data-profile-verify="failed" aria-labelledby="profile-verify-title">
        <h2 id="profile-verify-title" className="type-title-3">
          Student verification
        </h2>
        <p className="type-body-sm text-paper-11">Your verification status did not load.</p>
        <Button size="sm" variant="secondary" onClick={() => void reload()} data-profile-verify-retry="">
          Try again
        </Button>
      </section>
    );
  }

  const r = state.request;
  const status = state.isVerified ? "verified" : r?.status === "PENDING" ? "pending" : r?.status === "REFUSED" ? "refused" : "none";
  const tone = status === "verified" ? "positive" : status === "refused" ? "critical" : status === "pending" ? "caution" : undefined;
  const picker = (label: string) => (
    <>
      {problem && (
        <p role="alert" className="profile-verify-problem type-body-sm" data-profile-verify-problem="">
          {problem}
        </p>
      )}
      <input ref={fileRef} type="file" accept={TYPES.join(",")} hidden aria-label="Choose a photo of your student ID" onChange={(e) => void send(e.target.files?.[0])} data-profile-verify-input="" />
      <Button size="sm" variant="secondary" onClick={() => fileRef.current?.click()} loading={busy} data-profile-verify-send="">
        {label}
      </Button>
    </>
  );

  return (
    <section className="profile-verify surface-raised" data-profile-verify={status} data-tone={tone} aria-labelledby="profile-verify-title">
      {status === "verified" && (
        <>
          <h2 id="profile-verify-title" className="type-title-3">
            Verified student account
          </h2>
          <p className="type-body-sm text-paper-11">
            {r?.status === "APPROVED" && r.decidedAt ? `An admin checked your student ID on ${day(r.decidedAt)}.` : "An admin has verified your account."}
          </p>
        </>
      )}
      {status === "pending" && r && (
        <>
          <h2 id="profile-verify-title" className="type-title-3">
            Your student ID is with an admin
          </h2>
          <p className="type-body-sm text-paper-11">Sent {day(r.createdAt)}. You get a notification when an admin has checked it.</p>
        </>
      )}
      {status === "refused" && r && (
        <>
          <h2 id="profile-verify-title" className="type-title-3">
            Your student ID was not accepted
          </h2>
          <blockquote className="profile-verify-reason type-body-sm" data-profile-verify-reason="">
            {r.reason}
          </blockquote>
          <p className="type-body-sm text-paper-11">Checked {r.decidedAt ? day(r.decidedAt) : ""}. Send a new photo with that fixed.</p>
          {picker("Send a new photo")}
        </>
      )}
      {status === "none" && (
        <>
          <h2 id="profile-verify-title" className="type-title-3">
            Verify your student account
          </h2>
          <p className="type-body-sm text-paper-11">
            Send a clear photo of the front of your UCLM student ID. Only UniThrift admins see it, and it is deleted with your account.
          </p>
          {picker("Send a photo of your ID")}
        </>
      )}
    </section>
  );
}
