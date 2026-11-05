// Reference: design/references/sprites/empty-state-art/
//
// The shop's empty-state illustrations, in the gated spot style (theming/imagery, spot.tsx): one object per
// empty state on the ground line (ref-01), and the object tells the story of the state (ref-02: an empty
// receipt for no orders, an unplugged plug for offline, a torn tag for an error). Paper inks for "clarify";
// marigold on the thing to act on for "encourage". Fills sit (+4, +3) out of register with the 3-unit line.
// Composed in StateBlock's `art` slot, above the heading, the sentence and the one action.

import type { ReactNode } from "react";

import { LockerSpot, SPOT_STROKE, type SpotRegister, type SpotSize } from "./spot";

export type EmptyArtName =
  | "saved"
  | "orders"
  | "listings"
  | "notifications"
  | "search"
  | "wallet"
  | "reviews"
  | "offline"
  | "error"
  | "not-found";

export const EMPTY_ARTS: EmptyArtName[] = ["saved", "orders", "listings", "notifications", "search", "wallet", "reviews", "offline", "error", "not-found"];

/** The register each art is drawn in: encourage where the state's action is on the object. */
export const EMPTY_ART_REGISTER: Record<EmptyArtName, SpotRegister> = {
  saved: "clarify",
  orders: "clarify",
  listings: "encourage",
  notifications: "clarify",
  search: "encourage",
  wallet: "clarify",
  reviews: "clarify",
  offline: "clarify",
  error: "clarify",
  "not-found": "clarify",
};

const SIZE: Record<SpotSize, string> = { sm: "size-spot-sm", md: "size-spot-md", lg: "size-spot-lg" };

const B = "var(--spot-body)";
const S = "var(--spot-shade)";
const A = "var(--spot-accent)";

function star(cx: number, cy: number, r: number) {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const rad = (Math.PI / 5) * i - Math.PI / 2;
    const d = i % 2 ? r * 0.45 : r;
    pts.push(`${(cx + d * Math.cos(rad)).toFixed(1)} ${(cy + d * Math.sin(rad)).toFixed(1)}`);
  }
  return `M${pts.join(" L")} Z`;
}

