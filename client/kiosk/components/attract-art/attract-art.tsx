// Reference: design/references/sprites/attract-art/ (unDraw "Shopping Bags": people with their bags on one ground line, one
// accent on what matters; "Package Arrived": a large calm backdrop that names the place, the person and the item in front
// carrying the accent, a small check for done), drawn in the gated template's spot style (design/references/theming/imagery/:
// one-line ink, paper fills out of register, marigold accent, green cheer).
//
// The welcome screen's scene: the kiosk's own locker bank (2 x 3 doors, S-01 to S-06) with S-01 open, a student walking off
// with a tote, a done check above the open door.

import "./attract-art.css";

const STROKE = 3;
const SLOTS = ["S-01", "S-02", "S-03", "S-04", "S-05", "S-06"];

export function AttractArt({ className = "" }: { className?: string }) {
  const doors = SLOTS.map((slot, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    return { slot, x: 112 + col * 92, y: 90 + row * 162, open: slot === "S-01" };
  });
  return (
    <svg viewBox="0 0 640 456" role="img" aria-label="A student walking away with a thrifted item from an open UniThrift locker" className={`spot attract-art ${className}`} data-attract-art="">
      {/* Fills, out of register with the line (the spot style). */}
      <g transform="translate(5 4)">
        <ellipse cx="330" cy="420" rx="270" ry="12" fill="var(--spot-shade)" />
        <rect x="96" y="70" width="308" height="344" rx="14" fill="var(--spot-body)" />
        {doors.map((d) => (
          <rect key={d.slot} x={d.x} y={d.y} width="80" height="150" rx="6" fill={d.open ? "var(--spot-shade)" : "var(--color-paper-2)"} />
        ))}
        {/* The open door of S-01, swung out past the bank edge. */}
        <path d="M112 90 L74 102 L74 248 L112 240 Z" fill="var(--spot-accent)" data-ink="accent" />
        {/* The tote being carried. */}
        <path d="M468 300 H520 L515 352 H473 Z" fill="var(--spot-accent)" data-ink="accent" />
        {/* The student: a quiet figure (faceless, as ref-01). */}
        <circle cx="500" cy="176" r="20" fill="var(--color-paper-5)" />
        <path d="M478 206 Q500 196 522 206 L530 300 H470 Z" fill="var(--spot-body)" />
        {/* The done check. */}
        <circle cx="152" cy="52" r="22" fill="var(--spot-cheer)" data-ink="cheer" />
      </g>

      <g fill="none" stroke="var(--spot-line)" strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round">
        <line x1="40" y1="420" x2="600" y2="420" />
        <rect x="96" y="70" width="308" height="344" rx="14" />
        {doors.map((d) => (
          <g key={d.slot}>
            <rect x={d.x} y={d.y} width="80" height="150" rx="6" />
            {!d.open && <circle cx={d.x + 66} cy={d.y + 75} r="3.5" />}
          </g>
        ))}
        <path d="M112 90 L74 102 L74 248 L112 240" />
        <circle cx="83" cy="172" r="3" />
        {/* Swing strokes off the open door. */}
        <path d="M58 140 q-8 32 0 64" />
        <path d="M46 156 q-4 16 0 32" />
        {/* Student. */}
        <circle cx="500" cy="176" r="20" />
        <path d="M478 206 Q500 196 522 206 L530 300 H470 Z" />
        <path d="M482 300 L476 416 M518 300 L528 416" />
        <path d="M470 416 h14 M520 416 h16" />
        <path d="M522 220 Q546 262 520 300" />
        {/* Tote with its tag. */}
        <path d="M468 300 H520 L515 352 H473 Z" />
        <path d="M482 300 V294 Q494 282 506 294 V300" />
        <path d="M508 314 l7 7" />
        {/* Check. */}
        <circle cx="152" cy="52" r="22" />
        <path d="M142 52 l7 7 l13 -14" />
      </g>

      {/* Slot names on the doors, like the real bank. */}
      <g fontFamily="var(--font-text)" fontWeight="700" fontSize="15" fill="var(--color-paper-11)" textAnchor="middle">
        {doors.map((d) => (
          <text key={d.slot} x={d.x + 40} y={d.y + 22} data-door={d.slot}>
            {d.slot}
          </text>
        ))}
      </g>
    </svg>
  );
}
