"use client";

// Reference: design/references/components/top-up-form/
//
// The GCash top-up request. One amount line with the peso sign in front and the limits under it, quick
// amount chips, one primary action (Simple Top Up, ref-01); then the reference is the headline of the
// result, over the account to pay and what happens next (GOV.UK confirmation, ref-02). Only an admin's
// approval credits the wallet (docs/decisions/manual-money-only.md): nothing here says "paid", "added"
// or "credited", and nothing implies a payment provider. Amounts go to the API in centavos.
// Styles in top-up-form.css.

import { useCallback, useEffect, useRef, useState } from "react";

import { Button, ButtonLink } from "@/components/button/button";
import { Chip, ChipGroup } from "@/components/chip/chip";
import { CodeChars, CopyCodeButton, isCode } from "@/components/code-display/code-display";
import { ErrorSummary, FormActions, FormField, FormLayout, type FormErrorItem } from "@/components/form-layout/form-layout";
import { formatPeso } from "@/components/price/price";
import { StateBlock, isOffline, reasonOf, variantOf } from "@/components/state-block/state-block";
import { TextField } from "@/components/text-field/text-field";
import { paymentsApi, walletApi, type ApiPaymentOptions, type ApiTopUpResponse } from "@/lib/api-client";

import { PayToPanel, ProofForm, type PayTo } from "./proof-form";

import "./top-up-form.css";

export const WALLET_HREF = "/wallet";
export const PRESETS = [100, 200, 500, 1000, 2000, 5000] as const;

export type TopUpOptions = Pick<ApiPaymentOptions, "minAmount" | "maxAmount"> &
  Partial<Pick<ApiPaymentOptions, "channel" | "accountName" | "accountNumber" | "confirmWindow" | "qrUrl">>;

const pesos0 = (n: number) => formatPeso(n).replace(/\.00$/, "");

/** The typed amount in pesos, or why it cannot be one. */
export function parseAmount(raw: string, o: Pick<TopUpOptions, "minAmount" | "maxAmount">): { pesos: number } | { error: string } {
  const text = raw.replace(/[,\s]/g, "").replace(/^₱/, "");
  if (!text) return { error: "Enter how much you want to add" };
  if (!/^\d+(\.\d+)?$/.test(text)) return { error: "Enter the amount in numbers, like 500 or 500.50" };
  if (/\.\d{3,}$/.test(text)) return { error: "Use at most two decimal places, like 500.50" };
  const pesos = Number(text);
  if (pesos < o.minAmount) return { error: `Enter at least ${pesos0(o.minAmount)}` };
  if (pesos > o.maxAmount) return { error: `Enter ${pesos0(o.maxAmount)} or less` };
  return { pesos };
}

export interface TopUpFormProps {
  options: TopUpOptions;
  /** Sends the request; the amount is in centavos. Throws the API's refusal. */
  onRequest: (centavos: number) => Promise<ApiTopUpResponse>;
  initialAmount?: string;
  /** Draws the form with its request already sent (the harness). */
  receipt?: ApiTopUpResponse;
  /** Phase 5E E6.2: sends the GCash proof for the request just made (the receipt shows the form when given). */
  onProof?: (topUpId: string, gcashReference: string, screenshot: File) => Promise<void>;
  className?: string;
  [data: `data-${string}`]: string | undefined;
}

