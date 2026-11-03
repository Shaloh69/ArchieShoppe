"use client";

// Reference: design/references/shop/components/stepper/
//
// Harness for the shop's stepper: the sell flow's four steps at the start, in the middle (done
// steps are buttons), with a refused step and finished; two steps (the refund flow); labels long
// enough to truncate. Live: ?live=sell is a three-step listing form (Item, Plan, Review) built from
// the stepper, the form layout and the gated fields, posting the real POST /api/items.

import { useEffect, useState, type FormEvent } from "react";

import { Button } from "@/components/button/button";
import { RadioGroup, type RadioOption } from "@/components/choice/choice";
import { ErrorSummary, FormActions, FormField, FormLayout, FormSection, type FormErrorItem } from "@/components/form-layout/form-layout";
import { modalErrorMessage } from "@/components/modal/modal";
import { Stepper, type StepDef } from "@/components/stepper/stepper";
import { TextArea, TextField } from "@/components/text-field/text-field";
import { useAuth } from "@/contexts/auth-context";
import { itemsApi, lockersApi, type ApiLockerPlan } from "@/lib/api-client";

const SELL: StepDef[] = [
  { key: "item", label: "Item details" },
  { key: "plan", label: "Locker plan" },
  { key: "review", label: "Review" },
  { key: "code", label: "Seller code" },
];

const REFUND: StepDef[] = [
  { key: "order", label: "Order" },
  { key: "reason", label: "Reason" },
];

const LONG: StepDef[] = [
  { key: "a", label: "Item details and photographs" },
  { key: "b", label: "Choose how long the locker is yours" },
  { key: "c", label: "Review and confirm the listing" },
  { key: "d", label: "Your seller code for the kiosk" },
];

const noop = () => {};

const peso = (v: string | number) => `₱${Number(v).toLocaleString("en-PH")}`;

const planOption = (p: Pick<ApiLockerPlan, "id" | "name" | "durationDays" | "price" | "highlight">): RadioOption => ({
  value: p.id,
  label: p.name,
  meta: `${p.durationDays} days in a locker · ${peso(p.price)}`,
  tag: p.highlight ? "Recommended" : undefined,
});

// ── live: the sell flow ───────────────────────────────────────────────────────

const LIVE_STEPS = SELL.slice(0, 3);

