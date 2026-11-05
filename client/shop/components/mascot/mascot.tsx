"use client";

// Reference: design/references/sprites/mascot/
//
// Tote, the shop's mascot: a canvas tote bag with two strap "ears", drawn in the shop's spot style
// (theming/imagery: paper fills printed out of register under a round-cap paper-12 line). One body,
// eight poses, each with a name a page asks for (ref-01: one character, a named set of feelings);
// flat fills, a thick round outline, a shade band and a prop for the poses that do something
// (ref-02); the face does the work and the motion stays small (ref-03): a slow breath and a blink
// at rest, one-shot gestures (wave, celebrate) that play once and call onDone. CSS only (the
// Phase 5B mascot's Framer loops hit a duplicate-instance bug). Styles in mascot.css.

import { useEffect, useRef, type ReactNode } from "react";

import "./mascot.css";

export type MascotPose = "idle" | "wave" | "point" | "search" | "carry" | "celebrate" | "oops" | "rest";
export type MascotSize = "xs" | "sm" | "md" | "lg" | "xl";

export const MASCOT_POSES: MascotPose[] = ["idle", "wave", "point", "search", "carry", "celebrate", "oops", "rest"];
export const MASCOT_SIZES: Record<MascotSize, number> = { xs: 48, sm: 72, md: 112, lg: 160, xl: 224 };

/** The poses whose gesture plays once and then reports done. */
export const ONE_SHOT: Partial<Record<MascotPose, string>> = { wave: "mascot-wave", celebrate: "mascot-hop" };

export interface MascotProps {
  pose?: MascotPose;
  size?: MascotSize;
  /** Accessible name. Omit for a decorative placement (most uses): the page's words carry the message. */
  label?: string;
  /** Change it to play a one-shot gesture again. */
  play?: number;
  /** Called once when a one-shot gesture (wave, celebrate) has finished; at once without motion. */
  onDone?: (pose: MascotPose) => void;
  className?: string;
}

