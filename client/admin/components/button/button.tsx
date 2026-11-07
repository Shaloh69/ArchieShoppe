// Ported unchanged from client/shop/components/button/button.tsx: the gated template item (owner 2026-11-04, one overall template;
// CLAUDE.md §1 rule 2a). Admin's NEW pages build on it; keep in step with the shop copy.
"use client";

// Reference: design/references/elements/button/
//
// The shop's one button. Sizes, shape and the variants ranked by emphasis follow M3's
// configurations (ref-01); every state is one layer of the label's own colour over the
// container, hover 8 % and press 14 % (M3 state layers, ref-02); the variants map onto the
// palette's step jobs as Radix's do, and the filled ones carry Radix classic's bevel, a lit top
// edge and a dark bottom edge that flattens when pressed (ref-03); loading keeps the width and
// puts a spinner where the label was (ref-04). Primary is ink, not marigold: the palette record
// keeps "press this" and "this is UniThrift" apart.
import { CircleNotch } from "@phosphor-icons/react";
import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, MouseEvent, ReactNode } from "react";

import { Icon, type IconSize } from "@/components/icon/icon";
import type { IconName } from "@/components/icon/map";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

// Literal class names, so Tailwind sees every one of them.
const BASE =
  "relative isolate inline-flex shrink-0 items-center justify-center gap-sp-2 rounded-control whitespace-nowrap select-none " +
  "transition-[background-color,box-shadow,translate] duration-[120ms] " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper-12 " +
  // the state layer: currentColor between the container and the label
  "before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:bg-current before:opacity-0 before:transition-opacity before:duration-[120ms]";

const LIVE_LAYER = "hover:before:opacity-[0.08] active:before:opacity-[0.14]";

const SIZE: Record<ButtonSize, string> = {
  sm: "h-9 px-sp-3 type-body-sm font-semibold",
  md: "h-11 px-4 type-body font-semibold",
  lg: "h-13 px-6 type-body-lg font-semibold",
};

const ICON_SIZE: Record<ButtonSize, IconSize> = { sm: "xs", md: "sm", lg: "md" };

const BEVEL =
  "shadow-[inset_0_1px_0_rgb(255_255_255/0.16),inset_0_-2px_0_rgb(0_0_0/0.3)]";
const BEVEL_PRESSED =
  "active:translate-y-px active:shadow-[inset_0_1px_0_rgb(255_255_255/0.08),inset_0_-1px_0_rgb(0_0_0/0.3)] motion-reduce:active:translate-y-0";

const VARIANT: Record<ButtonVariant, string> = {
  primary: `bg-paper-12 text-on-paper ${BEVEL}`,
  secondary: "bg-paper-3 text-paper-12",
  outline: "border border-paper-8 bg-paper-1 text-paper-12",
  ghost: "bg-transparent text-paper-12",
  danger: `bg-critical-9 text-on-critical ${BEVEL}`,
};

const PRESSABLE: Record<ButtonVariant, string> = {
  primary: BEVEL_PRESSED,
  secondary: "",
  outline: "",
  ghost: "",
  danger: BEVEL_PRESSED,
};

const DISABLED: Record<ButtonVariant, string> = {
  primary: "bg-paper-4 text-paper-8",
  secondary: "bg-paper-4 text-paper-8",
  outline: "border border-paper-6 bg-transparent text-paper-8",
  ghost: "bg-transparent text-paper-8",
  danger: "bg-paper-4 text-paper-8",
};

interface Look {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Leading icon, from the meaning map. */
  icon?: IconName;
  /** Trailing icon, from the meaning map. */
  iconEnd?: IconName;
  /** Full width: a phone's main action. */
  block?: boolean;
}

function classes({ variant = "primary", size = "md", block }: Look, state: "live" | "loading" | "disabled") {
  return [
    BASE,
    SIZE[size],
    block ? "w-full" : "",
    state === "disabled" ? `${DISABLED[variant]} cursor-not-allowed` : VARIANT[variant],
    state === "live" ? `${LIVE_LAYER} ${PRESSABLE[variant]} cursor-pointer` : "",
    state === "loading" ? "cursor-progress" : "",
  ].join(" ");
}

function Content({ icon, iconEnd, size = "md", children }: Look & { children: ReactNode }) {
  return (
    <>
      {icon && <Icon name={icon} size={ICON_SIZE[size]} />}
      <span>{children}</span>
      {iconEnd && <Icon name={iconEnd} size={ICON_SIZE[size]} />}
    </>
  );
}

export interface ButtonProps extends Look, ButtonHTMLAttributes<HTMLButtonElement> {
  /** Working: a spinner over the label, the same width, and pressing it does nothing. */
  loading?: boolean;
}

export function Button({ variant, size, icon, iconEnd, block, loading, disabled, type = "button", className = "", onClick, children, ...rest }: ButtonProps) {
  const look = { variant, size, icon, iconEnd, block };
  const state = disabled ? "disabled" : loading ? "loading" : "live";

  // Loading is aria-disabled, not disabled: the attribute would throw keyboard focus to the
  // page in the middle of a submit. So the click (and a form's implicit submit, which is a
  // click on this button) is swallowed here.
  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    if (loading) {
      e.preventDefault();
      return;
    }
    onClick?.(e);
  };

  return (
    <button
      {...rest}
      type={type}
      disabled={disabled}
      aria-disabled={loading || undefined}
      aria-busy={loading || undefined}
      onClick={handleClick}
      data-variant={variant ?? "primary"}
      data-size={size ?? "md"}
      data-state={state}
      className={`${classes(look, state)} ${className}`}
    >
      {loading ? (
        <>
          <span className="inline-flex items-center gap-sp-2 opacity-0">
            <Content {...look}>{children}</Content>
          </span>
          <span aria-hidden className="absolute inset-0 flex items-center justify-center">
            <Icon glyph={CircleNotch} size={ICON_SIZE[size ?? "md"]} weight="bold" className="animate-[spin_0.8s_linear_infinite] motion-reduce:animate-none" data-spinner="" />
          </span>
        </>
      ) : (
        <Content {...look}>{children}</Content>
      )}
    </button>
  );
}

export interface ButtonLinkProps extends Look, Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  href: string;
}

/** Navigation that looks like a button: stays a real link (new tab, crawlable). */
export function ButtonLink({ variant, size, icon, iconEnd, block, href, className = "", children, ...rest }: ButtonLinkProps) {
  const look = { variant, size, icon, iconEnd, block };
  return (
    <Link
      {...rest}
      href={href}
      data-variant={variant ?? "primary"}
      data-size={size ?? "md"}
      className={`${classes(look, "live")} ${className}`}
    >
      <Content {...look}>{children}</Content>
    </Link>
  );
}
