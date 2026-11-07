// Ported unchanged from client/shop/components/icon/glyphs.tsx: the gated template item (owner 2026-11-04, one overall template;
// CLAUDE.md §1 rule 2a). Admin's NEW pages build on it; keep in step with the shop copy.
"use client";

// Reference: design/references/theming/iconography/
//
// The three glyphs Phosphor does not draw: one locker door, an open locker with a parcel, the
// standing kiosk. Built on Phosphor's own IconBase, on its 256 grid, so they take the same
// weight and size props as the library beside them. Line weights use Phosphor's stroke (16
// regular, 24 bold) with round caps and joins and an 8-unit corner on the stroke's centre line
// (16 on its outer edge, as Phosphor's rectangles), and keep their ink inside the 24..232 live
// area (M3 grid and live area, ref-01/02; one consistent style, ref-05). Fill draws the outer
// edge and knocks the details out; duotone puts a 0.2 back layer under the regular strokes.
import type { Icon, IconWeight } from "@phosphor-icons/react";
import { IconBase } from "@phosphor-icons/react";
import { forwardRef, type ReactElement } from "react";

const line = (width: number) => ({
  fill: "none",
  stroke: "currentColor",
  strokeWidth: width,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
});

function weights(strokes: ReactElement, fill: ReactElement, back: ReactElement) {
  return new Map<IconWeight, ReactElement>([
    ["regular", <g key="regular" {...line(16)}>{strokes}</g>],
    ["bold", <g key="bold" {...line(24)}>{strokes}</g>],
    ["fill", <g key="fill">{fill}</g>],
    [
      "duotone",
      <g key="duotone">
        <g opacity="0.2">{back}</g>
        <g {...line(16)}>{strokes}</g>
      </g>,
    ],
    // Not used in the shop (NOTES.md): thin and light fall back to regular.
    ["thin", <g key="thin" {...line(16)}>{strokes}</g>],
    ["light", <g key="light" {...line(16)}>{strokes}</g>],
  ]);
}

function glyph(name: string, map: Map<IconWeight, ReactElement>): Icon {
  const G = forwardRef<SVGSVGElement, Parameters<Icon>[0]>((props, ref) => (
    <IconBase ref={ref} {...props} weights={map} />
  ));
  G.displayName = name;
  return G as Icon;
}

/** One locker compartment from the front: the door, its number plate, its handle. */
export const LockerDoor = glyph(
  "LockerDoor",
  weights(
    <>
      <rect x="56" y="40" width="144" height="176" rx="8" />
      <path d="M88,80H136" />
      <path d="M168,112V144" />
    </>,
    <path
      fillRule="evenodd"
      d="M64,32H192a16,16,0,0,1,16,16V208a16,16,0,0,1-16,16H64a16,16,0,0,1-16-16V48A16,16,0,0,1,64,32ZM88,72H136a8,8,0,0,1,0,16H88a8,8,0,0,1,0-16ZM168,104a8,8,0,0,1,8,8v32a8,8,0,0,1-16,0V112A8,8,0,0,1,168,104Z"
    />,
    <rect x="56" y="40" width="144" height="176" rx="8" />,
  ),
);

/** The same compartment with its door swung open to the left and a parcel inside: pickup. */
export const LockerOpen = glyph(
  "LockerOpen",
  weights(
    <>
      <rect x="96" y="40" width="112" height="176" rx="8" />
      <path d="M96,40L48,64V192L96,216" />
      <rect x="128" y="140" width="48" height="44" rx="6" />
    </>,
    <>
      <path
        fillRule="evenodd"
        d="M104,32H200a16,16,0,0,1,16,16V208a16,16,0,0,1-16,16H104a16,16,0,0,1-16-16V48A16,16,0,0,1,104,32ZM132,136h40a8,8,0,0,1,8,8v36a8,8,0,0,1-8,8H132a8,8,0,0,1-8-8V144A8,8,0,0,1,132,136Z"
      />
      <path d="M80,48L48,64V192L80,208Z" {...line(16)} fill="currentColor" />
    </>,
    <rect x="96" y="40" width="112" height="176" rx="8" />,
  ),
);

/** The standing kiosk: a portrait touchscreen on a column and a foot. */
export const Kiosk = glyph(
  "Kiosk",
  weights(
    <>
      <rect x="80" y="40" width="96" height="120" rx="8" />
      <path d="M112,128H144" />
      <path d="M128,160V216" />
      <path d="M88,216H168" />
    </>,
    <>
      <path
        fillRule="evenodd"
        d="M88,32h80a16,16,0,0,1,16,16V152a16,16,0,0,1-16,16H88a16,16,0,0,1-16-16V48A16,16,0,0,1,88,32Zm24,88h32a8,8,0,0,1,0,16H112a8,8,0,0,1,0-16Z"
      />
      <path d="M128,168V216M88,216H168" {...line(16)} />
    </>,
    <rect x="80" y="40" width="96" height="120" rx="8" />,
  ),
);
