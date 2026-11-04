"use client";

// Reference: design/references/components/cashout-form/
//
// The cash-out request. The amount is the hero with the available balance under it and the destination a
// choice of cards (Outpay Withdraw Money, ref-01); after the request, a head with the title and the figure
// large over plain label/value rows (Funds Received, ref-02). The wallet is debited at once and a person
// sends the money later (docs/decisions/manual-money-only.md): nothing here says "sent", "paid" or
// "withdrawn", and it says the amount returns if the request is denied. Styles in cashout-form.css.

import { useCallback, useEffect, useRef, useState } from "react";

import { Button, ButtonLink } from "@/components/button/button";
import { Chip, ChipGroup } from "@/components/chip/chip";
import { RadioGroup } from "@/components/choice/choice";
import { ErrorSummary, FormActions, FormField, FormLayout, type FormErrorItem } from "@/components/form-layout/form-layout";
import { formatPeso } from "@/components/price/price";
import { StateBlock, isOffline, reasonOf, variantOf } from "@/components/state-block/state-block";
import { TextField } from "@/components/text-field/text-field";
import { walletApi, type ApiCashoutRequest } from "@/lib/api-client";

import "./cashout-form.css";

export const WALLET_HREF = "/wallet";
export const MIN_CASHOUT = 100;
export const MAX_CASHOUT = 50000;

export type CashoutMethod = "GCASH" | "MAYA" | "BANK";
export const METHODS: { value: CashoutMethod; label: string; hint: string; number: string }[] = [
  { value: "GCASH", label: "GCash", hint: "To a GCash number", number: "GCash number" },
  { value: "MAYA", label: "Maya", hint: "To a Maya number", number: "Maya number" },
  { value: "BANK", label: "Bank", hint: "To a bank account", number: "Account number" },
];
const methodOf = (v: string) => METHODS.find((m) => m.value === v);

export interface CashoutBody {
  amount: number;
  method: CashoutMethod;
  accountNumber: string;
  accountName: string;
}

const pesos0 = (n: number) => formatPeso(n).replace(/\.00$/, "");

/** The most that can be asked for now: the lesser of the balance and the limit, in whole centavos. */
export const mostAllowed = (balance: number) => Math.floor(Math.min(balance, MAX_CASHOUT) * 100) / 100;

/** The typed amount in pesos, or why it cannot be one. */
export function parseAmount(raw: string, balance: number): { pesos: number } | { error: string } {
  const text = raw.replace(/[,\s]/g, "").replace(/^₱/, "");
  if (!text) return { error: "Enter how much you want to cash out" };
  if (!/^\d+(\.\d+)?$/.test(text)) return { error: "Enter the amount in numbers, like 500 or 500.50" };
  if (/\.\d{3,}$/.test(text)) return { error: "Use at most two decimal places, like 500.50" };
  const pesos = Number(text);
  if (pesos < MIN_CASHOUT) return { error: `Enter at least ${pesos0(MIN_CASHOUT)}` };
  if (pesos > MAX_CASHOUT) return { error: `Enter ${pesos0(MAX_CASHOUT)} or less` };
  if (pesos > balance) return { error: `You have ${formatPeso(balance)} available` };
  return { pesos };
}

export interface CashoutFormProps {
  /** Pesos available in the wallet now. */
  balance: number;
  /** Sends the request. Throws the API's refusal. */
  onRequest: (body: CashoutBody) => Promise<{ request: ApiCashoutRequest }>;
  initial?: Partial<{ amount: string; method: CashoutMethod; accountNumber: string; accountName: string }>;
  /** Draws the form with its request already sent (the harness). */
  received?: ApiCashoutRequest;
  className?: string;
  [data: `data-${string}`]: string | undefined;
}