function LiveSell() {
  const { user, loading } = useAuth();
  const [step, setStep] = useState(0);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [plan, setPlan] = useState<string>();
  const [plans, setPlans] = useState<ApiLockerPlan[]>([]);
  const [errors, setErrors] = useState<FormErrorItem[]>([]);
  const [message, setMessage] = useState("");
  const [focusKey, setFocusKey] = useState(0);
  const [sending, setSending] = useState(false);
  const [listed, setListed] = useState("");

  useEffect(() => {
    lockersApi.plans().then((r) => setPlans(r.plans), () => setPlans([]));
  }, []);

  if (loading) return <p className="type-body-sm text-paper-11">Reading who is signed in…</p>;
  if (!user) return <p className="type-body-sm" data-live-sell="out">Nobody is signed in.</p>;

  const by = Object.fromEntries(errors.map((e) => [e.name, e.message]));
  const chosen = plans.find((p) => p.id === plan);

  /** The checks the API makes on POST /api/items: title 3-200, description 10-2000, price 0-100000. */
  const check = (at: number): FormErrorItem[] => {
    const refused: FormErrorItem[] = [];
    if (at === 0) {
      if (title.trim().length < 3) refused.push({ name: "title", message: "Give it a title of at least 3 characters" });
      if (description.trim().length < 10) refused.push({ name: "description", message: "Describe it in at least 10 characters" });
      const p = Number(price);
      if (!(p > 0) || p > 100000) refused.push({ name: "price", message: "Enter a price above 0 and up to 100,000" });
    }
    if (at === 1 && !plan) refused.push({ name: "plan", message: "Choose how long the locker is yours" });
    return refused;
  };

  const next = () => {
    const refused = check(step);
    setFocusKey((k) => k + 1);
    setMessage("");
    setErrors(refused);
    if (!refused.length) setStep(step + 1);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (step < 2) return next();
    if (sending) return;
    setSending(true);
    setMessage("");
    setFocusKey((k) => k + 1);
    try {
      const body = new FormData();
      body.append("data", JSON.stringify({ title: title.trim(), description: description.trim(), price: Number(price), category: "Tech", condition: "GOOD", subscriptionPlanId: plan }));
      const { item } = await itemsApi.create(body);
      setListed(item.id);
      setStep(3);
    } catch (err) {
      setMessage(modalErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  const goTo = (i: number) => {
    setErrors([]);
    setMessage("");
    setStep(i);
  };

  return (
    <div className="flex max-w-2xl flex-col gap-sp-6" data-live-sell="in" data-live-step={step}>
      <Stepper steps={LIVE_STEPS} current={step} errors={errors.length ? [LIVE_STEPS[step].key] : []} onStep={goTo} label="Listing progress" data-live-stepper="" />
      {listed ? (
        <p className="type-title-3" role="status" data-live-listed={listed}>
          Listed
        </p>
      ) : (
        <FormLayout onSubmit={submit} data-live-form="">
          <ErrorSummary errors={errors} message={message} focusKey={focusKey} />
          {step === 0 && (
            <FormSection legend="The item" icon="sell">
              <TextField name="title" label="Title" value={title} onChange={(e) => setTitle(e.target.value)} error={by.title} maxLength={200} />
              <TextArea name="description" label="Description" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} error={by.description} />
              <FormField width="short">
                <TextField name="price" label="Price (₱)" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} error={by.price} />
              </FormField>
            </FormSection>
          )}
          {step === 1 && (
            <FormSection legend="The locker" icon="locker">
              <RadioGroup legend="How long is the locker yours?" hint="Paid from your wallet when you list" name="plan" variant="cards" options={plans.map(planOption)} value={plan} onValueChange={setPlan} error={by.plan} />
            </FormSection>
          )}
          {step === 2 && (
            <FormSection legend="Check it over" icon="photographed">
              <dl className="type-body flex flex-col gap-sp-2" data-live-review="">
                <div>
                  <dt className="type-body-sm text-paper-11">Title</dt>
                  <dd data-review="title">{title}</dd>
                </div>
                <div>
                  <dt className="type-body-sm text-paper-11">Price</dt>
                  <dd data-review="price">{peso(price)}</dd>
                </div>
                <div>
                  <dt className="type-body-sm text-paper-11">Locker</dt>
                  <dd data-review="plan">{chosen ? `${chosen.name}, ${peso(chosen.price)}` : ""}</dd>
                </div>
              </dl>
            </FormSection>
          )}
          <FormActions>
            {step > 0 ? (
              <Button variant="outline" onClick={() => goTo(step - 1)} disabled={sending} data-live-back="">
                Back
              </Button>
            ) : (
              <span />
            )}
            <Button type="submit" loading={sending} data-live-next="">
              {step < 2 ? "Next" : "List my item"}
            </Button>
          </FormActions>
        </FormLayout>
      )}
    </div>
  );
}

// ── page ──────────────────────────────────────────────────────────────────────

function Frame({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-sp-3" data-frame={id}>
      <span className="type-caption text-paper-11">{label}</span>
      {children}
    </div>
  );
}

export default function StepperHarness() {
  const [live, setLive] = useState<string | null>(null);
  useEffect(() => {
    setLive(new URLSearchParams(window.location.search).get("live"));
  }, []);

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop components</p>
        <h1 className="type-title-1 mb-sp-3">Stepper</h1>
        <p className="type-body text-paper-11">
          Where you are in a flow that goes one way. Steps you finished are buttons, so you can go back; steps ahead are
          not.
        </p>
      </header>

      {live === "sell" && (
        <section aria-labelledby="live" className="mb-sp-8">
          <h2 id="live" className="type-title-2 mb-sp-4">
            Live: the real API
          </h2>
          <LiveSell />
        </section>
      )}

      <section aria-labelledby="states" className="mb-sp-8">
        <h2 id="states" className="type-title-2 mb-sp-4">
          States
        </h2>
        <div className="grid max-w-3xl gap-sp-8">
          <Frame id="first" label="the first step">
            <Stepper steps={SELL} current={0} onStep={noop} />
          </Frame>
          <Frame id="middle" label="in the middle: the done steps are buttons">
            <Stepper steps={SELL} current={2} onStep={noop} />
          </Frame>
          <Frame id="error" label="a visited step with a refused field">
            <Stepper steps={SELL} current={2} errors={["item"]} onStep={noop} />
          </Frame>
          <Frame id="last" label="the last step reached">
            <Stepper steps={SELL} current={3} onStep={noop} />
          </Frame>
          <Frame id="finished" label="finished">
            <Stepper steps={SELL} current={4} />
          </Frame>
          <Frame id="two" label="two steps: the refund request">
            <Stepper steps={REFUND} current={1} onStep={noop} />
          </Frame>
          <Frame id="long" label="labels too long for the width">
            <Stepper steps={LONG} current={1} onStep={noop} />
          </Frame>
        </div>
      </section>
    </main>
  );
}