function motionOff() {
  if (typeof window === "undefined") return true;
  return document.documentElement.getAttribute("data-qa-mode") === "1" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const LINE = { fill: "none", stroke: "var(--spot-line)", strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export function Mascot({ pose = "idle", size = "md", label, play = 0, onDone, className = "" }: MascotProps) {
  const root = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  done.current = onDone;

  // One-shot gestures: report the end once per play. Without motion there is nothing to wait for.
  useEffect(() => {
    const name = ONE_SHOT[pose];
    const el = root.current;
    if (!name || !el) return;
    let fired = false;
    const fire = () => {
      if (fired) return;
      fired = true;
      done.current?.(pose);
    };
    if (motionOff()) {
      fire();
      return;
    }
    const onEnd = (e: AnimationEvent) => e.animationName === name && fire();
    el.addEventListener("animationend", onEnd);
    return () => el.removeEventListener("animationend", onEnd);
  }, [pose, play]);

  const encourage = pose === "point" || pose === "carry";
  const happy = pose === "wave" || pose === "celebrate" || pose === "carry";

  return (
    <div
      ref={root}
      className={`mascot spot ${className}`}
      data-mascot=""
      data-mascot-pose={pose}
      data-size={size}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      <svg key={`${pose}-${play}`} viewBox="0 0 160 160" focusable="false" className="mascot-svg" aria-hidden>
        {/* The ground shadow stays put while the figure breathes. */}
        <ellipse className="mascot-ground" cx="84" cy="153" rx="44" ry="4" fill="var(--spot-shade)" />

        <g className="mascot-figure">
          {/* Fills, out of register with the line (+4, +3), as the spots. */}
          <g transform="translate(4 3)">
            {pose === "celebrate" && <rect data-ink="cheer" x="62" y="40" width="34" height="20" rx="3" fill="var(--spot-cheer)" data-part="cheer" />}
            <path data-ink="body" d={BODY} fill="var(--spot-body)" />
            <path data-ink="shade" d="M38 124 H122 L123 136 Q123 142 117 142 H43 Q37 142 37 136 Z" fill="var(--spot-shade)" />
            <rect
              data-ink={encourage ? "accent" : "shade"}
              x="99"
              y="66"
              width="13"
              height="17"
              rx="2.5"
              transform="rotate(14 105 66)"
              fill={encourage ? "var(--spot-accent)" : "var(--spot-shade)"}
            />
            {pose === "carry" && <rect data-ink="accent" x="124" y="94" width="28" height="24" rx="2" fill="var(--spot-accent)" />}
            {pose === "search" && <circle cx="142" cy="80" r="10" fill="var(--spot-body)" />}
            {pose === "oops" && <path d={DROP} fill="var(--spot-shade)" />}
          </g>

          {/* Line. */}
          <g {...LINE}>
            {/* Straps: the two "ears". */}
            <path d="M54 58 C54 26 78 26 78 58" />
            <path d="M82 58 C82 26 106 26 106 58" />
            {pose === "celebrate" && <rect x="62" y="40" width="34" height="20" rx="3" />}
            <path d={BODY} data-part="body" />
            <path d="M38 124 H122" />
            {/* The price tag, hanging off the right strap. */}
            <path d="M104 58 L105 66" />
            <rect x="99" y="66" width="13" height="17" rx="2.5" transform="rotate(14 105 66)" />
            <circle cx="105.5" cy="70.5" r="1.2" transform="rotate(14 105 66)" />
            {/* Feet. */}
            <path d="M62 142 V150 H56" />
            <path d="M98 142 V150 H104" />
            {ARMS[pose]}
          </g>

          <Face pose={pose} happy={happy} />
        </g>
      </svg>
    </div>
  );
}

const BODY = "M42 58 H118 L122 136 Q122 142 116 142 H44 Q38 142 38 136 Z";
const DROP = "M32 60 Q26 70 32 74 Q38 70 32 60 Z";

const ARMS: Record<MascotPose, ReactNode> = {
  idle: (
    <>
      <path d="M41 98 L31 118" />
      <path d="M120 98 L130 118" />
    </>
  ),
  wave: (
    <>
      <path d="M41 98 L31 118" />
      <g className="mascot-wave-arm" data-part="raised-arm">
        <path d="M120 96 L138 72" />
        <path d="M134 66 L138 72 L144 68" />
      </g>
    </>
  ),
  point: (
    <>
      <path d="M41 98 L31 118" />
      <path d="M120 96 L148 92" data-part="pointing-arm" />
      <path d="M144 88 L148 92 L144 96" />
    </>
  ),
  search: (
    <>
      <path d="M41 98 L31 118" />
      <path d="M120 100 L133 92" />
      <g data-part="magnifier">
        <circle cx="142" cy="80" r="10" />
        <path d="M135 87 L130 93" />
        <path d="M138 76 Q140 73 144 73" strokeWidth={2} />
      </g>
    </>
  ),
  carry: (
    <>
      <path d="M41 98 L31 118" />
      <path d="M120 100 L126 106" />
      <g data-part="parcel">
        <rect x="124" y="94" width="28" height="24" rx="2" />
        <path d="M138 94 V118" />
        <path d="M130 94 L132 100 H144 L146 94" strokeWidth={2} />
      </g>
    </>
  ),
  celebrate: (
    <>
      <path d="M41 96 L24 72" data-part="raised-arm" />
      <path d="M119 96 L136 72" />
      <g className="mascot-burst" data-part="burst">
        <path d="M18 56 L12 48" />
        <path d="M28 52 L28 42" />
        <path d="M142 56 L148 48" />
        <path d="M132 52 L132 42" />
        <path d="M152 66 L160 64" />
        <path d="M8 66 L0 64" />
      </g>
    </>
  ),
  oops: (
    <>
      <path d="M41 98 L48 114" />
      <path d="M120 98 L113 114" />
      <path d={DROP} data-part="drop" strokeWidth={2} />
    </>
  ),
  rest: (
    <>
      <path d="M41 98 L33 118" />
      <path d="M120 98 L128 118" />
      <g data-part="z" strokeWidth={2.5}>
        <path d="M128 30 H138 L128 40 H138" />
        <path d="M144 14 H151 L144 21 H151" />
      </g>
    </>
  ),
};

function Face({ pose, happy }: { pose: MascotPose; happy: boolean }) {
  const look = pose === "point" || pose === "search" ? 4 : 0;
  const lift = pose === "search" ? -2 : 0;
  return (
    <g className="mascot-face" data-part="face">
      {pose === "rest" ? (
        <g {...LINE} strokeWidth={2.5}>
          <path d="M64 92 Q68 96 72 92" />
          <path d="M88 92 Q92 96 96 92" />
        </g>
      ) : happy ? (
        <g {...LINE} strokeWidth={2.5}>
          <path d="M64 94 Q68 88 72 94" />
          <path d="M88 94 Q92 88 96 94" />
        </g>
      ) : (
        <g className="mascot-eyes" fill="var(--spot-line)">
          <circle cx={68 + look} cy={92 + lift} r="4" />
          <circle cx={92 + look} cy={92 + lift} r="4" />
        </g>
      )}
      {pose === "oops" && (
        <g {...LINE} strokeWidth={2.5}>
          <path d="M62 82 L72 79" />
          <path d="M98 82 L88 79" />
        </g>
      )}
      <g {...LINE} strokeWidth={2.5}>
        {pose === "oops" ? (
          <path d="M72 106 Q76 102 80 106 Q84 110 88 106" />
        ) : pose === "search" ? (
          <path d={`M${76 + look} 105 H${84 + look}`} />
        ) : pose === "rest" ? (
          <path d="M77 105 Q80 107 83 105" />
        ) : happy ? (
          <path d="M71 102 Q80 112 89 102 Z" fill="var(--spot-line)" />
        ) : (
          <path d={`M${74 + look} 103 Q${80 + look} 108 ${86 + look} 103`} />
        )}
      </g>
    </g>
  );
}
