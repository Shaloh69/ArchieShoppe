// Ported unchanged from client/shop/components/icon/icon.tsx: the gated template item (owner 2026-11-04, one overall template;
// CLAUDE.md §1 rule 2a). Admin's NEW pages build on it; keep in step with the shop copy.
"use client";

// Reference: design/references/theming/iconography/
//
// The shop's one way to draw an icon. Size is a token tied to a type role and picks the
// weight (Apple SF weights and scales, ref-03): xs is bold (regular's 1px stroke is too faint
// on paper), xl is duotone, the rest regular. `selected` switches the outline to its fill twin
// (Apple variants, ref-04). Colour is always currentColor, from a text colour class.
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import type { ButtonHTMLAttributes } from "react";

// The meanings: the gated map plus the rest of the set (sprites/icon-set, set.ts).
import { ALL_ICONS, type AnyIconName as IconName } from "./set";

export type IconSize = "xs" | "sm" | "md" | "lg" | "xl";
export type IconWeight = "regular" | "bold" | "fill" | "duotone";

// Literal class names, so Tailwind sees every one of them.
const SIZE: Record<IconSize, string> = {
  xs: "size-icon-xs",
  sm: "size-icon-sm",
  md: "size-icon-md",
  lg: "size-icon-lg",
  xl: "size-icon-xl",
};

const DEFAULT_WEIGHT: Record<IconSize, IconWeight> = {
  xs: "bold",
  sm: "regular",
  md: "regular",
  lg: "regular",
  xl: "duotone",
};

/** The weight an icon actually renders: duotone needs 32px or more, xs never goes under bold. */
export function resolveWeight(size: IconSize, weight?: IconWeight, selected?: boolean): IconWeight {
  if (selected) return "fill";
  const w = weight ?? DEFAULT_WEIGHT[size];
  if (w === "duotone" && (size === "xs" || size === "sm" || size === "md")) return "regular";
  if (w === "regular" && size === "xs") return "bold";
  return w;
}

export interface IconProps {
  /** A meaning from the map (map.ts); pages use this. */
  name?: IconName;
  /** A glyph directly, for client components that need one outside the map. */
  glyph?: PhosphorIcon;
  size?: IconSize;
  weight?: IconWeight;
  /** Selected or on: the fill twin. */
  selected?: boolean;
  /** Only for an icon that stands alone and carries meaning; otherwise it is decorative. */
  label?: string;
  className?: string;
  [data: `data-${string}`]: string | undefined;
}

export function Icon({ name, glyph, size = "md", weight, selected, label, className = "", ...data }: IconProps) {
  const Glyph = glyph ?? (name ? ALL_ICONS[name] : undefined);
  if (!Glyph) return null;
  const w = resolveWeight(size, weight, selected);
  const a11y = label ? { role: "img", "aria-label": label } : { "aria-hidden": true as const };
  return (
    <Glyph
      {...data}
      {...a11y}
      focusable="false"
      weight={w}
      className={`${SIZE[size]} shrink-0 ${w === "duotone" ? "icon-duotone" : ""} ${className}`}
      data-icon={name ?? Glyph.displayName}
      data-size={size}
      data-weight={w}
    />
  );
}

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  name: IconName;
  /** The button's accessible name: an icon-only button always has one. */
  label: string;
  size?: Extract<IconSize, "sm" | "md">;
  /** A toggle (saved, a filter): pressed shows the fill twin and sets aria-pressed. */
  pressed?: boolean;
}

/** An icon-only button: a 44 x 44 hit area, the name on the button, the icon hidden. */
export function IconButton({ name, label, size = "md", pressed, className = "", type = "button", ...rest }: IconButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      aria-label={label}
      aria-pressed={pressed}
      className={`rounded-pill inline-flex size-11 shrink-0 items-center justify-center text-paper-12 transition-colors hover:bg-paper-4 active:bg-paper-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper-12 disabled:pointer-events-none disabled:text-paper-7 ${className}`}
    >
      <Icon name={name} size={size} selected={pressed} />
    </button>
  );
}
