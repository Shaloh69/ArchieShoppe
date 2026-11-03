"use client";

// Reference: design/references/shop/components/stepper/
//
// Where you are in a flow that goes one way, one step after another (the sell flow: Item, Plan,
// Review). Below 768 it is one bar per step with a line under them, "n of N" and the step's name
// (USWDS step indicator, ref-02); from 768 a labelled rail with a ring per step (Carbon progress
// indicator, ref-01). Steps before the current one are done and are buttons (going back keeps what
// was typed); the current one is `aria-current="step"`; later ones are not interactive. A step with
// a refused field shows the error mark, never colour alone. `current` equal to the number of steps
// means the flow is finished.

import { Check } from "@phosphor-icons/react";

import { Icon } from "@/components/icon/icon";

import "./stepper.css";

export interface StepDef {
  key: string;
  label: string;
}

export interface StepperProps {
  steps: StepDef[];
  /** Index of the current step; `steps.length` means every step is done. */
  current: number;
  /** Keys of steps that hold a refused field. */
  errors?: string[];
  /** Called with the step's index when a done step is pressed; without it done steps are plain. */
  onStep?: (index: number) => void;
  label?: string;
  className?: string;
  [data: `data-${string}`]: string | undefined;
}

export function Stepper({ steps, current, errors = [], onStep, label = "Progress", className = "", ...data }: StepperProps) {
  const finished = current >= steps.length;
  const at = Math.min(current, steps.length - 1);
  return (
    <nav aria-label={label} className={className} data-stepper="" {...data}>
      <ol className="stepper">
        {steps.map((step, i) => {
          const state = i < current ? "done" : i === current ? "current" : "todo";
          const hasError = errors.includes(step.key);
          const body = (
            <>
              <span className="step-bar" aria-hidden />
              <span className="step-ring" aria-hidden>
                {hasError ? <Icon name="error" size="sm" /> : state === "done" ? <Icon glyph={Check} size="sm" weight="bold" /> : i + 1}
              </span>
              <span className="step-label" title={step.label}>
                {step.label}
              </span>
              <span className="sr-only">
                {state === "done" ? ", completed" : state === "current" ? ", current step" : ", not reached yet"}
                {hasError ? ", needs fixing" : ""}
              </span>
            </>
          );
          return (
            <li key={step.key} className="step" data-step={step.key} data-state={state} data-error={hasError ? "" : undefined} aria-current={state === "current" ? "step" : undefined}>
              {state === "done" && onStep ? (
                <button type="button" className="step-body" onClick={() => onStep(i)} data-step-button={step.key}>
                  {body}
                </button>
              ) : (
                <span className="step-body">{body}</span>
              )}
            </li>
          );
        })}
      </ol>
      <p className="stepper-line type-body" data-stepper-line="">
        <span className="stepper-num" aria-hidden>
          {finished ? <Icon glyph={Check} size="sm" weight="bold" /> : at + 1}
        </span>
        <span aria-hidden>{finished ? `All ${steps.length} steps done` : `of ${steps.length}`}</span>
        {!finished && <strong>{steps[at].label}</strong>}
        <span className="sr-only" role="status">
          {finished ? `All ${steps.length} steps done` : `Step ${at + 1} of ${steps.length}: ${steps[at].label}`}
        </span>
      </p>
    </nav>
  );
}
