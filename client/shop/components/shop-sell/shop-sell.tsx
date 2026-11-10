"use client";

// Reference: design/references/pages/shop-sell/ (reuses the shop-home pair, owner 2026-11-05) and the gated template items
// components/stepper, form-layout, text-field, select, choice, code-display, price, state-block.
//
// Sell an item: a four-step wizard (details, locker plan, review and pay, seller code). The review step shows what the rental
// costs against the seller's real wallet balance, and the last step is the drop-off ticket for the new listing.
// Phase 5E E2.3 (docs/decisions/locker-subscriptions.md): a seller who already rents a locker picks it in the locker step
// (no charge; a locker holding a listing replaces it), or rents a new one as before. ?locker=<id> preselects one (My lockers).
// Phase 5E E11.3 (docs/decisions/listing-photos-video.md): at least 3 photos (up to 8, the first is the cover) and an optional video.

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { Button, ButtonLink } from "@/components/button/button";
import { RadioGroup } from "@/components/choice/choice";
import { CodeTicket, formatDeadline, listingTicket } from "@/components/code-display/code-display";
import { ErrorSummary, FormActions, FormField, FormLayout, FormSection, type FormErrorItem } from "@/components/form-layout/form-layout";
import { SiteNav } from "@/components/nav/nav";
import { formatPeso } from "@/components/price/price";
import { Select } from "@/components/select/select";
import { Stepper } from "@/components/stepper/stepper";
import { StateBlock, reasonOf, variantOf } from "@/components/state-block/state-block";
import { TextArea, TextField } from "@/components/text-field/text-field";
import { showToast } from "@/components/toast/toast";
import { useAuth } from "@/contexts/auth-context";
import { itemsApi, lockersApi, subscriptionsApi, usersApi, type ApiItem, type ApiLockerPlan, type ApiSubscription } from "@/lib/api-client";
import { categories, conditions } from "@/lib/unithrift-mocks";

import { MIN_PHOTOS, SellPhotos, SellVideo } from "./sell-media";
import "./shop-sell.css";

const STEPS = [
  { key: "details", label: "Item" },
  { key: "plan", label: "Locker plan" },
  { key: "review", label: "Review" },
  { key: "code", label: "Seller code" },
];

interface Draft {
  title: string;
  description: string;
  price: string;
  category: string;
  condition: string;
  /** Phase 5E E11.3: the listing's photos in order (the first is the cover), at least MIN_PHOTOS. */
  photos: File[];
  video: File | null;
  /** Phase 5E E5: identical units in the locker ("1" = a single item). */
  stock: string;
}

const EMPTY: Draft = { title: "", description: "", price: "", stock: "1", category: categories[0], condition: conditions[0].value, photos: [], video: null };

function checkDetails(d: Draft): FormErrorItem[] {
  const errors: FormErrorItem[] = [];
  // The same limits as the API's createItemSchema (server/src/services/itemService.ts): title 3 to 200, description 10 to 2000.
  // Checking only "not empty" here let a short description through to a bare "Validation error" from the server.
  if (!d.title.trim()) errors.push({ name: "title", message: "Give the item a title." });
  else if (d.title.trim().length < 3) errors.push({ name: "title", message: "The title needs at least 3 characters." });
  if (!d.description.trim()) errors.push({ name: "description", message: "Describe the item in a sentence or two." });
  else if (d.description.trim().length < 10) errors.push({ name: "description", message: "The description needs at least 10 characters: a sentence about the item." });
  const p = Number(d.price);
  if (!d.price.trim() || !Number.isFinite(p) || p <= 0) errors.push({ name: "price", message: "Enter a price above ₱0." });
  else if (p > 100000) errors.push({ name: "price", message: "The price can be at most ₱100,000." });
  const n = Number(d.stock);
  if (!Number.isInteger(n) || n < 1 || n > 999) errors.push({ name: "stock", message: "Enter how many, from 1 to 999." });
  if (d.photos.length < MIN_PHOTOS) {
    errors.push({ name: "photos", message: `Add at least ${MIN_PHOTOS} photos of the item (${d.photos.length} added).` });
  }
  return errors;
}

function useShelf() {
  const [plans, setPlans] = useState<ApiLockerPlan[] | null>(null);
  const [free, setFree] = useState<number | null>(null);
  const [error, setError] = useState<unknown>();
  const load = useCallback(() => {
    setError(undefined);
    Promise.all([lockersApi.plans(), lockersApi.all()]).then(
      ([p, l]) => {
        setPlans(p.plans);
        setFree(l.slots.filter((s) => s.status === "EMPTY").length);
      },
      setError,
    );
  }, []);
  useEffect(load, [load]);
  return { plans, free, error, retry: load };
}

