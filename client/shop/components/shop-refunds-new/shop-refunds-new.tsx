"use client";

// Reference: design/references/pages/shop-refunds-new/ (reuses the shop-home pair, owner 2026-11-05) and the gated template items
// components/receipt-summary, form-layout, text-field, state-block, price, order-timeline, loading/skeletons.
//
// Request a refund: the order as a receipt, what the refund would be right now and when that changes (the server's 12 h / 24 h
// bands), one reason field, and what happens after sending. The server recomputes the amount when the request lands.

import { useEffect, useMemo, useState } from "react";

import { Button, ButtonLink } from "@/components/button/button";
import { ErrorSummary, FormActions, FormField, FormLayout, FormSection, type FormErrorItem } from "@/components/form-layout/form-layout";
import { ItemPhoto } from "@/components/imagery/item-photo";
import { SiteNav } from "@/components/nav/nav";
import { formatPeso } from "@/components/price/price";
import { DetailSkeleton } from "@/components/skeleton/skeleton";
import { StateBlock, reasonOf, variantOf } from "@/components/state-block/state-block";
import { TextArea } from "@/components/text-field/text-field";
import { Select } from "@/components/select/select";
import { showToast } from "@/components/toast/toast";
import { useAuth } from "@/contexts/auth-context";
import { REASON_KIND_WORD, ordersApi, refundsApi, type ApiOrder, type RefundReasonKind } from "@/lib/api-client";

import "../top-up-form/top-up-form.css";

import "./shop-refunds-new.css";

/** Mirrors determineRefundPolicy() in server/src/services/refundService.ts: a preview only, the server decides. */
export function previewPolicy(createdAt: string, now: Date = new Date()) {
  const hours = (now.getTime() - new Date(createdAt).getTime()) / 3_600_000;
  if (hours < 12) return { policy: "FULL" as const, pct: 1, hoursToNext: 12 - hours, next: "75%" };
  if (hours < 24) return { policy: "PARTIAL" as const, pct: 0.75, hoursToNext: 24 - hours, next: "no refund" };
  return { policy: "DENY" as const, pct: 0, hoursToNext: 0, next: "" };
}

const WORD = { FULL: "A full refund", PARTIAL: "A 75% refund", DENY: "No refund" } as const;

const AFTER = [
  { title: "Send the request", body: "Say what went wrong. The amount depends on how long ago you paid." },
  { title: "Return it at the kiosk", body: "Type your pickup code, put the item back in its locker and it is photographed there." },
  { title: "An admin decides", body: "They compare it with the drop-off photo. An approved refund goes to your wallet." },
];

const hoursWord = (h: number) => (h >= 1 ? `${Math.floor(h)} h ${Math.round((h % 1) * 60)} min` : `${Math.max(1, Math.round(h * 60))} min`);

type Load = { kind: "loading" } | { kind: "none" } | { kind: "ready"; order: ApiOrder } | { kind: "notfound" } | { kind: "failed"; error: unknown };

const MAX_EVIDENCE = 3;
const EVIDENCE_TYPES = ["image/jpeg", "image/png", "image/webp", "video/mp4", "video/webm", "video/quicktime"];
const KINDS = Object.keys(REASON_KIND_WORD) as RefundReasonKind[];

