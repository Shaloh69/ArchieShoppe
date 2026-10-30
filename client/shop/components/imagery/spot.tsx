// Reference: design/references/shop/theming/imagery/
//
// The shop's spot illustration style, shown on one specimen: a locker compartment. Flat, few inks,
// and the inks say what the picture is for (Atlassian spots, ref-03): "clarify" uses paper inks only,
// "encourage" adds marigold on the thing to act on, "celebrate" adds green and burst lines. The line
// is the icons' ink with round caps; the fills sit (+4, +3) out of register, like a two-colour print.
// The full art set is shop/sprites/empty-state-art; this file fixes the style it is drawn in.

export type SpotRegister = "clarify" | "encourage" | "celebrate";
export type SpotSize = "sm" | "md" | "lg";

// Literal class names, so Tailwind sees every one of them.
const SIZE: Record<SpotSize, string> = { sm: "size-spot-sm", md: "size-spot-md", lg: "size-spot-lg" };

/** 3 units on the 160 canvas: 3px at md, 2.1 at sm, 4.2 at lg. */
export const SPOT_STROKE = 3;

export interface SpotProps {
  register?: SpotRegister;
  size?: SpotSize;
  className?: string;
}

export function LockerSpot({ register = "clarify", size = "md", className = "" }: SpotProps) {
  const door = register === "clarify" ? "var(--spot-body)" : "var(--spot-accent)";
  const doorInk = register === "clarify" ? "body" : "accent";
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox="0 0 160 160"
      className={`spot ${SIZE[size]} shrink-0 ${className}`}
      data-spot="locker"
      data-register={register}
    >
      {/* Fills, out of register with the line. */}
      <g transform="translate(4 3)">
        <ellipse data-ink="shade" cx="80" cy="140" rx="56" ry="5" fill="var(--spot-shade)" />
        <rect data-ink="body" x="44" y="24" width="88" height="112" rx="8" fill="var(--spot-body)" />
        <rect data-ink="shade" x="54" y="36" width="68" height="88" rx="4" fill="var(--spot-shade)" />
        <path data-ink={doorInk} d="M54 36 L26 46 L26 128 L54 124 Z" fill={door} />
        {register === "celebrate" && (
          <rect data-ink="cheer" x="62" y="90" width="52" height="34" rx="3" fill="var(--spot-cheer)" />
        )}
      </g>

      {/* Line. */}
      <g fill="none" stroke="var(--spot-line)" strokeWidth={SPOT_STROKE} strokeLinecap="round" strokeLinejoin="round" data-ink="line">
        <line x1="24" y1="140" x2="140" y2="140" />
        <rect x="44" y="24" width="88" height="112" rx="8" />
        <rect x="54" y="36" width="68" height="88" rx="4" />
        <rect x="80" y="27.5" width="16" height="5" rx="2" />
        <path d="M54 36 L26 46 L26 128 L54 124" />
        <circle cx="33" cy="86" r="3" />
        {register === "celebrate" && (
          <>
            <rect x="62" y="90" width="52" height="34" rx="3" />
            <line x1="88" y1="90" x2="88" y2="124" />
            <line x1="138" y1="24" x2="146" y2="14" />
            <line x1="142" y1="36" x2="152" y2="33" />
            <line x1="128" y1="16" x2="130" y2="6" />
          </>
        )}
      </g>
    </svg>
  );
}
