"use client";

// Reference: design/references/components/screen-header/ (USWDS step indicator with its "3 of 5 Step name" heading; Ant Design
// navigation Steps: chevrons between steps, the current one underlined).
//
// The header of every kiosk task screen: Back and Cancel at touch size, the flow's steps, "n of N" with the step's name, and
// the screen's title. Steps are not buttons (a stray tap must not jump around a flow); Back is one large button, hidden where
// going back would mislead (the first step, after a locker opened).

import type { ReactNode } from "react";

import "./screen-header.css";

export interface ScreenHeaderProps {
  /** The flow's steps, in order (three or four short labels). Omit for a screen outside a flow (help, out of service). */
  steps?: string[];
  /** Index of the current step; steps.length marks the flow finished. */
  current?: number;
  title: string;
  description?: ReactNode;
  onBack?: () => void;
  backLabel?: string;
  onCancel?: () => void;
  cancelLabel?: string;
}

function Check() {
  return (
    <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

function Chevron() {
  return (
    <svg className="sh-chevron" viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="m9 5 7 7-7 7" />
    </svg>
  );
}

export function ScreenHeader({ steps, current = 0, title, description, onBack, backLabel = "Back", onCancel, cancelLabel = "Cancel" }: ScreenHeaderProps) {
  const n = steps?.length ?? 0;
  const finished = n > 0 && current >= n;
  const at = Math.min(current, n - 1);
  return (
    <header className="screen-header" data-screen-header={n ? `${Math.min(current + 1, n)}/${n}` : "none"}>
      <div className="sh-bar">
        {onBack ? (
          <button type="button" className="sh-button" data-sh-back="" onClick={onBack}>
            <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="m15 5-7 7 7 7" />
            </svg>
            {backLabel}
          </button>
        ) : (
          <span className="sh-spacer" />
        )}
        <span className="sh-brand type-title-3">UniThrift</span>
        {onCancel ? (
          <button type="button" className="sh-button sh-quiet" data-sh-cancel="" onClick={onCancel}>
            {cancelLabel}
          </button>
        ) : (
          <span className="sh-spacer" />
        )}
      </div>

      {n > 0 && (
        <>
          <ol className="sh-steps" aria-label="Steps">
            {steps!.map((label, i) => {
              const state = finished || i < current ? "done" : i === current ? "current" : "todo";
              return (
                <li key={label} className="sh-step" data-step={state} aria-current={state === "current" ? "step" : undefined}>
                  <span className="sh-marker">{state === "done" ? <Check /> : i + 1}</span>
                  <span className="sh-label">{label}</span>
                  {i < n - 1 && <Chevron />}
                </li>
              );
            })}
          </ol>
          <p className="sh-count" data-sh-count="">
            <span className="sh-count-number">{finished ? n : at + 1}</span>
            <span className="sh-count-of">of {n}</span>
            <span className="sh-count-name">{finished ? "Done" : steps![at]}</span>
          </p>
        </>
      )}

      <div className="sh-title">
        <h1 className="type-title-1">{title}</h1>
        {description && <p className="type-body-lg text-paper-11">{description}</p>}
      </div>
    </header>
  );
}
