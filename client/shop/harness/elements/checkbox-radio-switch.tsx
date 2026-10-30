"use client";

// Reference: design/references/shop/elements/checkbox-radio-switch/
//
// The shop's choices on their own (Phase 5D): checkboxes (empty, checked, indeterminate, with
// hint, disabled, a group in error: GOV.UK ref-02, shadcn ref-05), radios as a list with hints
// (GOV.UK ref-01) and as cards for the locker plan and the role (Radix RadioCards ref-03), and the
// switch (Radix ref-04), on each paper. Live cells drive the real API: ?live=register (the role),
// ?live=plan (the plan a listing is paid for), ?live=filter (conditions), ?live=listings (show
// removed listings); the works spec drives all four.
import { useEffect, useState, type FormEvent } from "react";

import { Button } from "@/components/button/button";
import { Checkbox, CheckboxGroup, RadioGroup, Switch, type RadioOption } from "@/components/choice/choice";
import { PasswordField, TextField } from "@/components/text-field/text-field";
import { authApi, itemsApi, lockersApi, silentRefresh, type ApiItem, type ApiLockerPlan } from "@/lib/api-client";

const PAPERS = [
  ["paper-1", "bg-paper-1"],
  ["paper-2", "bg-paper-2"],
  ["paper-3", "bg-paper-3"],
] as const;

const peso = (v: string | number) => `₱${Number(v).toLocaleString("en-PH")}`;

/** A plan as a card: its name, its days and its price; the API's `highlight` as the tag. */
const planOption = (p: Pick<ApiLockerPlan, "id" | "name" | "durationDays" | "price" | "highlight">): RadioOption => ({
  value: p.id,
  label: p.name,
  meta: `${p.durationDays} days in a locker · ${peso(p.price)}`,
  tag: p.highlight ? "Recommended" : undefined,
});

// The five real plans (GET /api/lockers/plans, 2026-10-31), frozen for the visual set.
const PLANS = [
  { id: "WEEKLY_1", name: "1 Week", durationDays: 7, price: "149", highlight: false },
  { id: "WEEKLY_2", name: "2 Weeks", durationDays: 14, price: "279", highlight: false },
  { id: "MONTHLY_1", name: "1 Month", durationDays: 30, price: "549", highlight: true },
  { id: "MONTHLY_2", name: "2 Months", durationDays: 60, price: "999", highlight: false },
  { id: "MONTHLY_3", name: "3 Months", durationDays: 90, price: "1399", highlight: false },
].map(planOption);

const ROLES: RadioOption[] = [
  { value: "BUYER", label: "Buy", meta: "Browse, pay from your wallet, pick up at the kiosk" },
  { value: "SELLER", label: "Sell", meta: "List items, rent a locker, get paid when they sell" },
];

const CONDITIONS: RadioOption[] = [
  { value: "NEW", label: "Brand new", hint: "Never used, tags or box still on" },
  { value: "LIKE_NEW", label: "Like new", hint: "Used a few times, no marks" },
  { value: "GOOD", label: "Good", hint: "Used, small signs of wear" },
  { value: "FAIR", label: "Fair", hint: "Works, visible wear", disabled: true },
];

// ── live cells ────────────────────────────────────────────────────────────────

function LiveRegister() {
  const [role, setRole] = useState<string>();
  const [error, setError] = useState<string>();
  const [created, setCreated] = useState<string>();
  const [failed, setFailed] = useState<string>();

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (!role) return setError("Choose whether you want to buy or sell");
    setError(undefined);
    try {
      const { user } = await authApi.register({
        fullName: String(form.get("fullName")),
        email: String(form.get("email")),
        password: String(form.get("password")),
        role: role as "BUYER" | "SELLER",
      });
      setCreated(user.id);
    } catch (err) {
      setFailed(err instanceof Error ? err.message : "Registration failed");
    }
  };

  return (
    <form noValidate onSubmit={submit} className="surface-raised rounded-card flex flex-col gap-sp-4 p-sp-5" data-live-register={created ? "created" : "ready"}>
      <TextField name="fullName" label="Full name" defaultValue="Works Choice" data-live="fullName" />
      <TextField name="email" label="Email" type="email" data-live="email" />
      <PasswordField name="password" label="Password" defaultValue="Demo1234!" data-live="password" />
      <RadioGroup legend="I want to" name="role" variant="cards" options={ROLES} value={role} onValueChange={setRole} error={error} data-live="role" />
      <Button type="submit" data-live-submit="">
        Create account
      </Button>
      {created && (
        <p className="type-body" data-live-created={created}>
          Account made.
        </p>
      )}
      {failed && (
        <p role="alert" className="type-body text-critical-11">
          {failed}
        </p>
      )}
    </form>
  );
}

