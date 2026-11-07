// Ported unchanged from client/shop/components/tabs/tabs.tsx: the gated template item (owner 2026-11-04, one overall template;
// CLAUDE.md §1 rule 2a). Admin's NEW pages build on it; keep in step with the shop copy.
"use client";

// Reference: design/references/components/tabs-segmented/
//
// Tabs switch between panels of different content on one page (Orders: Purchases / Sales; Wallet:
// Top up / Cash out): labels in a row on a hairline, the chosen one ink with a bar its full width
// under it (M3's secondary tabs, ref-01), an optional glyph and count (M3 icon tabs, ref-02). Each
// tab is a real link to its `?tab=`, and the open panel is labelled by its tab (GOV.UK, ref-04);
// arrows move and select, Home / End, one tab in the Tab order.
//
// A segmented control is one setting shown as a pill split by dividers, the chosen segment ink
// with a check (M3's single-select segmented button, ref-03): radios in a fieldset, so arrows and
// forms work as they do for any radio. Styles in tabs.css.

import { useLayoutEffect, useMemo, useRef, useSyncExternalStore, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";

import { CountBadge } from "@/components/chip/chip";
import { Icon } from "@/components/icon/icon";
import type { IconName } from "@/components/icon/map";

import "./tabs.css";

// ── the URL ───────────────────────────────────────────────────────────────────

const URL_CHANGED = "tabs:url";

function subscribe(cb: () => void) {
  window.addEventListener("popstate", cb);
  window.addEventListener(URL_CHANGED, cb);
  return () => {
    window.removeEventListener("popstate", cb);
    window.removeEventListener(URL_CHANGED, cb);
  };
}

/** A value outside `allowed`, or none, is the fallback, which is never written. */
export function urlWith(name: string, value: string, fallback: string) {
  const q = new URLSearchParams(typeof window === "undefined" ? "" : window.location.search);
  if (value === fallback) q.delete(name);
  else q.set(name, value);
  const qs = q.toString();
  return `${typeof window === "undefined" ? "" : window.location.pathname}${qs ? `?${qs}` : ""}`;
}

/**
 * One parameter of this page's URL, limited to `allowed`; setting it pushes a history entry, so
 * back and forward walk through the choices. Other parameters are kept.
 */
export function useUrlParam(name: string, allowed: readonly string[], fallback: string): [string, (value: string) => void] {
  const search = useSyncExternalStore(subscribe, () => window.location.search, () => "");
  const value = useMemo(() => {
    const v = new URLSearchParams(search).get(name) ?? "";
    return allowed.includes(v) ? v : fallback;
  }, [search, name, allowed, fallback]);
  const set = (next: string) => {
    window.history.pushState(null, "", urlWith(name, next, fallback));
    window.dispatchEvent(new Event(URL_CHANGED));
  };
  return [value, set];
}

// ── Tabs ──────────────────────────────────────────────────────────────────────

export interface TabItem {
  key: string;
  label: string;
  icon?: IconName;
  /** A count after the label ("Sales 3"); 0 is not drawn. */
  count?: number;
  disabled?: boolean;
}

export interface TabsProps {
  /** Names the tab list for screen readers: "Your orders". */
  label: string;
  tabs: TabItem[];
  value: string;
  onChange: (key: string) => void;
  /** The ids of tabs and panels start with it; give TabPanel the same. */
  idBase: string;
  /** Each tab's link, so it opens in a new tab or without JavaScript: `?tab=<key>`. */
  hrefFor?: (key: string) => string;
  /** fill: equal widths across the row (a phone's two or three tabs). hug: as wide as the label. */
  fit?: "fill" | "hug";
  className?: string;
}

export const tabId = (base: string, key: string) => `${base}-tab-${key}`;
export const panelId = (base: string, key: string) => `${base}-panel-${key}`;

export function Tabs({ label, tabs, value, onChange, idBase, hrefFor, fit = "hug", className = "" }: TabsProps) {
  const row = useRef<HTMLDivElement>(null);

  // The chosen tab scrolled into view inside the row (never the page) when the row overflows.
  useLayoutEffect(() => {
    const r = row.current;
    const t = r?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!r || !t || r.scrollWidth <= r.clientWidth) return;
    const left = t.offsetLeft - r.offsetLeft;
    if (left < r.scrollLeft) r.scrollLeft = left - 16;
    else if (left + t.offsetWidth > r.scrollLeft + r.clientWidth) r.scrollLeft = left + t.offsetWidth - r.clientWidth + 16;
  }, [value]);

  const enabled = tabs.filter((t) => !t.disabled);

  const keyDown = (e: KeyboardEvent<HTMLAnchorElement>) => {
    const at = enabled.findIndex((t) => t.key === value);
    const go = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: enabled.length - 1 }[e.key];
    if (go === undefined) return;
    e.preventDefault();
    const next = enabled[(go + enabled.length) % enabled.length];
    onChange(next.key);
    requestAnimationFrame(() => document.getElementById(tabId(idBase, next.key))?.focus());
  };

  return (
    <div ref={row} role="tablist" aria-label={label} className={`tabs ${className}`} data-fit={fit} data-tabs={idBase}>
      {tabs.map((t) => {
        const selected = t.key === value;
        return (
          <a
            key={t.key}
            id={tabId(idBase, t.key)}
            role="tab"
            href={t.disabled ? undefined : (hrefFor?.(t.key) ?? `#${panelId(idBase, t.key)}`)}
            aria-selected={selected}
            aria-controls={panelId(idBase, t.key)}
            aria-disabled={t.disabled || undefined}
            tabIndex={selected ? 0 : -1}
            className="tab"
            data-tab={t.key}
            onClick={(e: MouseEvent<HTMLAnchorElement>) => {
              // A modified click opens the link where the user asked; a plain one switches here.
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
              e.preventDefault();
              if (!t.disabled && !selected) onChange(t.key);
            }}
            onKeyDown={keyDown}
          >
            {t.icon && <Icon name={t.icon} size="sm" />}
            <span>{t.label}</span>
            {!!t.count && <CountBadge count={t.count} tone={selected ? "ink" : "outline"} srLabel={`(${t.count})`} />}
          </a>
        );
      })}
    </div>
  );
}