/** The seller's ACTIVE locker rentals (Phase 5E E2.3); none when signed out or when the call fails (renting stays possible). */
function useMyLockers(enabled: boolean) {
  const [subs, setSubs] = useState<ApiSubscription[] | null>(null);
  const load = useCallback(() => {
    if (!enabled) return setSubs([]);
    subscriptionsApi.mine().then(
      (r) => setSubs(r.subscriptions.filter((s) => s.status === "ACTIVE")),
      () => setSubs([]),
    );
  }, [enabled]);
  useEffect(load, [load]);
  return { subs, reload: load };
}

const ITEM_WORD: Record<string, string> = { DRAFT: "waiting for drop-off", ACTIVE: "for sale", PENDING: "sold, awaiting pickup", SOLD: "sold", REMOVED: "removed" };

export function ShopSell() {
  const { user, loading, refreshUser } = useAuth();
  const shelf = useShelf();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [planId, setPlanId] = useState("");
  // "" until chosen, "new" for a new rental, or one of the seller's subscription ids.
  const [lockerChoice, setLockerChoice] = useState("");
  const [errors, setErrors] = useState<FormErrorItem[]>([]);
  const [focusKey, setFocusKey] = useState(0);
  const [refusal, setRefusal] = useState("");
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<ApiItem | null>(null);
  const [upgrading, setUpgrading] = useState(false);

  const mine = useMyLockers(!!user && user.role !== "BUYER");
  const myLockers = mine.subs ?? [];
  useEffect(() => {
    // From My lockers: "List an item here" opens the form on that locker.
    const wanted = new URLSearchParams(window.location.search).get("locker");
    if (wanted && myLockers.some((s) => s.id === wanted)) setLockerChoice(wanted);
  }, [mine.subs]); // eslint-disable-line react-hooks/exhaustive-deps
  const chosen = myLockers.find((s) => s.id === lockerChoice) ?? null;
  const occupant = chosen?.items.find((i) => i.slotId) ?? null;
  const renting = !chosen && (lockerChoice === "new" || myLockers.length === 0);
  const plan = useMemo(() => (renting ? shelf.plans?.find((p) => p.id === planId) ?? null : null), [shelf.plans, planId, renting]);
  const balance = user ? Number(user.walletBalance) : 0;
  const cost = plan ? Number(plan.price) : 0;
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const errorOf = (name: string) => errors.find((e) => e.name === name)?.message;
  const fail = (list: FormErrorItem[]) => {
    setErrors(list);
    setFocusKey((k) => k + 1);
  };

  const next = () => {
    setRefusal("");
    if (step === 0) {
      const list = checkDetails(draft);
      if (list.length) return fail(list);
    }
    if (step === 1 && myLockers.length > 0 && !lockerChoice) return fail([{ name: "locker", message: "Choose one of your lockers or rent a new one." }]);
    if (step === 1 && renting && !plan) return fail([{ name: "plan", message: "Choose how long you want the locker." }]);
    setErrors([]);
    setStep((s) => s + 1);
  };

  const submit = async () => {
    if (!plan && !chosen) return;
    setBusy(true);
    setRefusal("");
    try {
      const form = new FormData();
      form.append(
        "data",
        JSON.stringify({
          title: draft.title.trim(),
          description: draft.description.trim(),
          price: Number(draft.price),
          category: draft.category,
          condition: draft.condition,
          ...(Number(draft.stock) > 1 ? { stock: Number(draft.stock) } : {}),
          ...(chosen ? { lockerSubscriptionId: chosen.id, ...(occupant ? { replaceItemId: occupant.id } : {}) } : { subscriptionPlanId: plan!.id }),
        }),
      );
      for (const photo of draft.photos) form.append("images", photo);
      if (draft.video) form.append("video", draft.video);
      const { item } = await itemsApi.create(form);
      setCreated(item);
      setStep(3);
      void refreshUser();
      mine.reload();
      showToast({ tone: "success", title: "Listing created", detail: `Locker ${item.slotId ?? ""} is yours` });
    } catch (e) {
      // A 400 from the API carries which fields it refused (fieldErrors): name them on the form instead of a bare
      // "Validation error", and go back to the step that holds them. Nothing is charged on a refusal.
      const fields = (e as { errors?: Record<string, string[] | undefined> }).errors;
      const named = fields ? Object.keys(fields).filter((k) => fields[k]?.length) : [];
      if (named.length) {
        const words: Record<string, string> = {
          title: "The title needs 3 to 200 characters.",
          description: "The description needs 10 to 2000 characters: a sentence about the item.",
          price: "Enter a price above ₱0 and at most ₱100,000.",
          category: "Choose a category.",
          condition: "Choose the condition.",
          subscriptionPlanId: "Choose how long you want the locker.",
        };
        const list = named.map((k) => ({ name: k === "subscriptionPlanId" ? "plan" : k, message: words[k] ?? fields![k]![0] }));
        setStep(list.some((x) => x.name !== "plan") ? 0 : 1);
        fail(list);
        setRefusal("The listing was not created and nothing was charged. Fix the fields marked below.");
      } else {
        // The photo and video checks answer with a plain message (listingMediaService): put it on the field it is about.
        const message = (e as Error).message || "";
        const on = /photo/i.test(message) ? "photos" : /video/i.test(message) ? "video" : null;
        if (on) {
          setStep(0);
          fail([{ name: on, message }]);
          setRefusal("The listing was not created and nothing was charged.");
        } else {
          setRefusal(message || "The listing was not created.");
        }
      }
    } finally {
      setBusy(false);
    }
  };

  const again = () => {
    setDraft(EMPTY);
    setPlanId("");
    setLockerChoice("");
    setCreated(null);
    setErrors([]);
    setRefusal("");
    setStep(0);
  };

  const upgrade = async () => {
    setUpgrading(true);
    try {
      await usersApi.upgradeToSeller();
      await refreshUser();
    } catch (e) {
      showToast({ tone: "error", title: "Could not switch your account", detail: (e as Error).message });
    } finally {
      setUpgrading(false);
    }
  };

  const gate = loading ? "loading" : !user ? "signed-out" : user.role === "BUYER" ? "buyer" : "seller";
  const ticket = created ? listingTicket(created) : null;

  return (
    <div className="sell" data-sell-ready={gate === "seller" ? (shelf.error ? "failed" : shelf.plans ? "ready" : "loading") : gate}>
      <SiteNav />
      <main className="sell-main" id="main">
        <header className="sell-head">
          <h1 className="type-title-1">Sell an item</h1>
          <p className="type-body text-paper-11">List it, rent a locker, drop it off. The price goes to your wallet when the buyer collects it.</p>
        </header>

        {gate === "signed-out" && (
          <StateBlock variant="empty" title="Log in to sell" action={{ label: "Log in", href: "/auth/login?next=/sell" }} data-sell-gate="signed-out">
            Listing an item needs an account, so the locker and the sale are yours.
          </StateBlock>
        )}
        {gate === "buyer" && (
          <StateBlock variant="empty" title="Your account is a buyer account" action={{ label: "Become a seller", onClick: upgrade, busy: upgrading }} data-sell-gate="buyer">
            Switch to a seller account to list items. You keep everything you have bought.
          </StateBlock>
        )}

        {gate === "seller" && shelf.error !== undefined && (
          <StateBlock variant={variantOf(shelf.error)} title="The locker plans did not load" reason={reasonOf(shelf.error)} action={{ label: "Try again", onClick: shelf.retry }} data-sell-state="failed" />
        )}

        {gate === "seller" && !shelf.error && (
          <>
            <Stepper steps={STEPS} current={step} label="Listing steps" onStep={step < 3 ? (i) => setStep(i) : undefined} data-sell-stepper={step} />

            {step < 3 && (
              <FormLayout
                onSubmit={(e) => {
                  e.preventDefault();
                  if (step === 2) void submit();
                  else next();
                }}
                aria-label="Sell an item"
                noValidate
                data-sell-form={STEPS[step].key}
              >
                <ErrorSummary errors={errors} message={refusal} focusKey={focusKey} />

                {step === 0 && (
                  <FormSection legend="About the item" hint="Buyers see this. Be plain about the condition.">
                    <FormField>
                      <TextField label="Title" name="title" value={draft.title} onChange={(e) => set("title", e.target.value)} error={errorOf("title")} maxLength={120} />
                    </FormField>
                    <FormField>
                      <TextArea label="Description" name="description" value={draft.description} onChange={(e) => set("description", e.target.value)} error={errorOf("description")} rows={3} maxChars={600} />
                    </FormField>
                    <FormField width="short">
                      <TextField label="Price" name="price" inputMode="decimal" prefix="₱" value={draft.price} onChange={(e) => set("price", e.target.value)} error={errorOf("price")} hint="What you receive. The buyer also pays a service fee." />
                    </FormField>
                    <FormField width="short">
                      <TextField
                        label="How many"
                        name="stock"
                        inputMode="numeric"
                        value={draft.stock}
                        onChange={(e) => set("stock", e.target.value)}
                        error={errorOf("stock")}
                        hint="Identical units in one locker, like 5 resistor packs. 1 for a single item."
                        data-sell-stock=""
                      />
                    </FormField>
                    <FormField width="medium">
                      <Select label="Category" name="category" value={draft.category} onChange={(e) => set("category", e.target.value)} options={categories.map((c) => ({ value: c, label: c }))} />
                    </FormField>
                    <FormField width="medium">
                      <Select label="Condition" name="condition" value={draft.condition} onChange={(e) => set("condition", e.target.value)} options={conditions.map((c) => ({ value: c.value, label: c.label }))} />
                    </FormField>
                    <FormField>
                      <SellPhotos
                        photos={draft.photos}
                        onChange={(photos) => {
                          set("photos", photos);
                          setErrors((list) => list.filter((x) => x.name !== "photos"));
                        }}
                        error={errorOf("photos")}
                        onRefuse={(message) => fail([{ name: "photos", message }])}
                      />
                    </FormField>
                    <FormField>
                      <SellVideo
                        video={draft.video}
                        onChange={(video) => {
                          set("video", video);
                          setErrors((list) => list.filter((x) => x.name !== "video"));
                        }}
                        error={errorOf("video")}
                        onRefuse={(message) => fail([{ name: "video", message }])}
                      />
                    </FormField>
                  </FormSection>
                )}

                {step === 1 && myLockers.length > 0 && (
                  <FormSection legend="Choose a locker" hint="A locker you already rent costs nothing more. One kind of item per locker.">
                    <RadioGroup
                      legend="Which locker?"
                      name="locker"
                      variant="cards"
                      value={lockerChoice}
                      onValueChange={setLockerChoice}
                      error={errorOf("locker")}
                      options={[
                        ...myLockers.map((s) => {
                          const inside = s.items.find((i) => i.slotId);
                          return {
                            value: s.id,
                            label: `Locker ${s.slotId}`,
                            // The cards show `meta`, not `hint`: what is in the locker goes on that line.
                            meta: `${s.daysLeft} ${s.daysLeft === 1 ? "day" : "days"} left · ${
                              !inside
                                ? "empty"
                                : inside.status === "PENDING"
                                  ? `${inside.title} has an open order`
                                  : `replaces ${inside.title} (${ITEM_WORD[inside.status] ?? inside.status.toLowerCase()})`
                            }`,
                            disabled: inside?.status === "PENDING",
                          };
                        }),
                        { value: "new", label: "Rent a new locker", meta: "Choose how long below · paid from your wallet now" },
                      ]}
                      data-sell-lockers=""
                    />
                  </FormSection>
                )}

                {step === 1 && renting && (
                  <FormSection
                    legend="Rent a locker"
                    hint={shelf.free === null ? undefined : shelf.free > 0 ? `${shelf.free} locker${shelf.free === 1 ? "" : "s"} free right now.` : "No locker is free right now. You can still choose a plan; the listing needs a free one."}
                  >
                    {shelf.plans ? (
                      <RadioGroup
                        legend="How long should it stay listed?"
                        name="plan"
                        variant="cards"
                        value={planId}
                        onValueChange={setPlanId}
                        error={errorOf("plan")}
                        options={shelf.plans.map((p) => ({ value: p.id, label: p.name, meta: `${p.durationDays} days · ${formatPeso(Number(p.price))}`, tag: p.highlight ? "Best value" : undefined, hint: `${formatPeso(Number(p.price) / p.durationDays)} a day` }))}
                        data-sell-plans=""
                      />
                    ) : (
                      <p className="type-body text-paper-11">Loading plans…</p>
                    )}
                  </FormSection>
                )}

                {step === 2 && chosen && (
                  <FormSection legend="Check and save" hint="Your locker is already paid for: nothing is charged.">
                    <dl className="sell-review surface-raised" data-sell-review="" data-sell-reuse={chosen.id}>
                      <div>
                        <dt>Item</dt>
                        <dd>{draft.title}</dd>
                      </div>
                      <div data-sell-review-media={`${draft.photos.length}${draft.video ? "+video" : ""}`}>
                        <dt>Photos</dt>
                        <dd>
                          {draft.photos.length} photos{draft.video ? " and a video" : ""}
                        </dd>
                      </div>
                      <div>
                        <dt>Your price</dt>
                        <dd className="tnum">{formatPeso(Number(draft.price))}{Number(draft.stock) > 1 ? " each" : ""}</dd>
                      </div>
                      {Number(draft.stock) > 1 && (
                        <div data-sell-review-stock={draft.stock}>
                          <dt>Units</dt>
                          <dd className="tnum">{draft.stock} in one locker</dd>
                        </div>
                      )}
                      <div>
                        <dt>Locker</dt>
                        <dd>
                          Locker {chosen.slotId}, yours until {formatDeadline(chosen.endsAt)}
                        </dd>
                      </div>
                      {occupant && (
                        <div data-sell-replaces={occupant.id}>
                          <dt>Replaces</dt>
                          <dd>{occupant.title}</dd>
                        </div>
                      )}
                      <div data-sell-cost="0.00">
                        <dt>To pay now</dt>
                        <dd className="tnum">{formatPeso(0)}</dd>
                      </div>
                    </dl>
                  </FormSection>
                )}

                {step === 2 && plan && (
                  <FormSection legend="Check and pay" hint="The locker rental is taken from your wallet now. Nothing else is charged.">
                    <dl className="sell-review surface-raised" data-sell-review="">
                      <div>
                        <dt>Item</dt>
                        <dd>{draft.title}</dd>
                      </div>
                      <div data-sell-review-media={`${draft.photos.length}${draft.video ? "+video" : ""}`}>
                        <dt>Photos</dt>
                        <dd>
                          {draft.photos.length} photos{draft.video ? " and a video" : ""}
                        </dd>
                      </div>
                      <div>
                        <dt>Your price</dt>
                        <dd className="tnum">{formatPeso(Number(draft.price))}{Number(draft.stock) > 1 ? " each" : ""}</dd>
                      </div>
                      {Number(draft.stock) > 1 && (
                        <div data-sell-review-stock={draft.stock}>
                          <dt>Units</dt>
                          <dd className="tnum">{draft.stock} in one locker</dd>
                        </div>
                      )}
                      <div>
                        <dt>Locker plan</dt>
                        <dd>
                          {plan.name}, {plan.durationDays} days
                        </dd>
                      </div>
                      <div data-sell-cost={cost.toFixed(2)}>
                        <dt>Rental, paid now</dt>
                        <dd className="tnum">{formatPeso(cost)}</dd>
                      </div>
                      <div>
                        <dt>Your wallet</dt>
                        <dd className="tnum" data-sell-balance={balance.toFixed(2)}>
                          {formatPeso(balance)}
                        </dd>
                      </div>
                      <div>
                        <dt>{balance >= cost ? "Left after paying" : "Still needed"}</dt>
                        <dd className="tnum">{formatPeso(Math.abs(balance - cost))}</dd>
                      </div>
                    </dl>
                    {balance < cost && (
                      <p className="type-body-sm text-critical-11" role="alert" data-sell-short="">
                        Your wallet is short. <Link href="/wallet" className="underline">Top up</Link> and come back.
                      </p>
                    )}
                  </FormSection>
                )}

                <FormActions>
                  {step > 0 && (
                    <Button variant="secondary" onClick={() => setStep(step - 1)} disabled={busy} data-sell-back="">
                      Back
                    </Button>
                  )}
                  <Button type="submit" size="lg" loading={busy} disabled={step === 2 && balance < cost} data-sell-next={step === 2 ? "pay" : "next"}>
                    {step === 2 ? (chosen ? "Save and get my code" : `Pay ${formatPeso(cost)} and get my code`) : "Continue"}
                  </Button>
                </FormActions>
              </FormLayout>
            )}

            {step === 3 && created && (
              <section className="sell-done" aria-labelledby="sell-done-title" data-sell-created={created.id}>
                <h2 id="sell-done-title" className="type-title-2">
                  Your listing is saved
                </h2>
                <p className="type-body text-paper-11">
                  Locker {created.slotId} is reserved. Take the item there and type this code at the kiosk. Then make the listing live from My listings.
                </p>
                {ticket && <CodeTicket {...ticket} data-sell-ticket="" />}
                <div className="sell-done-actions">
                  <ButtonLink href="/listings" size="lg" data-sell-listings="">
                    See my listings
                  </ButtonLink>
                  <Button variant="secondary" onClick={again} data-sell-again="">
                    List another item
                  </Button>
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