export function TopUpForm({ options, onRequest, initialAmount = "", receipt: held, onProof, className = "", ...data }: TopUpFormProps) {
  const [amount, setAmount] = useState(initialAmount);
  const [fieldError, setFieldError] = useState("");
  const [refusal, setRefusal] = useState("");
  const [busy, setBusy] = useState(false);
  const [focusKey, setFocusKey] = useState(0);
  const [receipt, setReceipt] = useState<ApiTopUpResponse | undefined>(held);

  const presets = PRESETS.filter((p) => p >= options.minAmount && p <= options.maxAmount);
  const parsed = parseAmount(amount, options);
  const typed = "pesos" in parsed ? parsed.pesos : undefined;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const check = parseAmount(amount, options);
    if ("error" in check) {
      setFieldError(check.error);
      setRefusal("");
      setFocusKey((k) => k + 1);
      return;
    }
    setFieldError("");
    setRefusal("");
    setBusy(true);
    try {
      setReceipt(await onRequest(Math.round(check.pesos * 100)));
    } catch (err) {
      const failure = err as { status?: number; message?: string; errors?: { amount?: string | string[] } };
      const reason = failure.errors?.amount;
      if (failure.status === 400 && reason) setFieldError(Array.isArray(reason) ? reason[0] : reason);
      else setRefusal(isOffline(err) ? "You are offline. Nothing was requested; check your connection and try again." : (failure.message ?? "The request was not made"));
      setFocusKey((k) => k + 1);
    } finally {
      setBusy(false);
    }
  };

  if (receipt) {
    return (
      <TopUpReceipt
        receipt={receipt}
        qrUrl={options.qrUrl}
        onProof={onProof ? (ref, file) => onProof(receipt.id, ref, file) : undefined}
        onAnother={() => {
          setReceipt(undefined);
          setAmount("");
        }}
        className={className}
        {...data}
      />
    );
  }

  const errors: FormErrorItem[] = fieldError ? [{ name: "amount", message: fieldError }] : [];
  return (
    <div className={`topup ${className}`} data-top-up="form" {...data}>
      <FormLayout onSubmit={submit} className="topup-form" aria-label="Top up request">
        <ErrorSummary errors={errors} message={refusal} focusKey={focusKey} />
        <FormField width="medium">
          <TextField
            id="amount"
            name="amount"
            label="How much do you want to add?"
            hint={`${pesos0(options.minAmount)} to ${pesos0(options.maxAmount)}`}
            prefix="₱"
            size="lg"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0"
            value={amount}
            disabled={busy}
            error={fieldError || undefined}
            onChange={(e) => setAmount(e.target.value)}
          />
        </FormField>
        <ChipGroup label="Quick amounts" data-top-up-chips="">
          {presets.map((p) => (
            <Chip
              key={p}
              pressed={typed === p}
              disabled={busy}
              data-preset={String(p)}
              onClick={() => {
                setAmount(String(p));
                setFieldError("");
              }}
            >
              {pesos0(p)}
            </Chip>
          ))}
        </ChipGroup>
        <FormActions>
          <Button type="submit" size="lg" loading={busy} data-top-up-submit="">
            Get payment steps
          </Button>
        </FormActions>
      </FormLayout>

      <aside className="topup-summary" aria-label="Summary" data-top-up-summary="">
        <p className="topup-summary-label">You will send</p>
        <p className="topup-summary-figure" data-summary-amount={typed !== undefined ? typed.toFixed(2) : ""}>
          {typed !== undefined ? formatPeso(typed) : "₱ —"}
        </p>
        <dl className="topup-rows">
          {options.accountName && (
            <div>
              <dt>{options.channel ?? "GCash"} account</dt>
              <dd>
                {options.accountName}
                {options.accountNumber ? `, ${options.accountNumber}` : ""}
              </dd>
            </div>
          )}
          {options.confirmWindow && (
            <div>
              <dt>Approval</dt>
              <dd>{options.confirmWindow}</dd>
            </div>
          )}
        </dl>
        <p className="type-body-sm topup-note">Your balance changes only when an admin approves your request.</p>
      </aside>
    </div>
  );
}

// ── receipt ───────────────────────────────────────────────────────────────────

