"use client";

// Reference: design/references/shop/elements/select/
//
// The shop's select on its own (Phase 5D): the three sizes beside a text field and a button of
// the same size (one column of fields, GOV.UK ref-01), every state with hint, error and optional
// (ref-02), the leading mark (Chrome, ref-03), an open list (shadcn ref-04, Radix ref-05; the
// visual spec opens it), the shop's real lists and each paper. With ?live=sell a signed-in seller
// lists an item whose category and condition come from two selects (POST /api/items); with
// ?live=browse a sort and a category select drive GET /api/items (the works spec drives both).
import { useEffect, useRef, useState, type FormEvent } from "react";

import { Button, type ButtonSize } from "@/components/button/button";
import { Select, type SelectOption } from "@/components/select/select";
import { TextField, type FieldSize } from "@/components/text-field/text-field";
import { itemsApi, lockersApi, silentRefresh, type ApiItem } from "@/lib/api-client";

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

// The shop's real lists: the API's values, the shop's words.
const CATEGORIES: SelectOption[] = ["Clothing", "Accessories", "Shoes", "Tech"].map((c) => ({ value: c, label: c }));
const CONDITIONS: SelectOption[] = [
  { value: "NEW", label: "Brand new" },
  { value: "LIKE_NEW", label: "Like new" },
  { value: "GOOD", label: "Good" },
  { value: "FAIR", label: "Fair" },
];
const CASHOUT: SelectOption[] = [
  { value: "GCASH", label: "GCash" },
  { value: "MAYA", label: "Maya" },
  { value: "BANK", label: "Bank transfer" },
];
const SORT: SelectOption[] = [
  { value: "newest", label: "Newest first" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
];
const STATUS: SelectOption[] = [
  { value: "all", label: "All listings" },
  { value: "ACTIVE", label: "For sale" },
  { value: "PENDING", label: "Waiting for drop-off" },
  { value: "SOLD", label: "Sold" },
  { value: "REMOVED", label: "Removed", disabled: true },
];

type Sell =
  | { phase: "signing-in" }
  | { phase: "signed-out" }
  | { phase: "ready" }
  | { phase: "sending" }
  | { phase: "listed"; id: string }
  | { phase: "failed"; message: string };

function LiveSell() {
  const [state, setState] = useState<Sell>({ phase: "signing-in" });
  const [errors, setErrors] = useState<{ category?: string; condition?: string }>({});
  const category = useRef<HTMLSelectElement>(null);
  const condition = useRef<HTMLSelectElement>(null);

  useEffect(() => {
    silentRefresh().then((ok) => setState(ok ? { phase: "ready" } : { phase: "signed-out" }));
  }, []);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const chosen = { category: String(form.get("category") ?? ""), condition: String(form.get("condition") ?? "") };
    const missing = { category: chosen.category ? undefined : "Choose a category", condition: chosen.condition ? undefined : "Choose the condition" };
    setErrors(missing);
    // The first field refused gets focus, so the next key goes where the fix is.
    if (missing.category) return category.current?.focus();
    if (missing.condition) return condition.current?.focus();

    setState({ phase: "sending" });
    try {
      const { plans } = await lockersApi.plans();
      const plan = [...plans].sort((a, b) => Number(a.price) - Number(b.price))[0];
      const body = new FormData();
      body.append(
        "data",
        JSON.stringify({
          title: "Select works check",
          description: "Listed by the select harness; deleted by its works spec.",
          price: 150,
          category: chosen.category,
          condition: chosen.condition,
          subscriptionPlanId: plan.id,
        }),
      );
      const { item } = await itemsApi.create(body);
      setState({ phase: "listed", id: item.id });
    } catch (err) {
      setState({ phase: "failed", message: err instanceof Error ? err.message : "The listing failed" });
    }
  };

  return (
    <form noValidate onSubmit={submit} className="surface-raised rounded-card flex flex-col gap-sp-4 p-sp-5" data-live-sell={state.phase}>
      <Select ref={category} name="category" label="Category" placeholder="Choose a category" options={CATEGORIES} error={errors.category} data-live="category" />
      <Select ref={condition} name="condition" label="Condition" hint="How it looks today, not when you bought it" placeholder="Choose the condition" options={CONDITIONS} error={errors.condition} data-live="condition" />
      <Button type="submit" loading={state.phase === "sending"} disabled={state.phase === "signing-in" || state.phase === "signed-out"} data-live-submit="">
        List it
      </Button>
      {state.phase === "listed" && (
        <p className="type-body" data-live-listed={state.id}>
          Listed. Drop it off at the kiosk.
        </p>
      )}
      {state.phase === "signed-out" && <p className="type-body text-paper-11">Sign in as a seller to list.</p>}
      {state.phase === "failed" && (
        <p role="alert" className="type-body text-critical-11">
          {state.message}
        </p>
      )}
    </form>
  );
}