/** [fills (drawn out of register), line] per art, on the 160 canvas. */
function drawing(name: Exclude<EmptyArtName, "listings">, accent: boolean): [ReactNode, ReactNode] {
  const act = accent ? A : B;
  const actInk = accent ? "accent" : "body";
  switch (name) {
    case "saved":
      return [
        <>
          <path data-ink="body" d="M80 46 L32 84 Q28 88 34 88 H126 Q132 88 128 84 Z" fill={B} />
          <path data-ink="shade" d="M100 126 L87 113 Q80 105 89 100 Q96 97 100 104 Q104 97 111 100 Q120 105 113 113 Z" fill={S} />
        </>,
        <>
          <path d="M80 46 Q80 22 92 22 Q100 22 100 30 Q100 36 92 38" />
          <path d="M80 46 L32 84 Q28 88 34 88 H126 Q132 88 128 84 Z" />
          <path d="M100 88 V98" />
          <path d="M100 126 L87 113 Q80 105 89 100 Q96 97 100 104 Q104 97 111 100 Q120 105 113 113 Z" />
        </>,
      ];
    case "orders":
      return [
        <path data-ink="body" d="M48 22 H112 V128 L104 122 L96 128 L88 122 L80 128 L72 122 L64 128 L56 122 L48 128 Z" fill={B} />,
        <>
          <path d="M48 22 H112 V128 L104 122 L96 128 L88 122 L80 128 L72 122 L64 128 L56 122 L48 128 Z" />
          <path d="M60 42 H100" />
          <path d="M60 56 H86" />
          <path d="M60 84 H100" strokeDasharray="6 7" />
          <path d="M60 100 H100" strokeDasharray="6 7" />
        </>,
      ];
    case "notifications":
      return [
        <>
          <path data-ink="body" d="M52 104 Q52 54 80 50 Q108 54 108 104 L118 116 H42 Z" fill={B} />
          <path data-ink="shade" d="M42 116 H118 L114 108 H46 Z" fill={S} />
        </>,
        <>
          <circle cx="80" cy="42" r="6" />
          <path d="M52 104 Q52 54 80 50 Q108 54 108 104 L118 116 H42 Z" />
          <path d="M70 126 Q80 136 90 126" />
          <path d="M66 74 Q70 66 78 64" strokeWidth={2} />
        </>,
      ];
    case "search":
      return [
        <>
          <rect data-ink="shade" x="24" y="98" width="112" height="10" rx="2" fill={S} />
          <circle data-ink={actInk} cx="92" cy="68" r="26" fill={act} />
        </>,
        <>
          <path d="M24 98 H136" />
          <path d="M24 108 H136" />
          <path d="M32 108 V140" />
          <path d="M128 108 V140" />
          <circle cx="92" cy="68" r="26" />
          <path d="M111 87 L128 104" strokeWidth={SPOT_STROKE * 2} />
          <path d="M80 56 Q84 50 92 50" strokeWidth={2} />
        </>,
      ];
    case "wallet":
      return [
        <>
          <path data-ink="body" d="M30 58 H124 Q130 58 130 64 V124 Q130 130 124 130 H36 Q30 130 30 124 Z" fill={B} />
          <rect data-ink="shade" x="104" y="80" width="26" height="24" rx="5" fill={S} />
        </>,
        <>
          <path d="M30 64 Q30 46 46 44 H110 V58" />
          <path d="M30 58 H124 Q130 58 130 64 V124 Q130 130 124 130 H36 Q30 130 30 124 Z" />
          <rect x="104" y="80" width="26" height="24" rx="5" />
          <circle cx="115" cy="92" r="3" />
          <circle cx="64" cy="94" r="14" strokeDasharray="5 6" />
        </>,
      ];
    case "reviews":
      return [
        <path data-ink="body" d="M34 36 H126 Q132 36 132 42 V98 Q132 104 126 104 H64 L46 120 V104 H40 Q34 104 34 98 Z" fill={B} />,
        <>
          <path d="M34 36 H126 Q132 36 132 42 V98 Q132 104 126 104 H64 L46 120 V104 H40 Q34 104 34 98 Z" />
          <path d={star(58, 66, 11)} />
          <path d={star(83, 66, 11)} />
          <path d={star(108, 66, 11)} />
          <path d="M52 88 H114" strokeDasharray="6 7" />
        </>,
      ];
    case "offline":
      return [
        <>
          <rect data-ink="body" x="20" y="60" width="40" height="52" rx="7" fill={B} />
          <rect data-ink="shade" x="90" y="66" width="38" height="40" rx="7" fill={S} />
        </>,
        <>
          <rect x="20" y="60" width="40" height="52" rx="7" />
          <path d="M34 78 V86" />
          <path d="M46 78 V86" />
          <rect x="90" y="66" width="38" height="40" rx="7" />
          <path d="M90 78 H76" />
          <path d="M90 94 H76" />
          <path d="M128 86 Q148 86 148 110 Q148 140 120 140" />
          <path d="M66 62 L70 68" strokeWidth={2} />
          <path d="M66 110 L70 104" strokeWidth={2} />
        </>,
      ];
    case "error":
      return [
        <>
          <path data-ink="body" d="M24 62 L58 50 L72 58 L66 68 L74 78 L68 90 L58 102 L24 90 Z" fill={B} />
          <path data-ink="body" d="M86 58 L124 58 Q132 58 132 66 V94 Q132 102 124 102 L82 102 L90 90 L84 78 L92 68 Z" fill={B} />
        </>,
        <>
          <path d="M24 62 L58 50 L72 58 L66 68 L74 78 L68 90 L58 102 L24 90 Z" />
          <circle cx="38" cy="76" r="4" />
          <path d="M86 58 L124 58 Q132 58 132 66 V94 Q132 102 124 102 L82 102 L90 90 L84 78 L92 68 Z" />
          <path d="M100 74 H120" />
          <path d="M100 86 H114" />
          <path d="M38 72 Q30 50 44 36" strokeDasharray="5 6" />
        </>,
      ];
    case "not-found":
      return [
        <path data-ink="body" d="M36 40 H110 L124 54 L110 68 H36 Z" fill={B} />,
        <>
          <path d="M80 140 V68" />
          <path d="M80 40 V30" />
          <path d="M36 40 H110 L124 54 L110 68 H36 Z" />
          <path d="M68 48 Q68 44 74 44 Q80 44 80 49 Q80 53 75 55 V57" strokeWidth={2.5} />
          <circle cx="75" cy="62" r="1.5" fill="var(--spot-line)" />
          <path d="M60 140 H100" />
        </>,
      ];
  }
}

export interface EmptyArtProps {
  name: EmptyArtName;
  size?: SpotSize;
  /** Defaults to the art's own register (EMPTY_ART_REGISTER). */
  register?: SpotRegister;
  className?: string;
}

export function EmptyArt({ name, size = "md", register, className = "" }: EmptyArtProps) {
  const reg = register ?? EMPTY_ART_REGISTER[name];
  if (name === "listings") {
    return (
      <span className="contents" data-empty-art="listings">
        <LockerSpot register={reg} size={size} className={className} />
      </span>
    );
  }
  const [fills, line] = drawing(name, reg !== "clarify");
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox="0 0 160 160"
      className={`spot ${SIZE[size]} shrink-0 ${className}`}
      data-empty-art={name}
      data-register={reg}
    >
      <g transform="translate(4 3)">
        <ellipse data-ink="shade" cx="80" cy="144" rx="54" ry="4" fill={S} />
        {fills}
      </g>
      <g fill="none" stroke="var(--spot-line)" strokeWidth={SPOT_STROKE} strokeLinecap="round" strokeLinejoin="round" data-ink="line">
        {name !== "not-found" && name !== "offline" && <line x1="24" y1="140" x2="136" y2="140" />}
        {line}
      </g>
    </svg>
  );
}
