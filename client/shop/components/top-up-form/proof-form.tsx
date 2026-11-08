"use client";

// Reference: design/references/components/top-up-form/
//
// Phase 5E E6.2 (docs/decisions/gcash-qr-and-proofs.md): paying by GCash with a proof, EngiRent's flow in the top-up form's own
// language. The shop's GCash QR and account beside the amount (the form's summary panel: ref-01's "you will send"), then the
// GCash reference number and a screenshot of the receipt, one action. Nothing here says "paid" or "credited": an admin checks the
// proof first. A rejected proof says why above the form, so the payer can fix it and send again.

import { useState } from "react";

import { Button } from "@/components/button/button";
import { ErrorSummary, FormActions, FormField, FormLayout, type FormErrorItem } from "@/components/form-layout/form-layout";
import { formatPeso } from "@/components/price/price";
import { isOffline } from "@/components/state-block/state-block";
import { TextField } from "@/components/text-field/text-field";
import type { ApiPaymentOptions } from "@/lib/api-client";

import "./top-up-form.css";

export type PayTo = Pick<ApiPaymentOptions, "channel" | "accountName" | "accountNumber"> & { qrUrl?: string | null };

/** Spaces and dashes out, as the API stores it: "1029 384 756 123" → "1029384756123". */
export function cleanReference(raw: string) {
  return raw.replace(/[\s-]/g, "").toUpperCase();
}

/** The QR and the account to send to, with the amount: what a payer needs open beside the GCash app. */
export function PayToPanel({
  amount,
  payTo,
  className = "",
  ...data
}: {
  amount: number;
  payTo: PayTo;
  className?: string;
  [data: `data-${string}`]: string | undefined;
}) {
  return (
    <div className={`topup-payto ${className}`} data-pay-to={payTo.qrUrl ? "qr" : "number"} {...data}>
      {payTo.qrUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="topup-qr" src={payTo.qrUrl} alt={`The shop's ${payTo.channel} QR code`} data-pay-qr="" />
      )}
      <dl className="topup-rows">
        <div>
          <dt>Send</dt>
          <dd className="tnum" data-pay-amount="">{formatPeso(amount)}</dd>
        </div>
        <div>
          <dt>{payTo.qrUrl ? `Scan with ${payTo.channel}, or send to` : "Send it to"}</dt>
          <dd>
            {payTo.accountName ?? `The shop's ${payTo.channel} account`}
            {payTo.accountNumber ? `, ${payTo.accountNumber}` : ""}
          </dd>
        </div>
      </dl>
    </div>
  );
}

export interface ProofFormProps {
  /** Sends the proof; throws the API's refusal (400 with field errors, 409 when one already waits). */
  onSend: (gcashReference: string, screenshot: File) => Promise<void>;
  /** Why the last proof was not accepted: shown first, so the payer fixes it. */
  rejectedReason?: string | null;
  submitLabel?: string;
  className?: string;
  [data: `data-${string}`]: string | undefined;
}

export function ProofForm({ onSend, rejectedReason, submitLabel = "Send the proof", className = "", ...data }: ProofFormProps) {
  const [reference, setReference] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<FormErrorItem[]>([]);
  const [refusal, setRefusal] = useState("");
  const [busy, setBusy] = useState(false);
  const [focusKey, setFocusKey] = useState(0);
  const errorOf = (name: string) => errors.find((e) => e.name === name)?.message;

  const fail = (list: FormErrorItem[], message = "") => {
    setErrors(list);
    setRefusal(message);
    setFocusKey((k) => k + 1);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const ref = cleanReference(reference);
    const list: FormErrorItem[] = [];
    if (!/^[A-Z0-9]{6,30}$/.test(ref)) list.push({ name: "gcashReference", message: "Enter the reference number from your GCash receipt" });
    if (!file) list.push({ name: "proof", message: "Choose the screenshot of your GCash receipt" });
    else if (!/^image\/(jpeg|png|webp)$/.test(file.type)) list.push({ name: "proof", message: "Choose a JPG, PNG or WebP screenshot" });
    if (list.length) return fail(list);
    setBusy(true);
    setErrors([]);
    setRefusal("");
    try {
      await onSend(ref, file!);
    } catch (err) {
      const f = err as { status?: number; message?: string; errors?: Record<string, string | string[]> };
      const fields = Object.entries(f.errors ?? {}).map(([name, m]) => ({ name, message: Array.isArray(m) ? m[0] : m }));
      if (f.status === 400 && fields.length) fail(fields);
      else fail([], isOffline(err) ? "You are offline. Nothing was sent; check your connection and try again." : (f.message ?? "The proof was not sent"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`topup-proof ${className}`} data-proof-form="" {...data}>
      {rejectedReason && (
        <p className="topup-proof-rejected type-body-sm" role="status" data-proof-rejected="">
          <strong>Your last proof was not accepted:</strong> {rejectedReason}
        </p>
      )}
      <FormLayout onSubmit={submit} className="topup-form" aria-label="Send your GCash proof">
        <ErrorSummary errors={errors} message={refusal} focusKey={focusKey} />
        <FormField width="medium">
          <TextField
            id={`gcash-ref-${data["data-proof-for"] ?? "x"}`}
            name="gcashReference"
            label="GCash reference number"
            hint="The 13 digits under Ref No. on your receipt"
            inputMode="numeric"
            autoComplete="off"
            value={reference}
            disabled={busy}
            error={errorOf("gcashReference")}
            onChange={(e) => setReference(e.target.value)}
          />
        </FormField>
        <FormField>
          <label className="topup-proof-file" data-proof-file={file ? "chosen" : "none"}>
            <span className="type-body font-semibold">Screenshot of the receipt</span>
            <span className="type-body-sm text-paper-11">The GCash screen that shows the amount and the reference number.</span>
            <input type="file" name="proof" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            {errorOf("proof") && (
              <span role="alert" className="type-body-sm text-critical-11" data-proof-file-error="">
                {errorOf("proof")}
              </span>
            )}
          </label>
        </FormField>
        <FormActions>
          <Button type="submit" loading={busy} data-proof-submit="">
            {submitLabel}
          </Button>
        </FormActions>
      </FormLayout>
    </div>
  );
}
