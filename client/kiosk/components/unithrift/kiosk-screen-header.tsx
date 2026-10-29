"use client";

import type { ReactNode } from "react";
import { Mascot, type MascotPose } from "@unithrift/design-system/react";

/**
 * Phase 5B §5B.7: the header every revamped kiosk task screen opens with (code entry,
 * /buy/login): the mascot on its halo, an eyebrow naming the task, a large title. One
 * component so the screens read as one flow on the portrait kiosk.
 */
export function KioskScreenHeader({
  eyebrow,
  title,
  description,
  mascotPose = "idle",
}: {
  eyebrow: string;
  title: string;
  description: ReactNode;
  mascotPose?: MascotPose;
}) {
  return (
    <header className="flex flex-col items-center text-center">
      <div className="relative h-32 w-32">
        <span aria-hidden className="mascot-halo" />
        <Mascot className="relative h-32 w-32" pose={mascotPose} />
      </div>
      <span className="mt-6 inline-flex items-center gap-2 rounded-full border border-border-subtle bg-surface-bg-2 px-4 py-1.5 text-base font-semibold uppercase tracking-[0.14em] text-brand-primary-700">
        <span aria-hidden className="h-2 w-2 rounded-full bg-brand-primary-500" />
        {eyebrow}
      </span>
      <h1 className="mt-4 text-5xl font-semibold tracking-tight text-text-1">
        {title}
      </h1>
      <p className="mt-3 max-w-2xl text-xl leading-relaxed text-text-2">
        {description}
      </p>
    </header>
  );
}

/**
 * Three steps of the task, the current one highlighted: "what happens next" at a glance.
 * Steps before `current` show a check, so the later screens of a flow read as progress;
 * `current={3}` marks the whole task done.
 */
export function KioskSteps({
  steps,
  current = 0,
  className = "mt-12 max-w-3xl",
}: {
  steps: [string, string, string];
  current?: number;
  className?: string;
}) {
  return (
    <ol className={`mx-auto grid w-full grid-cols-3 gap-4 ${className}`}>
      {steps.map((step, i) => {
        const done = i < current;
        return (
          <li
            key={step}
            aria-current={i === current ? "step" : undefined}
            className={`flex items-center gap-3 rounded-2xl border px-4 py-4 ${
              i === current
                ? "border-brand-primary-300 bg-surface-bg-1 text-text-1"
                : done
                  ? "border-status-success-600/30 bg-surface-bg-2/60 text-text-2"
                  : "border-border-subtle bg-surface-bg-2/60 text-text-3"
            }`}
          >
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg font-bold ${
                i === current
                  ? "bg-brand-primary-700 text-white"
                  : done
                    ? "bg-status-success-600 text-white"
                    : "bg-surface-bg-3 text-text-2"
              }`}
            >
              {done ? <span aria-label="done">✓</span> : i + 1}
            </span>
            <span className="text-lg font-medium leading-snug">{step}</span>
          </li>
        );
      })}
    </ol>
  );
}