function LivePlan() {
  const [plans, setPlans] = useState<RadioOption[] | null>(null);
  const [plan, setPlan] = useState<string>();
  const [state, setState] = useState<"signing-in" | "signed-out" | "ready" | "sending" | "listed" | "failed">("signing-in");
  const [listed, setListed] = useState<string>();
  const [message, setMessage] = useState<string>();

  useEffect(() => {
    silentRefresh().then(async (ok) => {
      if (!ok) return setState("signed-out");
      const { plans } = await lockersApi.plans();
      setPlans(plans.map(planOption));
      setState("ready");
    });
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!plan) return setMessage("Choose how long the locker is yours");
    setMessage(undefined);
    setState("sending");
    try {
      const body = new FormData();
      body.append(
        "data",
        JSON.stringify({ title: "Plan works check", description: "Listed by the choice harness; deleted by its works spec.", price: 150, category: "Tech", condition: "GOOD", subscriptionPlanId: plan }),
      );
      const { item } = await itemsApi.create(body);
      setListed(item.id);
      setState("listed");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "The listing failed");
      setState("failed");
    }
  };

  return (
    <form noValidate onSubmit={submit} className="surface-raised rounded-card flex flex-col gap-sp-4 p-sp-5" data-live-plan={state}>
      {plans && <RadioGroup legend="How long is the locker yours?" hint="Paid from your wallet when you list" name="plan" variant="cards" options={plans} value={plan} onValueChange={setPlan} error={state !== "failed" ? message : undefined} data-live="plan" />}
      <Button type="submit" loading={state === "sending"} disabled={!plans} data-live-submit="">
        List it
      </Button>
      {listed && (
        <p className="type-body" data-live-listed={listed}>
          Listed.
        </p>
      )}
      {state === "failed" && (
        <p role="alert" className="type-body text-critical-11">
          {message}
        </p>
      )}
    </form>
  );
}

function LiveFilter() {
  const [checked, setChecked] = useState<string[]>([]);
  const [total, setTotal] = useState<{ key: string; n: number } | null>(null);

  useEffect(() => {
    const key = [...checked].sort().join(",");
    if (!checked.length) return setTotal(null);
    // The API filters by one condition per request: one request per box, summed.
    Promise.all(checked.map((c) => itemsApi.browse({ condition: c, limit: "1" }))).then((r) => setTotal({ key, n: r.reduce((s, x) => s + x.total, 0) }));
  }, [checked]);

  const toggle = (value: string, on: boolean) => setChecked((c) => (on ? [...c, value] : c.filter((v) => v !== value)));

  return (
    <section className="surface-raised rounded-card flex flex-col gap-sp-3 p-sp-5" data-live-filter={total?.key ?? "none"}>
      <CheckboxGroup legend="Condition" hint="Choose all you would take">
        {CONDITIONS.map((c) => (
          <Checkbox key={c.value} label={c.label} value={c.value} checked={checked.includes(c.value)} onChange={(e) => toggle(c.value, e.target.checked)} data-live-condition={c.value} />
        ))}
      </CheckboxGroup>
      {total && (
        <p className="type-body" aria-live="polite" data-live-total={total.n}>
          {total.n} {total.n === 1 ? "item" : "items"} for sale
        </p>
      )}
    </section>
  );
}

