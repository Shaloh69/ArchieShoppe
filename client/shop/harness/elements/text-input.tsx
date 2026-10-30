"use client";

// Reference: design/references/shop/elements/text-input/
//
// The shop's text fields on their own (Phase 5D): the three sizes beside a button of the same
// size (M3 anatomy, ref-01), every state with hint, error and optional (GOV.UK error, ref-02),
// the ₱ amount with its attached prefix (ref-02), the password's Show / Hide (ref-03), search with
// its magnifier and clear (Radix, ref-05), the text area that counts (GOV.UK, ref-04) and the one
// field look on every paper (Radix surface, ref-06). With ?live=1, two live cells post to the real
// API: a register form whose errors come back from the server onto their fields, and a search
// whose count comes from GET /api/items (the works spec drives both).
import { useEffect, useRef, useState, type FormEvent } from "react";

import { Button, type ButtonSize } from "@/components/button/button";
import { PasswordField, SearchField, TextArea, TextField, type FieldSize } from "@/components/text-field/text-field";
import { authApi, itemsApi } from "@/lib/api-client";

const SIZES: [FieldSize & ButtonSize, string][] = [
  ["sm", "36 px"],
  ["md", "44 px"],
  ["lg", "52 px"],
];

const PAPERS = [
  ["paper-1", "bg-paper-1"],
  ["paper-2", "bg-paper-2"],
  ["paper-3", "bg-paper-3"],
] as const;

const OVER =
  "The jacket had a torn lining at the left pocket that was not in the photos or the description.";

type FieldErrors = Partial<Record<"fullName" | "email" | "password", string>>;
type Register = { phase: "ready" } | { phase: "sending" } | { phase: "created"; id: string; email: string } | { phase: "failed"; message: string };

function LiveRegister() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [state, setState] = useState<Register>({ phase: "ready" });
  const refs = { fullName: useRef<HTMLInputElement>(null), email: useRef<HTMLInputElement>(null), password: useRef<HTMLInputElement>(null) };

  // The first field the server refused gets focus, so the next key goes where the fix is.
  useEffect(() => {
    const first = (["fullName", "email", "password"] as const).find((k) => errors[k]);
    if (first) refs[first].current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [errors]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setState({ phase: "sending" });
    try {
      const { user } = await authApi.register({ fullName, email, password, role: "BUYER" });
      setErrors({});
      setState({ phase: "created", id: user.id, email: user.email });
    } catch (err) {
      const { status, errors: fields, message } = err as Error & { status?: number; errors?: Record<string, string[]> };
      if (status === 409) setErrors({ email: message });
      else if (fields) setErrors({ fullName: fields.fullName?.[0], email: fields.email?.[0], password: fields.password?.[0] });
      else setErrors({});
      setState(status === 409 || fields ? { phase: "ready" } : { phase: "failed", message });
    }
  };

  return (
    <form noValidate onSubmit={submit} className="surface-raised rounded-card flex flex-col gap-sp-4 p-sp-5" data-live-register={state.phase}>
      <TextField ref={refs.fullName} label="Full name" autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} error={errors.fullName} data-live="fullName" />
      <TextField ref={refs.email} label="Email" type="email" autoComplete="email" hint="Your school email, e.g. 2101234@uclm.edu.ph" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} data-live="email" />
      <PasswordField ref={refs.password} label="Password" autoComplete="new-password" hint="At least 8 characters" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} data-live="password" />
      <Button type="submit" loading={state.phase === "sending"} data-live-submit="">
        Create account
      </Button>
      {state.phase === "created" && (
        <p className="type-body" data-live-created={state.id}>
          Account made for <strong>{state.email}</strong>.
        </p>
      )}
      {state.phase === "failed" && (
        <p role="alert" className="type-body text-critical-11">
          {state.message}
        </p>
      )}
    </form>
  );
}

function LiveSearch() {
  const [term, setTerm] = useState("");
  const [result, setResult] = useState<{ term: string; total: number } | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const { total } = await itemsApi.browse({ search: term, limit: "1" });
    setResult({ term, total });
  };

  return (
    <form role="search" onSubmit={submit} className="surface-raised rounded-card flex flex-col gap-sp-3 p-sp-5">
      <SearchField label="Search the shop" placeholder="Jacket, calculator, Nike…" value={term} onChange={(e) => setTerm(e.target.value)} data-live="search" />
      {result && (
        <p className="type-body" aria-live="polite" data-live-total={result.total} data-live-term={result.term}>
          {result.total} {result.total === 1 ? "item matches" : "items match"} “{result.term}”.
        </p>
      )}
    </form>
  );
}

function SubmitCounter() {
  const [sent, setSent] = useState(0);
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setSent((n) => n + 1);
      }}
      className="surface-raised rounded-card flex flex-col gap-sp-3 p-sp-5"
    >
      <PasswordField label="Password" defaultValue="campus-locker" data-submit-password="" />
      <div className="flex items-center gap-sp-3">
        <Button type="submit" variant="secondary" data-submit="">
          Sign in
        </Button>
        <output className="type-body-sm tnum text-paper-11" data-sent="">
          {sent}
        </output>
      </div>
    </form>
  );
}

