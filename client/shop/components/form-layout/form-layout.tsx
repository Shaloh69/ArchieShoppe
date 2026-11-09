"use client";

// Reference: design/references/components/form-layout/
//
// Lays out the gated fields: sections that ask a question (a fieldset with a legend), rows of two
// short related fields, a width that fits the answer, one error summary for the whole form
// (GOV.UK: focused on submit, each error a link to its field), and one place for the actions.
// It draws no field itself: the text fields, selects and buttons are the gated elements.

import { useEffect, useId, useRef, type ReactNode } from "react";

import { Icon } from "@/components/icon/icon";
import type { IconName } from "@/components/icon/map";

import "./form-layout.css";

export type FieldWidth = "short" | "medium" | "full";

export interface FormErrorItem {
  /** The field's `name`: the link focuses it. */
  name: string;
  message: string;
}

// ── Form ──────────────────────────────────────────────────────────────────────

export function FormLayout({ className = "", children, ...rest }: { className?: string; children: ReactNode } & React.FormHTMLAttributes<HTMLFormElement>) {
  return (
    <form noValidate {...rest} className={`form-layout ${className}`}>
      {children}
    </form>
  );
}

// ── Section ───────────────────────────────────────────────────────────────────

export function FormSection({ legend, hint, icon, children }: { legend: ReactNode; hint?: ReactNode; icon?: IconName; children: ReactNode }) {
  const hintId = useId();
  return (
    <fieldset className="form-section" aria-describedby={hint ? hintId : undefined} data-form-section="">
      <legend className="p-0">
        <span className="form-section-head">
          {icon && (
            <span className="form-section-glyph" data-section-glyph="">
              <Icon name={icon} size="md" />
            </span>
          )}
          <span className="type-title-3">{legend}</span>
        </span>
      </legend>
      {hint && (
        <p id={hintId} className="type-body-sm text-paper-11">
          {hint}
        </p>
      )}
      {children}
    </fieldset>
  );
}

/** Two short related fields side by side from 768, stacked on a phone. */
export function FormRow({ children }: { children: ReactNode }) {
  return (
    <div className="form-row" data-form-row="">
      {children}
    </div>
  );
}

/** A field only as wide as its answer. */
export function FormField({ width = "full", children }: { width?: FieldWidth; children: ReactNode }) {
  return (
    <div className="form-slot" data-width={width}>
      {children}
    </div>
  );
}

// ── Error summary ─────────────────────────────────────────────────────────────

/**
 * `errors` are the refused fields, `message` is the whole-form refusal (the API's reason). Give
 * `focusKey` a number that goes up on every submit: the summary takes focus each time, even when
 * the errors are the same as last time.
 */
export function ErrorSummary({
  errors = [],
  message = "",
  focusKey = 0,
  title,
  ...data
}: {
  errors?: FormErrorItem[];
  message?: string;
  focusKey?: number;
  /** Optional heading in place of the default (Phase 5E E8.3: "This account is deactivated"). */
  title?: string;
  [d: `data-${string}`]: string | undefined;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const shown = errors.length > 0 || !!message;
  useEffect(() => {
    if (shown && focusKey > 0) ref.current?.focus();
  }, [shown, focusKey]);

  if (!shown) return null;

  const goTo = (e: React.MouseEvent, name: string) => {
    e.preventDefault();
    const form = ref.current?.closest("form");
    const target = form?.querySelector<HTMLElement>(`[name="${CSS.escape(name)}"]`);
    target?.focus();
    target?.scrollIntoView({ block: "center" });
  };

  return (
    <div {...data} ref={ref} role="alert" tabIndex={-1} className="form-summary" data-error-summary="">
      <h2 className="type-title-3 flex items-center gap-sp-2 text-critical-11">
        <Icon name="error" size="md" />
        {title ?? (errors.length > 0 ? "Fix these to continue" : "Nothing was changed")}
      </h2>
      {message && (
        <p className="type-body mt-sp-2" data-summary-message="">
          {message}
        </p>
      )}
      {errors.length > 0 && (
        <ul className="type-body mt-sp-2 list-disc pl-sp-5">
          {errors.map((e) => (
            <li key={e.name}>
              <a href={`#${e.name}`} onClick={(ev) => goTo(ev, e.name)} data-summary-link={e.name}>
                {e.message}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ── Actions ───────────────────────────────────────────────────────────────────

/** Children in reading order: the secondary (Cancel / Back) first, the primary last. */
export function FormActions({ sticky, children }: { sticky?: boolean; children: ReactNode }) {
  return (
    <div className="form-actions" data-sticky={sticky ? "" : undefined} data-form-actions="">
      {children}
    </div>
  );
}