export function CashoutForm({ balance, onRequest, initial = {}, received: held, className = "", ...data }: CashoutFormProps) {
  const [amount, setAmount] = useState(initial.amount ?? "");
  const [method, setMethod] = useState<string>(initial.method ?? "");
  const [number, setNumber] = useState(initial.accountNumber ?? "");
  const [name, setName] = useState(initial.accountName ?? "");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [refusal, setRefusal] = useState("");
  const [busy, setBusy] = useState(false);
  const [focusKey, setFocusKey] = useState(0);
  const [received, setReceived] = useState<ApiCashoutRequest | undefined>(held);
  const [left, setLeft] = useState(balance);
  useEffect(() => setLeft(balance), [balance]);

  const nothing = balance < MIN_CASHOUT;
  const parsed = parseAmount(amount, balance);
  const typed = "pesos" in parsed ? parsed.pesos : undefined;
  const chosen = methodOf(method);

  const clear = (k: string) => setFieldErrors((e) => (e[k] ? { ...e, [k]: "" } : e));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || nothing) return;
    const errs: Record<string, string> = {};
    const check = parseAmount(amount, balance);
    if ("error" in check) errs.amount = check.error;
    if (!chosen) errs.method = "Choose where to send it";
    if (number.trim().length < 5) errs.accountNumber = `Enter the ${chosen ? chosen.number.toLowerCase() : "account number"} (at least 5 characters)`;
    if (name.trim().length < 2) errs.accountName = "Enter the name on the account";
    if (Object.keys(errs).length) {
      setFieldErrors(errs);
      setRefusal("");
      setFocusKey((k) => k + 1);
      return;
    }
    setFieldErrors({});
    setRefusal("");
    setBusy(true);
    try {
      const body: CashoutBody = { amount: (check as { pesos: number }).pesos, method: chosen!.value, accountNumber: number.trim(), accountName: name.trim() };
      const res = await onRequest(body);
      setLeft(Math.round((balance - body.amount) * 100) / 100);
      setReceived(res.request);
    } catch (err) {
      const failure = err as { status?: number; message?: string; errors?: Record<string, string | string[]> };
      const mapped: Record<string, string> = {};
      for (const [k, v] of Object.entries(failure.errors ?? {})) mapped[k] = Array.isArray(v) ? v[0] : v;
      if (failure.status === 400 && Object.keys(mapped).length) setFieldErrors(mapped);
      else setRefusal(isOffline(err) ? "You are offline. Nothing was requested; check your connection and try again." : (failure.message ?? "The request was not made"));
      setFocusKey((k) => k + 1);
    } finally {
      setBusy(false);
    }
  };

  if (received) {
    return (
      <CashoutReceived
        request={received}
        balanceAfter={left}
        onAnother={() => {
          setReceived(undefined);
          setAmount("");
          setNumber("");
          setName("");
          setMethod("");
        }}
        className={className}
        {...data}
      />
    );
  }

  const errors: FormErrorItem[] = (["amount", "method", "accountNumber", "accountName"] as const)
    .filter((k) => fieldErrors[k])
    .map((k) => ({ name: k === "method" ? "method" : k, message: fieldErrors[k] }));
  const most = mostAllowed(balance);

  return (
    <div className={`cashout ${className}`} data-cashout="form" {...data}>
      <FormLayout onSubmit={submit} className="cashout-form" aria-label="Cash-out request">
        <ErrorSummary errors={errors} message={refusal} focusKey={focusKey} />
        {nothing && (
          <p className="type-body cashout-empty" data-cashout-nothing="">
            You need at least {pesos0(MIN_CASHOUT)} in your wallet to cash out. You have {formatPeso(balance)}.
          </p>
        )}
        <FormField width="medium">
          <TextField
            id="amount"
            name="amount"
            label="How much do you want to cash out?"
            hint={`Available ${formatPeso(balance)}. ${pesos0(MIN_CASHOUT)} to ${pesos0(MAX_CASHOUT)} each time`}
            prefix="₱"
            size="lg"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0"
            value={amount}
            disabled={busy || nothing}
            error={fieldErrors.amount || undefined}
            onChange={(e) => {
              setAmount(e.target.value);
              clear("amount");
            }}
          />
        </FormField>
        <ChipGroup label="Quick amount" data-cashout-chips="">
          <Chip
            pressed={typed !== undefined && typed === most}
            disabled={busy || nothing}
            data-cashout-all=""
            onClick={() => {
              setAmount(String(most));
              clear("amount");
            }}
          >
            Cash out all
          </Chip>
        </ChipGroup>
        <RadioGroup
          legend="Send it to"
          name="method"
          variant="cards"
          value={method}
          onValueChange={(v) => {
            setMethod(v);
            clear("method");
          }}
          options={METHODS.map((m) => ({ value: m.value, label: m.label, hint: m.hint, disabled: busy || nothing }))}
          error={fieldErrors.method || undefined}
          data-cashout-methods=""
        />
        <FormField width="medium">
          <TextField
            id="accountNumber"
            name="accountNumber"
            label={chosen?.number ?? "Account number"}
            inputMode="numeric"
            autoComplete="off"
            value={number}
            disabled={busy || nothing}
            error={fieldErrors.accountNumber || undefined}
            onChange={(e) => {
              setNumber(e.target.value);
              clear("accountNumber");
            }}
          />
        </FormField>
        <FormField width="medium">
          <TextField
            id="accountName"
            name="accountName"
            label="Name on the account"
            autoComplete="off"
            value={name}
            disabled={busy || nothing}
            error={fieldErrors.accountName || undefined}
            onChange={(e) => {
              setName(e.target.value);
              clear("accountName");
            }}
          />
        </FormField>
        <FormActions>
          <Button type="submit" size="lg" loading={busy} disabled={nothing} data-cashout-submit="">
            Request cash-out
          </Button>
        </FormActions>
      </FormLayout>

      <aside className="cashout-summary" aria-label="Summary" data-cashout-summary="">
        <p className="cashout-summary-label">You will cash out</p>
        <p className="cashout-summary-figure" data-summary-amount={typed !== undefined ? typed.toFixed(2) : ""}>
          {typed !== undefined ? formatPeso(typed) : "₱ —"}
        </p>
        <dl className="cashout-rows">
          <div>
            <dt>Wallet balance after</dt>
            <dd data-summary-after="">{typed !== undefined ? formatPeso(Math.round((balance - typed) * 100) / 100) : formatPeso(balance)}</dd>
          </div>
        </dl>
        <p className="type-body-sm cashout-note">
          The amount leaves your balance as soon as you ask. An admin sends it to you by hand; if the request is denied, it comes back to your wallet.
        </p>
      </aside>
    </div>
  );
}