function LiveListings() {
  const [items, setItems] = useState<ApiItem[] | null>(null);
  const [showRemoved, setShowRemoved] = useState(false);
  const [state, setState] = useState<"signing-in" | "signed-out" | "ready">("signing-in");

  useEffect(() => {
    silentRefresh().then(async (ok) => {
      if (!ok) return setState("signed-out");
      setItems((await itemsApi.myListings({ limit: "50" })).items);
      setState("ready");
    });
  }, []);

  const shown = (items ?? []).filter((i) => showRemoved || i.status !== "REMOVED");

  return (
    <section className="surface-raised rounded-card flex flex-col gap-sp-3 p-sp-5" data-live-listings={state} data-live-shown={shown.length}>
      <Switch label="Show removed listings" checked={showRemoved} onChange={(e) => setShowRemoved(e.target.checked)} disabled={state !== "ready"} data-live="show-removed" />
      <ul className="type-body-sm divide-y divide-paper-5">
        {shown.map((i) => (
          <li key={i.id} className="flex justify-between py-sp-2" data-live-row={i.status}>
            <span>{i.title}</span>
            <span className="text-paper-11">{i.status}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ── the harness ───────────────────────────────────────────────────────────────

export default function CheckboxRadioSwitchHarness() {
  const [live, setLive] = useState<string | null>(null);
  useEffect(() => setLive(new URLSearchParams(window.location.search).get("live")), []);

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop elements</p>
        <h1 className="type-title-1 mb-sp-3">Checkbox, radio, switch</h1>
        <p className="type-body text-paper-11">
          Square for any of these, round for one of these, a switch for what happens at once. The whole
          row is the target; checked is ink, never colour alone.
        </p>
      </header>

      {live && (
        <section aria-labelledby="live" className="mb-sp-8 max-w-2xl">
          <h2 id="live" className="type-title-2 mb-sp-4">Live: the real API</h2>
          {live === "register" && <LiveRegister />}
          {live === "plan" && <LivePlan />}
          {live === "filter" && <LiveFilter />}
          {live === "listings" && <LiveListings />}
        </section>
      )}

      <section aria-labelledby="checkbox" className="mb-sp-8">
        <h2 id="checkbox" className="type-title-2 mb-sp-4">Checkbox</h2>
        <div className="grid gap-sp-4 md:grid-cols-2">
          <div className="surface-raised rounded-card flex flex-col p-sp-5">
            <Checkbox label="Only items in a locker now" data-rest="box" />
            <Checkbox label="Only items in a locker now" defaultChecked data-cell="box-checked" />
            <Checkbox label="All of Tech" hint="Some of its sub-categories are chosen" indeterminate data-cell="box-mixed" />
            <Checkbox label="Notify me when it drops in price" hint="Coming later" disabled data-cell="box-disabled" />
            <Checkbox label="Notify me when it drops in price" disabled defaultChecked data-cell="box-disabled-checked" />
          </div>
          <div className="surface-raised rounded-card p-sp-5">
            <CheckboxGroup legend="Condition" hint="Choose all you would take" error="Choose at least one condition" data-rest="box-group-error">
              {CONDITIONS.slice(0, 3).map((c) => (
                <Checkbox key={c.value} label={c.label} hint={c.hint} value={c.value} />
              ))}
            </CheckboxGroup>
          </div>
        </div>
      </section>

      <section aria-labelledby="radio" className="mb-sp-8">
        <h2 id="radio" className="type-title-2 mb-sp-4">Radio</h2>
        <div className="grid gap-sp-4 md:grid-cols-2">
          <div className="surface-raised rounded-card p-sp-5">
            <RadioGroup legend="Condition" hint="How it looks today, not when you bought it" name="condition-rest" options={CONDITIONS} defaultValue="LIKE_NEW" data-rest="radio" />
          </div>
          <div className="surface-raised rounded-card p-sp-5">
            <RadioGroup legend="Condition" name="condition-error" options={CONDITIONS} error="Choose the condition" data-cell="radio-error" />
          </div>
        </div>
      </section>

      <section aria-labelledby="cards" className="mb-sp-8">
        <h2 id="cards" className="type-title-2 mb-sp-4">Radio cards</h2>
        <div className="surface-raised rounded-card flex flex-col gap-sp-6 p-sp-5">
          <RadioGroup legend="How long is the locker yours?" hint="Paid from your wallet when you list" name="plan-rest" variant="cards" options={PLANS} defaultValue="WEEKLY_2" data-rest="cards" />
          <RadioGroup legend="I want to" name="role-rest" variant="cards" options={ROLES} error="Choose whether you want to buy or sell" data-cell="cards-error" />
        </div>
      </section>

      <section aria-labelledby="switch" className="mb-sp-8 max-w-xl">
        <h2 id="switch" className="type-title-2 mb-sp-4">Switch</h2>
        <div className="surface-raised rounded-card flex flex-col p-sp-5">
          <Switch label="Show removed listings" data-rest="switch" />
          <Switch label="Show removed listings" defaultChecked data-cell="switch-on" />
          <Switch label="Show sold listings" hint="Sold items stay in your history" disabled data-cell="switch-disabled" />
          <Switch label="Show sold listings" disabled defaultChecked data-cell="switch-disabled-on" />
        </div>
      </section>

      <section aria-labelledby="papers" className="mb-sp-8">
        <h2 id="papers" className="type-title-2 mb-sp-4">On every paper</h2>
        <div className="grid gap-sp-3 md:grid-cols-3">
          {PAPERS.map(([paper, bg]) => (
            <div key={paper} className={`${bg} rounded-card flex flex-col border border-paper-5 p-sp-4`} data-paper={paper}>
              <span className="type-caption text-paper-11">{paper}</span>
              <Checkbox label="Only items in a locker now" />
              <Checkbox label="Only items in a locker now" defaultChecked />
              <RadioGroup legend="Sort" name={`sort-${paper}`} options={[{ value: "a", label: "Newest first" }, { value: "b", label: "Price: low to high" }]} defaultValue="a" className="mt-sp-2" />
              <Switch label="Show removed listings" defaultChecked />
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
