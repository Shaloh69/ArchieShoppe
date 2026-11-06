"use client";

// Reference: design/references/components/filter-bar/
//
// Browse's search and filters. The search field on its own row: the glyph stays, a round X once
// there is text (eBay's search field, ref-03, ref-04). Under it one row of outlined pills, each
// with a chevron, that opens a card with its choices and an Apply under a rule (eBay's dropdown
// chips, ref-01, ref-02); a pill with a value is filled ink with a check and says the value (M3's
// selected filter chip, ref-05). On a phone the row scrolls sideways and the card is the modal's
// bottom sheet. Then the API's count and Clear all. Styles in filter-bar.css.
//
// The filters live in the URL (back, reload and a shared link keep them), one value per filter,
// as GET /api/items takes them; a price that is not a number, or a range upside down, is refused
// in the card before any request.

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent, type KeyboardEvent, type ReactNode } from "react";

import { Button } from "@/components/button/button";
import { RadioGroup } from "@/components/choice/choice";
import { Icon } from "@/components/icon/icon";
import { conditionWord } from "@/components/item-card/item-card";
import { FormDialog, FormError } from "@/components/modal/modal";
import { SearchField, TextField } from "@/components/text-field/text-field";

import "./filter-bar.css";

// ── the filters ───────────────────────────────────────────────────────────────

export interface Filters {
  search: string;
  category: string;
  condition: string;
  minPrice: string;
  maxPrice: string;
  sortBy: string;
}

export const NO_FILTERS: Filters = { search: "", category: "", condition: "", minPrice: "", maxPrice: "", sortBy: "" };

/** The sell form's categories: the only ones the DB holds. */
export const CATEGORIES = ["Clothing", "Accessories", "Shoes", "Tech", "Others"] as const;
export const CONDITIONS = ["NEW", "LIKE_NEW", "GOOD", "FAIR"] as const;
export const SORTS: Record<string, string> = { newest: "Newest", price_asc: "Price: low to high", price_desc: "Price: high to low" };

const KEYS = Object.keys(NO_FILTERS) as (keyof Filters)[];
const PRICE = /^\d+(\.\d{1,2})?$/;

/** The URL's filters; a value the API would refuse is dropped, not sent. */
export function parseFilters(q: URLSearchParams): Filters {
  const pick = (k: string, ok: (v: string) => boolean) => {
    const v = (q.get(k) ?? "").trim();
    return v && ok(v) ? v : "";
  };
  return {
    search: pick("search", () => true),
    category: pick("category", (v) => (CATEGORIES as readonly string[]).includes(v)),
    condition: pick("condition", (v) => (CONDITIONS as readonly string[]).includes(v)),
    minPrice: pick("minPrice", (v) => PRICE.test(v)),
    maxPrice: pick("maxPrice", (v) => PRICE.test(v)),
    sortBy: pick("sortBy", (v) => v in SORTS && v !== "newest"),
  };
}

/** What is set, as the API's query (and the URL's): "newest" is the default and never written. */
export function filtersToQuery(f: Filters): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of KEYS) if (f[k]) out[k] = f[k];
  return out;
}

const pillsSet = (f: Filters) => !!(f.category || f.condition || f.minPrice || f.maxPrice || f.sortBy);

const URL_CHANGED = "filters:url";

function subscribe(cb: () => void) {
  window.addEventListener("popstate", cb);
  window.addEventListener(URL_CHANGED, cb);
  return () => {
    window.removeEventListener("popstate", cb);
    window.removeEventListener(URL_CHANGED, cb);
  };
}

/**
 * The filters in this page's URL, and a setter that pushes a history entry: back and forward walk
 * through them. Other parameters in the URL are kept.
 */
export function useUrlFilters(): [Filters, (next: Filters) => void] {
  const search = useSyncExternalStore(subscribe, () => window.location.search, () => "");
  const filters = useMemo(() => parseFilters(new URLSearchParams(search)), [search]);
  const set = (next: Filters) => {
    const q = new URLSearchParams(window.location.search);
    for (const k of KEYS) q.delete(k);
    for (const [k, v] of Object.entries(filtersToQuery(next))) q.set(k, v);
    const qs = q.toString();
    window.history.pushState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
    window.dispatchEvent(new Event(URL_CHANGED));
  };
  return [filters, set];
}

const NARROW = "(max-width: 767.98px)";
function useNarrow() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(NARROW);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(NARROW).matches,
    () => false,
  );
}

// ── the pills' words ──────────────────────────────────────────────────────────

export type PanelKind = "category" | "condition" | "price" | "sort";