export function TabPanel({ idBase, tabKey, children, className = "" }: { idBase: string; tabKey: string; children: ReactNode; className?: string }) {
  return (
    <div role="tabpanel" id={panelId(idBase, tabKey)} aria-labelledby={tabId(idBase, tabKey)} tabIndex={0} className={`tab-panel ${className}`} data-tab-panel={tabKey}>
      {children}
    </div>
  );
}

// ── Segmented control ─────────────────────────────────────────────────────────

export interface SegmentOption {
  value: string;
  label: string;
  icon?: IconName;
  disabled?: boolean;
}

export interface SegmentedControlProps {
  /** The setting's name: "View". */
  legend: string;
  /** Keeps the legend for screen readers only, where the place says it. */
  legendHidden?: boolean;
  name: string;
  options: SegmentOption[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
  [data: `data-${string}`]: string | undefined;
}

export function SegmentedControl({ legend, legendHidden, name, options, value, onChange, className = "", ...data }: SegmentedControlProps) {
  return (
    <fieldset className={`segmented-field ${className}`} {...data}>
      <legend className={legendHidden ? "sr-only" : "type-body-sm mb-sp-2 font-semibold text-paper-12"}>{legend}</legend>
      <div className="segmented" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
        {options.map((o) => (
          <label key={o.value} className="segment" data-segment={o.value}>
            <input type="radio" name={name} value={o.value} checked={value === o.value} disabled={o.disabled} onChange={() => onChange(o.value)} className="segment-input" />
            <span aria-hidden className="segment-lead">
              {value === o.value ? <span className="chip-check" /> : o.icon ? <Icon name={o.icon} size="xs" /> : null}
            </span>
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
