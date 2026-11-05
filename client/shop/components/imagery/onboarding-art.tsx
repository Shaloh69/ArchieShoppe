// Reference: design/references/sprites/onboarding-art/
//
// The how-it-works step illustrations, in the gated spot style (theming/imagery). Each step is one moment of
// the action in one line ink with a single accent on the thing being acted on (ref-01), a small scene on the
// ground line with short motion strokes where something moves (ref-02). Marigold (encourage) on the acted-on
// object; the paid step is green (celebrate). The unlock step is the gated LockerSpot, so the locker always
// looks the same.

import type { ReactNode } from "react";

import { LockerSpot, SPOT_STROKE, type SpotRegister, type SpotSize } from "./spot";

export type OnboardingArtName = "browse" | "pay" | "code" | "unlock" | "list" | "slot" | "drop" | "paid";

export const ONBOARDING_ARTS: OnboardingArtName[] = ["browse", "pay", "code", "unlock", "list", "slot", "drop", "paid"];

export const ONBOARDING_ART_REGISTER: Record<OnboardingArtName, SpotRegister> = {
  browse: "encourage",
  pay: "encourage",
  code: "encourage",
  unlock: "encourage",
  list: "encourage",
  slot: "encourage",
  drop: "encourage",
  paid: "celebrate",
};

const SIZE: Record<SpotSize, string> = { sm: "size-spot-sm", md: "size-spot-md", lg: "size-spot-lg" };
const B = "var(--spot-body)";
const S = "var(--spot-shade)";
const A = "var(--spot-accent)";
const C = "var(--spot-cheer)";

const WALLET_FILL = "M30 70 H124 Q130 70 130 76 V128 Q130 134 124 134 H36 Q30 134 30 128 Z";