const TITLE: Record<PanelKind, string> = { category: "Category", condition: "Condition", price: "Price", sort: "Sort by" };

const peso = (v: string) => `₱${Number(v).toLocaleString("en-PH", { maximumFractionDigits: 2 })}`;

function priceWord(f: Filters) {
  if (f.minPrice && f.maxPrice) return `${peso(f.minPrice)} – ${peso(f.maxPrice)}`;
  if (f.minPrice) return `From ${peso(f.minPrice)}`;
  if (f.maxPrice) return `Up to ${peso(f.maxPrice)}`;
  return "";
}

/** The pill's label and whether it holds a value. */
function pillOf(kind: PanelKind, f: Filters): { label: string; set: boolean } {
  switch (kind) {
    case "category":
      return { label: f.category || "Category", set: !!f.category };
    case "condition":
      return { label: f.condition ? conditionWord(f.condition) : "Condition", set: !!f.condition };
    case "price":
      return { label: priceWord(f) || "Price", set: !!(f.minPrice || f.maxPrice) };
    case "sort":
      return { label: `Sort: ${SORTS[f.sortBy || "newest"]}`, set: !!f.sortBy };
  }
}

// ── the card's fields, shared by the popover and the sheet ────────────────────

/** Reads the card's form: the filter's new values, or why a price was refused. */
function readPanel(kind: PanelKind, form: HTMLFormElement): { patch: Partial<Filters> } | { fields: Record<string, string> } {
  const data = new FormData(form);
  const get = (k: string) => String(data.get(k) ?? "").trim();
  if (kind === "price") {
    const min = get("minPrice").replace(/,/g, "");
    const max = get("maxPrice").replace(/,/g, "");
    const fields: Record<string, string> = {};
    if (min && !PRICE.test(min)) fields.minPrice = "Enter a price in pesos, like 150";
    if (max && !PRICE.test(max)) fields.maxPrice = "Enter a price in pesos, like 500";
    if (!Object.keys(fields).length && min && max && Number(min) > Number(max)) fields.maxPrice = "The lowest price is above the highest";
    if (Object.keys(fields).length) return { fields };
    return { patch: { minPrice: min, maxPrice: max } };
  }
  const key = kind === "sort" ? "sortBy" : kind;
  const v = get(key);
  return { patch: { [key]: kind === "sort" && v === "newest" ? "" : v } };
}

const cleared = (kind: PanelKind): Partial<Filters> =>
  kind === "price" ? { minPrice: "", maxPrice: "" } : { [kind === "sort" ? "sortBy" : kind]: "" };

function PanelFields({ kind, filters, fieldErrors, legendHidden }: { kind: PanelKind; filters: Filters; fieldErrors: Record<string, string>; legendHidden?: boolean }) {
  // Enter on a radio applies, as it would on a text field.
  const enter = (e: KeyboardEvent<HTMLDivElement>) => {
    const t = e.target as HTMLInputElement;
    if (e.key === "Enter" && t.type === "radio") {
      e.preventDefault();
      t.form?.requestSubmit();
    }
  };
  const legend = legendHidden ? <span className="sr-only">{TITLE[kind]}</span> : TITLE[kind];

  let body: ReactNode;
  if (kind === "price") {
    body = (
      <fieldset className="filter-price" data-filter-fields="price">
        <legend className={legendHidden ? "sr-only" : "type-body-sm mb-sp-3 font-semibold text-paper-12"}>{TITLE.price}</legend>
        <p className="type-body-sm -mt-sp-2 mb-sp-3 text-paper-11">What you pay before the locker fee.</p>
        <div className="filter-price-pair">
          <TextField label="Lowest" name="minPrice" prefix="₱" inputMode="decimal" autoComplete="off" required={false} defaultValue={filters.minPrice} error={fieldErrors.minPrice} placeholder="0" />
          <TextField label="Highest" name="maxPrice" prefix="₱" inputMode="decimal" autoComplete="off" required={false} defaultValue={filters.maxPrice} error={fieldErrors.maxPrice} placeholder="Any" />
        </div>
      </fieldset>
    );
  } else {
    const options =
      kind === "category"
        ? [{ value: "", label: "Any category" }, ...CATEGORIES.map((c) => ({ value: c, label: c }))]
        : kind === "condition"
          ? [{ value: "", label: "Any condition" }, ...CONDITIONS.map((c) => ({ value: c, label: conditionWord(c) }))]
          : Object.entries(SORTS).map(([value, label]) => ({ value, label }));
    const name = kind === "sort" ? "sortBy" : kind;
    const current = kind === "sort" ? filters.sortBy || "newest" : filters[kind];
    body = <RadioGroup legend={legend} name={name} options={options} defaultValue={current} required={false} data-filter-fields={kind} />;
  }
  return (
    <div onKeyDown={enter} className="filter-fields">
      {body}
    </div>
  );
}

