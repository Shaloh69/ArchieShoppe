// Reference: design/references/sprites/instruction-art/ (AIGA and NPS locker pictograms: the locker as a heavy frame, one
// clear silhouette inside, one idea per picture, equal tiles) drawn in the gated template's spot style
// (design/references/theming/imagery/, client/shop/components/imagery/spot.tsx: one-line ink, fills out of register, one
// marigold accent on the acted-on thing; the same locker geometry as the shop's LockerSpot).
//
// Four moments at the kiosk: open (press Open locker, the door swings), place (the item goes in), take (it comes out),
// close (the door shut, done).

import type { ReactNode } from "react";

import "./instruction-art.css";

export type InstructionName = "open" | "place" | "take" | "close";
export const INSTRUCTIONS: InstructionName[] = ["open", "place", "take", "close"];

const LABEL: Record<InstructionName, string> = {
  open: "Press Open locker: the door unlocks",
  place: "Put your item in the locker",
  take: "Take your item out of the locker",
  close: "Close the door until it clicks",
};

const STROKE = 3;
const B = "var(--spot-body)";
const S = "var(--spot-shade)";
const A = "var(--spot-accent)";
const C = "var(--spot-cheer)";

/** The template's tote with a tag: the item in every picture. */
function Tote({ x, y, fill = A }: { x: number; y: number; fill?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 10 H34 L31 40 H3 Z" fill={fill} transform="translate(3 2)" data-ink="accent" />
      <g fill="none" stroke="var(--spot-line)" strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round">
        <path d="M0 10 H34 L31 40 H3 Z" />
        <path d="M10 10 V6 Q17 -2 24 6 V10" />
        <path d="M26 18 l6 6" />
      </g>
    </g>
  );
}

/** The locker body and its open door, as LockerSpot draws it; `doorOpen` false draws the door shut. */
function Locker({ doorOpen = true, door = B }: { doorOpen?: boolean; door?: string }) {
  return (
    <>
      <g transform="translate(4 3)">
        <ellipse cx="80" cy="140" rx="56" ry="5" fill={S} />
        <rect x="44" y="24" width="88" height="112" rx="8" fill={B} />
        {doorOpen ? (
          <>
            <rect x="54" y="36" width="68" height="88" rx="4" fill={S} />
            <path d="M54 36 L26 46 L26 128 L54 124 Z" fill={door} />
          </>
        ) : (
          <rect x="54" y="36" width="68" height="88" rx="4" fill={door} />
        )}
      </g>
      <g fill="none" stroke="var(--spot-line)" strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round">
        <line x1="24" y1="140" x2="140" y2="140" />
        <rect x="44" y="24" width="88" height="112" rx="8" />
        <rect x="54" y="36" width="68" height="88" rx="4" />
        <rect x="80" y="27.5" width="16" height="5" rx="2" />
        {doorOpen ? (
          <>
            <path d="M54 36 L26 46 L26 128 L54 124" />
            <circle cx="33" cy="86" r="3" />
          </>
        ) : (
          <circle cx="112" cy="80" r="3" />
        )}
      </g>
    </>
  );
}

function drawing(name: InstructionName): ReactNode {
  switch (name) {
    case "open":
      return (
        <>
          <Locker door={A} />
          {/* The swing, short motion strokes past the door's edge. */}
          <g fill="none" stroke="var(--spot-line)" strokeWidth={STROKE} strokeLinecap="round">
            <path d="M18 60 q-6 26 0 52" />
            <path d="M10 74 q-3 12 0 24" />
          </g>
        </>
      );
    case "place":
      return (
        <>
          <Locker />
          <Tote x={71} y={66} />
          <g fill="none" stroke="var(--spot-line)" strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round">
            <path d="M88 52 V60" />
            <path d="M83 56 l5 5 l5 -5" />
          </g>
        </>
      );
    case "take":
      return (
        <>
          <Locker />
          <Tote x={92} y={2} />
          <g fill="none" stroke="var(--spot-line)" strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round">
            <path d="M88 96 V70" />
            <path d="M83 76 l5 -6 l5 6" />
          </g>
        </>
      );
    case "close":
      return (
        <>
          <Locker doorOpen={false} door={B} />
          <g transform="translate(4 3)">
            <circle cx="124" cy="30" r="14" fill={C} />
          </g>
          <g fill="none" stroke="var(--spot-line)" strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round">
            <circle cx="124" cy="30" r="14" />
            <path d="M117 30 l5 5 l9 -10" />
          </g>
        </>
      );
  }
}

export function InstructionArt({ name, size = "lg", className = "" }: { name: InstructionName; size?: "md" | "lg"; className?: string }) {
  return (
    <svg viewBox="0 0 160 160" role="img" aria-label={LABEL[name]} className={`spot instruction-art ${className}`} data-size={size} data-instruction={name}>
      {drawing(name)}
    </svg>
  );
}

export function instructionLabel(name: InstructionName) {
  return LABEL[name];
}