function LiveBrowse() {
  const [sortBy, setSortBy] = useState("newest");
  const [category, setCategory] = useState("all");
  const [result, setResult] = useState<{ key: string; total: number; items: ApiItem[] } | null>(null);

  useEffect(() => {
    const params: Record<string, string> = { sortBy, limit: "20" };
    if (category !== "all") params.category = category;
    const key = `${sortBy}|${category}`;
    itemsApi.browse(params).then(({ total, items }) => setResult({ key, total, items }));
  }, [sortBy, category]);

  return (
    <section className="surface-raised rounded-card flex flex-col gap-sp-4 p-sp-5" data-live-browse={result?.key ?? "loading"}>
      <div className="grid gap-sp-3 sm:grid-cols-2">
        <Select label="Sort" icon="sort" options={SORT} value={sortBy} onChange={(e) => setSortBy(e.target.value)} data-live="sort" />
        <Select
          label="Category"
          icon="filter"
          options={[{ value: "all", label: "All categories" }, ...CATEGORIES]}
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          data-live="browse-category"
        />
      </div>
      {result && (
        <div aria-live="polite">
          <p className="type-body" data-live-total={result.total}>
            {result.total} {result.total === 1 ? "item" : "items"} for sale
          </p>
          <ul className="type-body-sm text-paper-11">
            {result.items.map((i) => (
              <li key={i.id} className="tnum" data-live-item={i.id} data-live-price={i.price}>
                {i.title} · ₱{i.price}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

export default function SelectHarness() {
  const [live, setLive] = useState<string | null>(null);
  useEffect(() => setLive(new URLSearchParams(window.location.search).get("live")), []);

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop elements</p>
        <h1 className="type-title-1 mb-sp-3">Select</h1>
        <p className="type-body text-paper-11">
          A select is a field: the same box as a text input, the value on the left, a calm chevron on
          the right. On a phone your own picker opens; on a computer the list is a card under the
          field, the chosen row checked.
        </p>
      </header>

      {live === "sell" && (
        <section aria-labelledby="live" className="mb-sp-8 max-w-md">
          <h2 id="live" className="type-title-2 mb-sp-4">Live: list an item</h2>
          <LiveSell />
        </section>
      )}
      {live === "browse" && (
        <section aria-labelledby="live" className="mb-sp-8 max-w-3xl">
          <h2 id="live" className="type-title-2 mb-sp-4">Live: browse</h2>
          <LiveBrowse />
        </section>
      )}

      <section aria-labelledby="sizes" className="mb-sp-8 max-w-3xl">
        <h2 id="sizes" className="type-title-2 mb-sp-4">Sizes, beside a text field and a button</h2>
        <ul className="surface-raised rounded-card divide-y divide-paper-5 px-sp-4">
          {SIZES.map(([size, px]) => (
            <li key={size} className="flex items-end gap-sp-3 py-sp-4" data-size-row={size}>
              <Select size={size} label={`${size} · ${px}`} options={CONDITIONS} defaultValue="GOOD" className="flex-1" data-size-select={size} />
              <TextField size={size} label="Price" labelHidden prefix="₱" inputMode="numeric" defaultValue="150" className="w-28" data-size-field={size} />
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
          <Select label="Category" placeholder="Choose a category" options={CATEGORIES} data-rest="placeholder" />
          <Select label="Category" options={CATEGORIES} defaultValue="Shoes" data-rest="chosen" />
          <Select label="Year level" hint="As it appears on your school ID" optional placeholder="Choose a year" options={["1st", "2nd", "3rd", "4th", "5th"].map((y) => ({ value: y, label: `${y} year` }))} data-cell="hint" />
          <Select label="Condition" placeholder="Choose the condition" options={CONDITIONS} error="Choose the condition" data-rest="error" />
          <Select label="Cashout method" options={CASHOUT} defaultValue="GCASH" disabled data-cell="disabled" />
          <Select label="Cashout method" icon="wallet" options={CASHOUT} defaultValue="MAYA" data-rest="icon" />
        </div>
      </section>

      <section aria-labelledby="open" className="mb-sp-8 max-w-md">
        <h2 id="open" className="type-title-2 mb-sp-2">Open</h2>
        <p className="type-body-sm mb-sp-4 text-paper-11">
          The list opens under the field, at least as wide. The chosen row has a check; the row the
          keyboard is on has a tint and an ink ring.
        </p>
        {/* Room below so the list opens downwards at every viewport. */}
        <div className="surface-raised rounded-card p-sp-5 pb-[240px]">
          <Select label="Show" options={STATUS} defaultValue="ACTIVE" data-rest="open" />
        </div>
      </section>

      <section aria-labelledby="lists" className="mb-sp-8">
        <h2 id="lists" className="type-title-2 mb-sp-4">The shop&apos;s lists</h2>
        <div className="surface-raised rounded-card grid gap-sp-5 p-sp-5 md:grid-cols-2">
          <Select label="Category" options={CATEGORIES} defaultValue="Tech" data-list="category" />
          <Select label="Condition" options={CONDITIONS} defaultValue="LIKE_NEW" data-list="condition" />
          <Select label="Send my cashout by" icon="wallet" options={CASHOUT} defaultValue="GCASH" data-list="cashout" />
          <Select label="Sort" icon="sort" options={SORT} defaultValue="price_asc" data-list="sort" />
        </div>
      </section>

      <section aria-labelledby="papers" className="mb-sp-8">
        <h2 id="papers" className="type-title-2 mb-sp-4">On every paper</h2>
        <div className="grid gap-sp-3 md:grid-cols-3">
          {PAPERS.map(([paper, bg]) => (
            <div key={paper} className={`${bg} rounded-card flex flex-col gap-sp-3 border border-paper-5 p-sp-4`} data-paper={paper}>
              <span className="type-caption text-paper-11">{paper}</span>
              <Select label="Category" placeholder="Choose a category" options={CATEGORIES} />
              <Select label="Condition" options={CONDITIONS} placeholder="Choose the condition" error="Choose the condition" />
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