function drawing(name: Exclude<OnboardingArtName, "unlock">): [ReactNode, ReactNode] {
  switch (name) {
    case "browse":
      return [
        <>
          <rect data-ink="body" x="28" y="66" width="26" height="30" rx="3" fill={B} />
          <rect data-ink="accent" x="66" y="56" width="28" height="40" rx="3" fill={A} />
          <rect data-ink="body" x="106" y="70" width="26" height="26" rx="3" fill={B} />
        </>,
        <>
          <path d="M20 96 H140" />
          <path d="M28 96 V140" />
          <path d="M132 96 V140" />
          <rect x="28" y="66" width="26" height="30" rx="3" />
          <rect x="66" y="56" width="28" height="40" rx="3" />
          <path d="M72 66 H88" strokeWidth={2} />
          <rect x="106" y="70" width="26" height="26" rx="3" />
          <circle cx="94" cy="50" r="18" />
          <path d="M107 63 L120 76" strokeWidth={SPOT_STROKE * 2} />
        </>,
      ];
    case "pay":
      return [
        <>
          <path data-ink="body" d={WALLET_FILL} fill={B} />
          <circle data-ink="accent" cx="80" cy="42" r="13" fill={A} />
        </>,
        <>
          <path d="M30 76 Q30 60 46 58 H110 V70" />
          <path d={WALLET_FILL.replace(" Z", "")} />
          <path d="M30 70 H124" />
          <rect x="104" y="92" width="26" height="22" rx="5" />
          <circle cx="80" cy="42" r="13" />
          <path d="M80 36 V48" strokeWidth={2} />
          <path d="M80 62 V70" strokeDasharray="3 4" />
          <path d="M60 30 L64 34" strokeWidth={2} />
          <path d="M100 30 L96 34" strokeWidth={2} />
        </>,
      ];
    case "code":
      return [
        <>
          <rect data-ink="body" x="22" y="50" width="116" height="66" rx="9" fill={B} />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect key={i} data-ink="accent" x={32 + i * 17} y="72" width="13" height="20" rx="3" fill={A} />
          ))}
        </>,
        <>
          <rect x="22" y="50" width="116" height="66" rx="9" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect key={i} x={32 + i * 17} y="72" width="13" height="20" rx="3" />
          ))}
          <path d="M34 62 H70" strokeWidth={2} />
          <path d="M120 38 L126 30" strokeWidth={2} />
          <path d="M132 44 L140 41" strokeWidth={2} />
          <path d="M110 34 L111 26" strokeWidth={2} />
        </>,
      ];
    case "list":
      return [
        <>
          <rect data-ink="body" x="50" y="18" width="60" height="118" rx="11" fill={B} />
          <rect data-ink="accent" x="58" y="34" width="44" height="56" rx="4" fill={A} />
        </>,
        <>
          <rect x="50" y="18" width="60" height="118" rx="11" />
          <rect x="58" y="34" width="44" height="56" rx="4" />
          <path d="M70 58 H90 L92 80 H68 Z" strokeWidth={2} />
          <path d="M74 58 Q74 50 80 50 Q86 50 86 58" strokeWidth={2} />
          <circle cx="80" cy="114" r="8" />
          <path d="M120 40 L128 34" strokeWidth={2} />
          <path d="M122 54 L132 54" strokeWidth={2} />
        </>,
      ];
    case "slot":
      return [
        <>
          <rect data-ink="body" x="26" y="26" width="108" height="110" rx="7" fill={B} />
          <rect data-ink="accent" x="83" y="70" width="41" height="26" rx="3" fill={A} />
        </>,
        <>
          <rect x="26" y="26" width="108" height="110" rx="7" />
          {[0, 1, 2].map((r) =>
            [0, 1].map((c) => <rect key={`${r}-${c}`} x={36 + c * 47} y={36 + r * 34} width="41" height="26" rx="3" />),
          )}
          <circle cx="44" cy="49" r="2" />
          <circle cx="44" cy="83" r="2" />
          <circle cx="44" cy="117" r="2" />
          <circle cx="91" cy="49" r="2" />
          <circle cx="91" cy="117" r="2" />
          <path d="M96 83 L101 88 L111 77" />
        </>,
      ];
    case "drop":
      return [
        <>
          <rect data-ink="body" x="44" y="24" width="88" height="112" rx="8" fill={B} />
          <rect data-ink="shade" x="54" y="36" width="68" height="88" rx="4" fill={S} />
          <rect data-ink="accent" x="66" y="82" width="44" height="34" rx="3" fill={A} />
        </>,
        <>
          <line x1="24" y1="140" x2="140" y2="140" />
          <rect x="44" y="24" width="88" height="112" rx="8" />
          <rect x="54" y="36" width="68" height="88" rx="4" />
          <path d="M54 36 L26 46 L26 128 L54 124" />
          <rect x="66" y="82" width="44" height="34" rx="3" />
          <path d="M88 82 V116" strokeWidth={2} />
          <path d="M76 56 V70" strokeDasharray="3 4" />
          <path d="M100 56 V70" strokeDasharray="3 4" />
          <path d="M72 66 L76 72 L80 66" strokeWidth={2} />
          <path d="M96 66 L100 72 L104 66" strokeWidth={2} />
        </>,
      ];
    case "paid":
      return [
        <>
          <path data-ink="body" d={WALLET_FILL} fill={B} />
          <circle data-ink="cheer" cx="80" cy="60" r="16" fill={C} />
        </>,
        <>
          <path d="M30 76 Q30 60 46 58 H58" />
          <path d="M102 58 H110 V70" />
          <path d={WALLET_FILL.replace(" Z", "")} />
          <path d="M30 70 H64" />
          <path d="M96 70 H124" />
          <rect x="104" y="92" width="26" height="22" rx="5" />
          <circle cx="80" cy="60" r="16" />
          <path d="M73 60 L78 65 L88 54" />
          <path d="M56 32 L50 24" />
          <path d="M80 26 V16" />
          <path d="M104 32 L110 24" />
        </>,
      ];
  }
}

export interface OnboardingArtProps {
  name: OnboardingArtName;
  size?: SpotSize;
  className?: string;
}

export function OnboardingArt({ name, size = "md", className = "" }: OnboardingArtProps) {
  const reg = ONBOARDING_ART_REGISTER[name];
  if (name === "unlock") {
    return (
      <span className="contents" data-onboarding-art="unlock" data-register={reg}>
        <LockerSpot register={reg} size={size} className={className} />
      </span>
    );
  }
  const [fills, line] = drawing(name);
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox="0 0 160 160"
      className={`spot ${SIZE[size]} shrink-0 ${className}`}
      data-onboarding-art={name}
      data-register={reg}
    >
      <g transform="translate(4 3)">
        <ellipse data-ink="shade" cx="80" cy="144" rx="54" ry="4" fill={S} />
        {fills}
      </g>
      <g fill="none" stroke="var(--spot-line)" strokeWidth={SPOT_STROKE} strokeLinecap="round" strokeLinejoin="round" data-ink="line">
        {name !== "drop" && name !== "browse" && <line x1="24" y1="140" x2="136" y2="140" />}
        {line}
      </g>
    </svg>
  );
}