// ── received ──────────────────────────────────────────────────────────────────

export function CashoutReceived({
  request,
  balanceAfter,
  onAnother,
  className = "",
  ...data
}: {
  request: ApiCashoutRequest;
  balanceAfter?: number;
  onAnother?: () => void;
  className?: string;
  [data: `data-${string}`]: string | undefined;
}) {
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => head.current?.focus(), []);
  const m = methodOf(request.method);

  return (
    <section className={`cashout-received ${className}`} data-cashout="received" data-request-id={request.id} aria-labelledby="cashout-received-title" {...data}>
      <div className="cashout-panel">
        <h2 id="cashout-received-title" ref={head} tabIndex={-1} className="type-title-2" data-received-title="">
          Cash-out requested
        </h2>
        <p className="cashout-panel-figure" data-received-amount="">
          {formatPeso(Number(request.amount))}
        </p>
        <p className="type-body cashout-panel-sub">to {m?.label ?? request.method}, waiting for an admin to send it</p>
      </div>
      <dl className="cashout-rows" data-received-rows="">
        <div>
          <dt>Method</dt>
          <dd>{m?.label ?? request.method}</dd>
        </div>
        <div>
          <dt>{m?.number ?? "Account number"}</dt>
          <dd>{request.accountNumber}</dd>
        </div>
        <div>
          <dt>Name on the account</dt>
          <dd>{request.accountName}</dd>
        </div>
        <div>
          <dt>Status</dt>
          <dd>Waiting for an admin to send it</dd>
        </div>
        {balanceAfter !== undefined && (
          <div>
            <dt>Wallet balance now</dt>
            <dd data-received-balance="">{formatPeso(balanceAfter)}</dd>
          </div>
        )}
        <div>
          <dt>Request ID</dt>
          <dd className="cashout-id">{request.id}</dd>
        </div>
      </dl>
      <p className="type-body">The amount has left your balance and is held for this request. If an admin denies it, it returns to your wallet.</p>
      <div className="cashout-received-actions">
        <ButtonLink href={WALLET_HREF} data-received-wallet="">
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

/** Reads the balance, then sends real requests (GET /api/wallet/balance, POST /api/wallet/cashout). */
export function LiveCashoutForm(props: { className?: string }) {
  const [balance, setBalance] = useState<number>();
  const [error, setError] = useState<unknown>();
  const [retrying, setRetrying] = useState(false);

  const load = useCallback(async () => {
    try {
      setBalance(Number((await walletApi.balance()).balance));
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
        title="The cash-out form did not load"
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
  if (balance === undefined) return <p className="type-body-sm text-paper-11" data-cashout="loading">Loading the cash-out form…</p>;
  return <CashoutForm balance={balance} onRequest={(b) => walletApi.requestCashout(b)} {...props} data-live-cashout="" />;
}