export function TopUpReceipt({
  receipt,
  onAnother,
  qrUrl,
  onProof,
  proofSent: sentAlready = false,
  className = "",
  ...data
}: {
  receipt: ApiTopUpResponse;
  onAnother?: () => void;
  /** Phase 5E E6.2: the shop's GCash QR, shown with the amount and account. */
  qrUrl?: string | null;
  /** Phase 5E E6.2: sends the GCash proof; the receipt shows the proof form when given. */
  onProof?: (gcashReference: string, screenshot: File) => Promise<void>;
  /** Draws the receipt with its proof already sent (the harness). */
  proofSent?: boolean;
  className?: string;
  [data: `data-${string}`]: string | undefined;
}) {
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => head.current?.focus(), []);
  const ref = receipt.checkoutSessionId;
  const i = receipt.instructions;
  const shown = useRef<HTMLDivElement>(null);
  const prefixed = /^UT-/.test(ref) && isCode(ref.slice(3));
  const [proofSent, setProofSent] = useState(sentAlready);
  const payTo: PayTo = { channel: i.channel, accountName: i.accountName, accountNumber: i.accountNumber, qrUrl };

  return (
    <section className={`topup-receipt ${className}`} data-top-up="receipt" data-receipt-reference={ref} aria-labelledby="topup-receipt-title" {...data}>
      <div className="topup-panel">
        <h2 id="topup-receipt-title" ref={head} tabIndex={-1} className="type-title-2" data-receipt-title="">
          Send {formatPeso(Number(receipt.amount))} by {i.channel}
        </h2>
        <p className="topup-panel-label">Put this reference in the note</p>
        <div ref={shown} className="topup-ref" data-receipt-ref="">
          {prefixed ? (
            <span data-code-text="">
              <span className="topup-ref-prefix">UT-</span>
              <CodeChars code={ref.slice(3)} size="lg" />
            </span>
          ) : (
            <strong data-code-text="" className="topup-ref-plain">
              {ref}
            </strong>
          )}
        </div>
        <CopyCodeButton code={ref} target={shown} />
      </div>

      <h3 className="type-title-3">What happens next</h3>
      <PayToPanel amount={Number(receipt.amount)} payTo={payTo} data-receipt-rows="" />
      {onProof &&
        (proofSent ? (
          <p className="type-body font-semibold" role="status" data-receipt-proof="sent">
            Proof sent. An admin checks it against {i.channel} {i.confirmWindow}; your balance changes when they approve it.
          </p>
        ) : (
          <section className="topup-proof" aria-labelledby="topup-proof-title" data-receipt-proof="form">
            <h3 id="topup-proof-title" className="type-title-4">
              When you have paid, send the proof
            </h3>
            <ProofForm
              data-proof-for={receipt.id}
              onSend={async (gcashRef, file) => {
                await onProof(gcashRef, file);
                setProofSent(true);
              }}
            />
          </section>
        ))}
      <p className="type-body">
        Approval: {i.confirmWindow}. Your balance changes when an admin approves it. Until then it shows under “Waiting for approval” in your wallet.
      </p>
      <div className="topup-receipt-actions">
        <ButtonLink href={WALLET_HREF} data-receipt-wallet="">
          Back to wallet
        </ButtonLink>
        {onAnother && (
          <Button variant="ghost" onClick={onAnother}>
            Request another
          </Button>
        )}
      </div>
    </section>
  );
}

// ── live ──────────────────────────────────────────────────────────────────────

/** Reads the payment options, then sends real requests (GET /api/wallet/payment-options, POST /api/wallet/top-up). */
export function LiveTopUpForm(props: { className?: string }) {
  const [options, setOptions] = useState<ApiPaymentOptions>();
  const [error, setError] = useState<unknown>();
  const [retrying, setRetrying] = useState(false);

  const load = useCallback(async () => {
    try {
      setOptions(await walletApi.paymentOptions());
      setError(undefined);
    } catch (e) {
      setError(e);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  if (error) {
    return (
      <StateBlock
        variant={variantOf(error)}
        title="The top-up form did not load"
        reason={reasonOf(error)}
        action={{
          label: "Try again",
          busy: retrying,
          onClick: () => {
            setRetrying(true);
            void load().finally(() => setRetrying(false));
          },
        }}
      />
    );
  }
  if (!options) return <p className="type-body-sm text-paper-11" data-top-up="loading">Loading the top-up form…</p>;
  return (
    <TopUpForm
      options={options}
      onRequest={(c) => walletApi.topUp({ amount: c })}
      onProof={async (id, gcashRef, file) => {
        await paymentsApi.topUpProof(id, gcashRef, file);
      }}
      {...props}
      data-live-topup=""
    />
  );
}