export function ShopRefundsNew({ orderId }: { orderId: string | null }) {
  const { user, loading: authLoading } = useAuth();
  const [state, setState] = useState<Load>(orderId ? { kind: "loading" } : { kind: "none" });
  const [reason, setReason] = useState("");
  // Phase 5E E11.1: what kind of problem, and up to 3 photos or videos the admin will see.
  const [kind, setKind] = useState<RefundReasonKind | "">("");
  const [files, setFiles] = useState<File[]>([]);
  const [evidenceNote, setEvidenceNote] = useState("");
  const [errors, setErrors] = useState<FormErrorItem[]>([]);
  const [refusal, setRefusal] = useState("");
  const [focusKey, setFocusKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ amount: number; policy: string } | null>(null);
  const [n, setN] = useState(0);

  useEffect(() => {
    if (authLoading || !user) return;
    if (!orderId) return setState({ kind: "none" });
    let live = true;
    setState({ kind: "loading" });
    ordersApi.getById(orderId).then(
      (r) => live && setState({ kind: "ready", order: r.order }),
      (error) => live && setState((error as { status?: number }).status === 404 || (error as { status?: number }).status === 403 ? { kind: "notfound" } : { kind: "failed", error }),
    );
    return () => {
      live = false;
    };
  }, [orderId, authLoading, user, n]);

  const order = state.kind === "ready" ? state.order : null;
  const preview = useMemo(() => (order ? previewPolicy(order.createdAt) : null), [order]);
  const amount = order ? Number(order.amount) : 0;
  const eligible = !!order && order.status === "HELD" && !order.refund;

  const submit = async () => {
    if (!order) return;
    setRefusal("");
    const r = reason.trim();
    if (r.length < 10) {
      setErrors([{ name: "reason", message: "Tell us a bit more: at least 10 characters." }]);
      setFocusKey((k) => k + 1);
      return;
    }
    if (r.length > 500) {
      setErrors([{ name: "reason", message: "Keep it under 500 characters." }]);
      setFocusKey((k) => k + 1);
      return;
    }
    const problems: FormErrorItem[] = [];
    if (files.length > MAX_EVIDENCE) problems.push({ name: "evidence", message: `Choose up to ${MAX_EVIDENCE} photos or videos.` });
    for (const f of files) {
      const video = f.type.startsWith("video/");
      if (!EVIDENCE_TYPES.includes(f.type)) problems.push({ name: "evidence", message: `${f.name}: only photos (jpg, png, webp) and videos (mp4, webm, mov).` });
      else if (f.size > (video ? 50 : 8) * 1024 * 1024) problems.push({ name: "evidence", message: `${f.name} is too large (${video ? "videos up to 50 MB" : "photos up to 8 MB"}).` });
    }
    if (problems.length) {
      setErrors(problems.slice(0, 1));
      setFocusKey((k) => k + 1);
      return;
    }
    setErrors([]);
    setBusy(true);
    try {
      const res = await refundsApi.request({ orderId: order.id, reason: r, ...(kind ? { reasonKind: kind } : {}) });
      // The request stands even if an upload fails: the buyer is told, and the reason already reached the admin.
      setEvidenceNote("");
      if (files.length) {
        try {
          await refundsApi.addEvidence(res.refund.id, files);
        } catch (e) {
          setEvidenceNote(`Your request was sent, but the photos or videos were not: ${(e as Error).message || "try again"}.`);
        }
      }
      setDone({ amount: Number(res.refund.buyerRefundAmount), policy: res.refund.policy });
      showToast({ tone: "success", title: "Refund requested", detail: "An admin will review it." });
    } catch (e) {
      setRefusal((e as Error).message || "The request was not sent.");
    } finally {
      setBusy(false);
    }
  };

  const gate = authLoading ? "loading" : !user ? "signed-out" : done ? "done" : state.kind === "ready" ? (eligible ? "ready" : "ineligible") : state.kind;

  return (
    <div className="refund" data-refund-ready={gate}>
      <SiteNav />
      <main className="refund-main" id="main">
        <header>
          <h1 className="type-title-1">Request a refund</h1>
          <p className="type-body text-paper-11">For an order you have paid for and not collected.</p>
        </header>

        {gate === "signed-out" && (
          <StateBlock variant="empty" title="Log in to ask for a refund" action={{ label: "Log in", href: `/auth/login?next=${encodeURIComponent(`/refunds/new${orderId ? `?orderId=${orderId}` : ""}`)}` }} data-refund-state="signed-out">
            Refunds are for your own orders.
          </StateBlock>
        )}
        {(gate === "loading" || state.kind === "loading") && user && <DetailSkeleton />}
        {gate === "none" && (
          <StateBlock variant="empty" title="Choose an order first" action={{ label: "Go to orders", href: "/history" }} data-refund-state="none">
            Open Orders and press Request a refund on the order you mean.
          </StateBlock>
        )}
        {gate === "notfound" && (
          <StateBlock variant="not-found" title="We could not find that order" action={{ label: "Go to orders", href: "/history" }} data-refund-state="notfound">
            It may belong to another account.
          </StateBlock>
        )}
        {gate === "failed" && state.kind === "failed" && (
          <StateBlock variant={variantOf(state.error)} title="The order did not load" reason={reasonOf(state.error)} action={{ label: "Try again", onClick: () => setN((x) => x + 1) }} data-refund-state="failed" />
        )}

        {order && gate === "ineligible" && (
          <StateBlock variant="empty" title={order.refund ? "A refund was already requested" : "This order cannot be refunded here"} action={{ label: "Go to orders", href: "/history" }} data-refund-state="ineligible">
            {order.refund ? "You can follow it from your orders." : "Refunds can be requested while an order is waiting at its locker."}
          </StateBlock>
        )}

        {done && (
          <section className="refund-done surface-raised" aria-live="polite" data-refund-done={done.policy}>
            <h2 className="type-title-2">Refund requested</h2>
            <p className="type-body">{done.policy === "DENY" ? "This order is past the refund window, so no amount is due. An admin will still look at it." : `You get ${formatPeso(done.amount)} back if it is approved.`}</p>
            {evidenceNote && (
              <p role="alert" className="type-body-sm text-critical-11" data-refund-evidence-failed="">
                {evidenceNote}
              </p>
            )}
            <ButtonLink href="/history" size="lg" data-refund-back="">
              Back to orders
            </ButtonLink>
          </section>
        )}

        {order && eligible && !done && preview && (
          <>
            <section className="refund-receipt surface-raised" data-refund-order={order.id}>
              <div className="refund-photo">
                <ItemPhoto src={order.item?.imageUrl ?? null} title={order.item?.title ?? "Item"} category={order.item?.category} ratio="thumb" />
              </div>
              <div className="refund-receipt-text">
                <p className="type-body font-semibold">{order.item?.title ?? "Your order"}</p>
                <p className="type-body-sm text-paper-11">
                  Paid {formatPeso(amount)} · {new Date(order.createdAt).toLocaleString("en-PH", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Manila" })}
                </p>
              </div>
            </section>

            <section className="refund-policy surface-raised" role="status" data-refund-policy={preview.policy}>
              <p className="type-body font-semibold">
                {WORD[preview.policy]}
                {preview.policy !== "DENY" && <span className="tnum"> ({formatPeso(amount * preview.pct)})</span>} if you ask now.
              </p>
              <p className="type-body-sm text-paper-11">
                {preview.policy === "DENY"
                  ? "More than 24 hours have passed since you paid."
                  : `In ${hoursWord(preview.hoursToNext)} it becomes ${preview.next}. The server works out the final amount when it receives your request.`}
              </p>
            </section>

            <FormLayout
              onSubmit={(e) => {
                e.preventDefault();
                void submit();
              }}
              aria-label="Request a refund"
              noValidate
              data-refund-form=""
            >
              <ErrorSummary errors={errors} message={refusal} focusKey={focusKey} />
              <FormSection legend="What went wrong?">
                <FormField>
                  <Select
                    label="What kind of problem"
                    name="reasonKind"
                    value={kind}
                    onChange={(e) => setKind(e.target.value as RefundReasonKind | "")}
                    options={[{ value: "", label: "Choose one (optional)" }, ...KINDS.map((k) => ({ value: k, label: REASON_KIND_WORD[k] }))]}
                    data-refund-kind=""
                  />
                </FormField>
                <FormField>
                  <TextArea label="Reason" name="reason" value={reason} onChange={(e) => setReason(e.target.value)} rows={4} maxChars={500} hint="At least 10 characters. An admin reads this, and so does the seller." error={errors.find((x) => x.name === "reason")?.message} />
                </FormField>
                <FormField>
                  <label className="topup-proof-file" data-refund-evidence={files.length}>
                    <span className="type-body font-semibold">Photos or videos (optional, up to {MAX_EVIDENCE})</span>
                    <span className="type-body-sm text-paper-11">Show the problem: a crack, a missing part, the wrong item. Photos up to 8 MB, videos up to 50 MB.</span>
                    <input
                      type="file"
                      name="evidence"
                      multiple
                      accept={EVIDENCE_TYPES.join(",")}
                      disabled={busy}
                      onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
                      data-refund-evidence-input=""
                    />
                    {files.length > 0 && (
                      <span className="type-body-sm" data-refund-evidence-chosen="">
                        {files.map((f) => f.name).join(", ")}
                      </span>
                    )}
                    {errors.find((x) => x.name === "evidence") && (
                      <span role="alert" className="type-body-sm text-critical-11" data-refund-evidence-error="">
                        {errors.find((x) => x.name === "evidence")?.message}
                      </span>
                    )}
                  </label>
                </FormField>
              </FormSection>
              <FormActions>
                <ButtonLink href="/history" variant="secondary">
                  Cancel
                </ButtonLink>
                <Button type="submit" size="lg" loading={busy} data-refund-submit="">
                  Send request
                </Button>
              </FormActions>
            </FormLayout>

            <section aria-labelledby="refund-after" className="refund-after">
              <h2 id="refund-after" className="type-title-3">
                What happens next
              </h2>
              <ol className="refund-steps">
                {AFTER.map((s, i) => (
                  <li key={s.title} className="refund-step">
                    <span className="refund-step-n tnum">{i + 1}</span>
                    <span>
                      <span className="type-body font-semibold block">{s.title}</span>
                      <span className="type-body-sm text-paper-11">{s.body}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