// ── the popover (768 and up) ──────────────────────────────────────────────────

interface PanelProps {
  kind: PanelKind;
  filters: Filters;
  onApply: (patch: Partial<Filters>) => void;
  onClose: () => void;
  /** Harness frames: refusals shown without a submit. */
  fieldErrors?: Record<string, string>;
  /** Harness frames: drawn in place, no focus moves. */
  inline?: boolean;
}

function Popover({ kind, filters, onApply, onClose, fieldErrors: forced, inline }: PanelProps) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const shown = forced ?? fieldErrors;

  useLayoutEffect(() => {
    if (inline) return;
    const root = ref.current;
    (root?.querySelector<HTMLElement>("input:checked") ?? root?.querySelector<HTMLElement>("input"))?.focus();
  }, [inline]);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const r = readPanel(kind, e.currentTarget);
    if ("fields" in r) {
      setFieldErrors(r.fields);
      const form = e.currentTarget;
      requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    onApply(r.patch);
  };

  return (
    <div
      ref={ref}
      role="dialog"
      aria-labelledby={`${id}-t`}
      className="filter-popover"
      data-filter-panel={kind}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onClose();
        }
      }}
    >
      <span id={`${id}-t`} className="sr-only">
        {TITLE[kind]}
      </span>
      <form onSubmit={submit} noValidate>
        <div className="filter-popover-body">
          <PanelFields kind={kind} filters={filters} fieldErrors={shown} />
        </div>
        <div className="filter-popover-actions">
          <Button variant="ghost" size="sm" onClick={() => onApply(cleared(kind))} data-filter-clear="">
            Clear
          </Button>
          <Button type="submit" variant="outline" size="sm" data-filter-apply="">
            Apply
          </Button>
        </div>
      </form>
    </div>
  );
}

// ── the sheet (a phone) ───────────────────────────────────────────────────────

function Sheet({ kind, filters, onApply, onClose, fieldErrors, inline }: PanelProps) {
  return (
    <FormDialog
      open
      onClose={onClose}
      title={TITLE[kind]}
      submitLabel="Apply"
      placement={inline ? "inline" : "modal"}
      preview={fieldErrors ? { fieldErrors } : undefined}
      onSubmit={(form) => {
        const r = readPanel(kind, form);
        if ("fields" in r) throw new FormError(r.fields);
        onApply(r.patch);
      }}
      data-filter-panel={kind}
    >
      {({ fieldErrors: errors }) => (
        <>
          <PanelFields kind={kind} filters={filters} fieldErrors={errors} legendHidden />
          <Button variant="ghost" size="sm" className="mt-sp-4" onClick={() => onApply(cleared(kind))} data-filter-clear="">
            {kind === "sort" ? "Back to newest" : `Clear ${TITLE[kind].toLowerCase()}`}
          </Button>
        </>
      )}
    </FormDialog>
  );
}

// ── one pill ──────────────────────────────────────────────────────────────────

function Pill({ kind, filters, open, onToggle, children }: { kind: PanelKind; filters: Filters; open: boolean; onToggle: () => void; children?: ReactNode }) {
  const { label, set } = pillOf(kind, filters);
  return (
    <div className="filter-pill-wrap" data-filter-pill-wrap={kind}>
      <button
        type="button"
        className="chip filter-pill"
        aria-haspopup="dialog"
        aria-expanded={open}
        data-applied={set ? "" : undefined}
        data-filter-pill={kind}
        onClick={onToggle}
      >
        {set && (
          <span aria-hidden className="chip-lead">
            <span className="chip-check" />
          </span>
        )}
        {set && kind !== "sort" && <span className="sr-only">{TITLE[kind]}: </span>}
        <span>{label}</span>
        <span aria-hidden className="chip-end filter-pill-chevron">
          <Icon name="expand" size="xs" />
        </span>
      </button>
      {children}
    </div>
  );
}

// ── the bar ───────────────────────────────────────────────────────────────────

export type ResultState = { state: "loading" } | { state: "ready"; total: number } | { state: "error"; message: string };

export interface FilterBarProps {
  filters: Filters;
  onChange: (next: Filters) => void;
  result: ResultState;
  onRetry?: () => void;
  /** Harness frames: a card held open (with refusals), and a forced width instead of the screen's. */
  preview?: { open?: PanelKind; fieldErrors?: Record<string, string>; draft?: Partial<Filters>; narrow?: boolean };
  className?: string;
}