export default function TextInputHarness() {
  const [liveMode, setLiveMode] = useState(false);
  useEffect(() => setLiveMode(new URLSearchParams(window.location.search).get("live") === "1"), []);

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop elements</p>
        <h1 className="type-title-1 mb-sp-3">Text fields</h1>
        <p className="type-body text-paper-11">
          One field look: an edge on paper, the label always above it. When something is wrong the
          reason sits between the label and the field, and the edge turns brick. Text is 16 px at
          every size, so a phone never zooms in.
        </p>
      </header>

      {liveMode && (
        <section aria-labelledby="live" className="mb-sp-8 grid max-w-3xl gap-sp-4 md:grid-cols-2">
          <h2 id="live" className="type-title-2 md:col-span-2">Live: the real API</h2>
          <LiveRegister />
          <LiveSearch />
        </section>
      )}

      <section aria-labelledby="sizes" className="mb-sp-8 max-w-3xl">
        <h2 id="sizes" className="type-title-2 mb-sp-4">Sizes, beside a button</h2>
        <ul className="surface-raised rounded-card divide-y divide-paper-5 px-sp-4">
          {SIZES.map(([size, px]) => (
            <li key={size} className="flex items-end gap-sp-3 py-sp-4" data-size-row={size}>
              <TextField size={size} label={`${size} · ${px}`} placeholder="e.g. Denim jacket" className="flex-1" data-size-field={size} />
              <Button size={size} data-size-button={size}>
                Add
              </Button>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="states" className="mb-sp-8">
        <h2 id="states" className="type-title-2 mb-sp-4">States</h2>
        <div className="surface-raised rounded-card grid gap-sp-5 p-sp-5 md:grid-cols-2 xl:grid-cols-3">
          <TextField label="Title" placeholder="e.g. Denim jacket" data-rest="text" />
          <TextField label="Title" defaultValue="Levi’s denim jacket, size M" data-cell="filled" />
          <TextField label="Course" hint="As it appears on your school ID" placeholder="e.g. BS Computer Engineering" optional data-cell="hint" />
          <TextField label="Title" defaultValue="Jk" error="Enter a title of at least 3 characters" data-rest="error" />
          <TextField label="Seller" defaultValue="Juan dela Cruz" disabled data-cell="disabled" />
          <TextField label="Email" type="email" icon="account" placeholder="you@uclm.edu.ph" data-cell="icon" />
        </div>
      </section>

      <section aria-labelledby="amount" className="mb-sp-8">
        <h2 id="amount" className="type-title-2 mb-sp-2">Amounts</h2>
        <p className="type-body-sm mb-sp-4 max-w-2xl text-paper-11">
          The ₱ sits outside the value. The keyboard is the number pad, and a mouse wheel over the field changes nothing.
        </p>
        <div className="surface-raised rounded-card grid gap-sp-5 p-sp-5 md:grid-cols-2">
          <TextField label="Amount in pesos" hint="From ₱100 to ₱10,000" prefix="₱" inputMode="numeric" pattern="[0-9]*" placeholder="500" className="max-w-xs" data-rest="amount" />
          <TextField label="Amount in pesos" hint="From ₱100 to ₱10,000" prefix="₱" inputMode="numeric" defaultValue="50" error="Enter an amount of at least ₱100" className="max-w-xs" data-cell="amount-error" />
        </div>
      </section>

      <section aria-labelledby="password" className="mb-sp-8">
        <h2 id="password" className="type-title-2 mb-sp-4">Password</h2>
        <div className="grid gap-sp-4 md:grid-cols-2">
          <div className="surface-raised rounded-card flex flex-col gap-sp-5 p-sp-5">
            <PasswordField label="Password" hint="At least 8 characters" defaultValue="campus-locker" data-rest="password" />
            <PasswordField label="Password" defaultValue="short" error="Password must be at least 8 characters" data-cell="password-error" />
          </div>
          <SubmitCounter />
        </div>
      </section>

      <section aria-labelledby="search" className="mb-sp-8 max-w-3xl">
        <h2 id="search" className="type-title-2 mb-sp-4">Search</h2>
        <div className="surface-raised rounded-card flex flex-col gap-sp-5 p-sp-5">
          <SearchField label="Search the shop" placeholder="Jacket, calculator, Nike…" data-rest="search" />
          <SearchField label="Search the shop" defaultValue="denim" data-cell="search-filled" />
          <SearchField label="Search the shop" labelHidden size="lg" placeholder="What are you looking for?" data-cell="search-lg" />
        </div>
      </section>

      <section aria-labelledby="area" className="mb-sp-8">
        <h2 id="area" className="type-title-2 mb-sp-4">Text area</h2>
        <div className="surface-raised rounded-card grid gap-sp-5 p-sp-5 md:grid-cols-2">
          <TextArea label="Reason for the refund" hint="What was wrong with the item when you picked it up?" maxChars={500} data-rest="area" />
          <TextArea label="Reason for the refund" maxChars={60} defaultValue={OVER} data-cell="area-over" />
          <TextArea label="Reason for the refund" defaultValue="Torn" error="Tell us what went wrong in at least 10 characters" data-cell="area-error" />
          <TextArea label="Note to the buyer" optional disabled defaultValue="Picked up already." data-cell="area-disabled" />
        </div>
      </section>

      <section aria-labelledby="papers" className="mb-sp-8">
        <h2 id="papers" className="type-title-2 mb-sp-4">On every paper</h2>
        <div className="grid gap-sp-3 md:grid-cols-3">
          {PAPERS.map(([paper, bg]) => (
            <div key={paper} className={`${bg} rounded-card flex flex-col gap-sp-3 border border-paper-5 p-sp-4`} data-paper={paper}>
              <span className="type-caption text-paper-11">{paper}</span>
              <TextField label="Title" placeholder="e.g. Denim jacket" hint="Short and plain" />
              <TextField label="Price" prefix="₱" inputMode="numeric" defaultValue="0" error="Enter a price" />
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
