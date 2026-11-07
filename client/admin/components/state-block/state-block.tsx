// Ported unchanged from client/shop/components/state-block/state-block.tsx: the gated template item (owner 2026-11-04, one overall template;
// CLAUDE.md §1 rule 2a). Admin's NEW pages build on it; keep in step with the shop copy.
"use client";

// Reference: design/references/components/state-block/
//
// What to show where a list, a page or a request has nothing to show: a small centred block of a
// glyph, a heading, one sentence and one next step (Primer's blankslate, ref-01), whose sentence
// says what happened, what was kept safe and where to go (GOV.UK's problem page, ref-02). Six
// variants: empty, empty after a filter, error, offline, not found, runtime error. An error is
// never drawn as an empty list. Styles in state-block.css.

import { WifiSlash } from "@phosphor-icons/react";
import { useEffect, useId, type ReactNode } from "react";

import { Button, ButtonLink } from "@/components/button/button";
import { Icon } from "@/components/icon/icon";
import type { IconName } from "@/components/icon/map";

import "./state-block.css";

export type StateVariant = "empty" | "filtered" | "error" | "offline" | "not-found" | "runtime";

const SAFE = "Your wallet and your listings are unchanged.";

const COPY: Record<StateVariant, { title: string; body: ReactNode; icon?: IconName }> = {
  empty: { title: "Nothing here yet", body: "What you do in the shop will show up here.", icon: "bag" },
  filtered: { title: "Nothing matches", body: "Try fewer filters, or clear them to see everything.", icon: "filter" },
  error: { title: "That did not load", body: SAFE, icon: "warning" },
  offline: { title: "You are offline", body: `${SAFE} We will try again when you are back online.` },
  "not-found": { title: "This page is not on the shelf", body: "The link may be old or the page may have moved. Nothing on your account was affected.", icon: "unknown" },
  runtime: { title: "Something went wrong", body: `The page hit a problem of its own. ${SAFE}`, icon: "warning" },
};

/** Whether a failed request was a lost connection (apiFetch: no status; fetch: "Failed to fetch"). */
export function isOffline(e: unknown): boolean {
  const err = e as { status?: number; message?: string; name?: string } | null;
  return !!err && (err.status === 0 || err.message === "Failed to fetch" || err.name === "TypeError");
}

/** The variant a failed request is: offline when the connection was lost, otherwise an error. */
export function variantOf(e: unknown): "offline" | "error" {
  return isOffline(e) ? "offline" : "error";
}

/** The API's own reason, when it gave one; nothing for a lost connection. */
export function reasonOf(e: unknown): string | undefined {
  if (isOffline(e)) return undefined;
  const message = (e as { message?: string } | null)?.message;
  return message || undefined;
}

export interface StateAction {
  label: string;
  /** A real link, for going somewhere. */
  href?: string;
  /** For trying again; the button is busy while `busy`. */
  onClick?: () => void;
  busy?: boolean;
}

export interface StateBlockProps {
  variant: StateVariant;
  /** Overrides the variant's heading. */
  title?: ReactNode;
  /** Overrides the variant's sentence. */
  children?: ReactNode;
  /** The API's reason, shown above the safety line. */
  reason?: string;
  action?: StateAction;
  secondary?: { label: string; href: string };
  /** A runtime message for developers, kept inside a closed "Details". */
  details?: string;
  /** An illustration (sprites/empty-state-art) in place of the glyph circle; the default stays the glyph. */
  art?: ReactNode;
  /** "inline" sits in a section; "page" fills the viewport. */
  size?: "inline" | "page";
  className?: string;
  [data: `data-${string}`]: string | undefined;
}

export function StateBlock({ variant, title, children, reason, action, secondary, details, art, size = "inline", className = "", ...data }: StateBlockProps) {
  const copy = COPY[variant];
  const headingId = useId();
  const loud = variant === "error" || variant === "offline" || variant === "runtime";

  // Offline retries by itself when the browser says the connection is back.
  const retry = action?.onClick;
  useEffect(() => {
    if (variant !== "offline" || !retry) return;
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [variant, retry]);

  return (
    <section
      {...data}
      className={`state-block ${className}`}
      data-state-block={variant}
      data-size={size}
      role={loud ? "alert" : "status"}
      aria-labelledby={headingId}
    >
      {art ? (
        // sprites/empty-state-art: a page's own illustration in place of the glyph (design/references/sprites/empty-state-art/).
        <span className="state-art" aria-hidden data-state-art="">
          {art}
        </span>
      ) : (
        <span className="state-glyph" aria-hidden>
          {variant === "offline" ? <Icon glyph={WifiSlash} size="xl" weight="duotone" /> : <Icon name={copy.icon} size="xl" weight="duotone" />}
        </span>
      )}
      <h2 id={headingId} className="type-title-3">
        {title ?? copy.title}
      </h2>
      <p className="type-body state-body">
        {reason && (
          <>
            <span data-state-reason="">{reason}</span>{" "}
          </>
        )}
        {children ?? copy.body}
      </p>
      {(action || secondary) && (
        <div className="state-actions">
          {action &&
            (action.href ? (
              <ButtonLink href={action.href} data-state-action="">
                {action.label}
              </ButtonLink>
            ) : (
              <Button onClick={action.onClick} loading={action.busy} data-state-action="">
                {action.label}
              </Button>
            ))}
          {secondary && (
            <ButtonLink href={secondary.href} variant="ghost" data-state-secondary="">
              {secondary.label}
            </ButtonLink>
          )}
        </div>
      )}
      {details && (
        <details className="state-details type-body-sm">
          <summary>Details</summary>
          <pre data-state-details="">{details}</pre>
        </details>
      )}
    </section>
  );
}