const itemsWord = (n: number) => (n === 0 ? "No items match" : n === 1 ? "1 item" : `${n.toLocaleString("en-PH")} items`);

export function FilterBar({ filters, onChange, result, onRetry, preview, className = "" }: FilterBarProps) {
  const screenNarrow = useNarrow();
  const narrow = preview?.narrow ?? screenNarrow;
  const [openKind, setOpenKind] = useState<PanelKind | null>(null);
  const open = preview?.open ?? openKind;
  const rowRef = useRef<HTMLDivElement>(null);

  // The search box: typed text settles for 400 ms (or Enter) before it searches.
  const [text, setText] = useState(filters.search);
  const latest = useRef({ filters, onChange });
  latest.current = { filters, onChange };
  useEffect(() => setText(filters.search), [filters.search]);
  useEffect(() => {
    const q = text.trim();
    if (q === latest.current.filters.search) return;
    const run = () => latest.current.onChange({ ...latest.current.filters, search: q });
    if (!q) return run();
    const t = setTimeout(run, 400);
    return () => clearTimeout(t);
  }, [text]);

  const close = (focusPill = true) => {
    const kind = openKind;
    setOpenKind(null);
    if (focusPill && kind) requestAnimationFrame(() => rowRef.current?.querySelector<HTMLElement>(`[data-filter-pill="${kind}"]`)?.focus());
  };
  const apply = (patch: Partial<Filters>) => {
    onChange({ ...filters, search: text.trim(), ...patch });
    close();
  };

  // A click outside the open card closes it without applying.
  useEffect(() => {
    if (!openKind || narrow || preview?.open) return;
    const down = (e: PointerEvent) => {
      const wrap = rowRef.current?.querySelector(`[data-filter-pill-wrap="${openKind}"]`);
      if (wrap && !wrap.contains(e.target as Node)) setOpenKind(null);
    };
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [openKind, narrow, preview?.open]);

  const panel = (kind: PanelKind) => {
    if (open !== kind) return null;
    const props: PanelProps = { kind, filters: { ...filters, ...preview?.draft }, onApply: apply, onClose: () => close(), fieldErrors: preview?.fieldErrors, inline: !!preview?.open };
    return narrow ? <Sheet {...props} /> : <Popover {...props} />;
  };

  const kinds: PanelKind[] = ["category", "condition", "price", "sort"];

  return (
    <div role="search" className={`filter-bar ${className}`} data-filter-bar="" data-narrow={narrow ? "" : undefined}>
      <SearchField
        label="Search items"
        labelHidden
        placeholder="Search jackets, calculators, shoes…"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            const q = text.trim();
            if (q !== filters.search) onChange({ ...filters, search: q });
          }
        }}
        className="filter-search"
        data-filter-search=""
      />
      <div ref={rowRef} role="group" aria-label="Filters" className="filter-row" data-filter-row="">
        {kinds.map((kind) => (
          <Pill key={kind} kind={kind} filters={filters} open={open === kind} onToggle={() => (openKind === kind ? close(false) : setOpenKind(kind))}>
            {!narrow && panel(kind)}
          </Pill>
        ))}
      </div>
      {/* A phone's sheet: outside the row, which scrolls sideways and would clip an inline one. */}
      {narrow && open && panel(open)}
      <div className="filter-results" data-filter-results={result.state}>
        <p aria-live="polite" className="type-body-sm text-paper-11" data-filter-count={result.state === "ready" ? result.total : undefined}>
          {result.state === "loading" && <span className="filter-results-loading">Finding items…</span>}
          {result.state === "ready" && <span className={result.total === 0 ? "font-semibold text-paper-12" : "tnum font-semibold text-paper-12"}>{itemsWord(result.total)}</span>}
          {result.state === "error" && (
            <span className="filter-results-error" role="alert">
              <Icon name="error" size="xs" className="mt-[0.2em] shrink-0" />
              <span>Couldn&apos;t load items. {result.message}</span>
            </span>
          )}
        </p>
        <div className="flex items-center gap-sp-2">
          {result.state === "error" && onRetry && (
            <Button variant="outline" size="sm" onClick={onRetry} data-filter-retry="">
              Try again
            </Button>
          )}
          {pillsSet(filters) && (
            <Button variant="ghost" size="sm" onClick={() => onChange({ ...NO_FILTERS, search: filters.search })} data-filter-clear-all="">
              Clear all
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
