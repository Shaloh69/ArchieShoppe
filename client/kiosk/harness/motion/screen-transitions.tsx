"use client";

// Reference: design/references/motion/screen-transitions/
//
// Frames: the kiosk's real moves and the motion each gets (screenMotionFor, the function the layout uses), and a stand-in
// screen held at the midpoint of forward, back and reset beside one at rest (static styles: QA mode stops animations).
// Live: ?live=routes&path=<route> wraps a stand-in screen in the real ScreenTransition; its links are real app-router links
// that change `path`, as usePathname changes in the layout.

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, type CSSProperties } from "react";

import { ScreenTransition, screenMotionFor, type ScreenMotion } from "@/components/screen-transition/screen-transition";

const MOVES: [string, string, string][] = [
  ["/welcome", "/buy", "Start: pick up"],
  ["/buy", "/buy/login", "No code: sign in"],
  ["/buy/browse", "/buy/item/abc", "Open an item"],
  ["/buy/item/abc", "/buy/browse", "Back to the list"],
  ["/sell/code", "/sell/slot", "Code accepted: the locker"],
  ["/buy/success", "/welcome", "Done: back to the start"],
  ["/buy/confirm", "/welcome", "Idle timeout: start over"],
];

const WORDS: Record<ScreenMotion, string> = {
  forward: "forward: from the right, 400 ms",
  back: "back: from the left, 400 ms",
  reset: "reset: fade through, 420 ms",
  top: "top: short fade, 300 ms",
  none: "no motion",
};

/** Each held at the middle of its move: the values the keyframes pass through at about half the time. */
const HELD: { kind: ScreenMotion; label: string; style: CSSProperties }[] = [
  { kind: "none", label: "At rest", style: {} },
  { kind: "forward", label: "Forward, mid-move", style: { opacity: 0.55, transform: "translateX(14px)" } },
  { kind: "back", label: "Back, mid-move", style: { opacity: 0.55, transform: "translateX(-14px)" } },
  { kind: "reset", label: "Reset, mid-move", style: { opacity: 0.45, transform: "scale(0.985)" } },
];

function StandIn({ title, step }: { title: string; step: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, padding: 24 }}>
      <p className="type-caption" style={{ margin: 0, color: "var(--color-paper-11)" }}>
        {step}
      </p>
      <h2 className="type-title-2" style={{ margin: 0 }}>
        {title}
      </h2>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ height: 56, borderRadius: "var(--radius-card)", background: "var(--color-paper-3)" }} />
      ))}
      <div style={{ height: 72, borderRadius: "var(--radius-control)", background: "var(--color-paper-12)" }} />
    </div>
  );
}

function LiveRoutes() {
  const route = useSearchParams().get("path") ?? "/welcome";
  const to = (p: string) => `/harness/motion/screen-transitions?live=routes&path=${encodeURIComponent(p)}`;
  return (
    <div data-live-routes="" style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <nav style={{ display: "flex", flexWrap: "wrap", gap: 24 }} aria-label="Stand-in screens">
        {["/welcome", "/buy", "/buy/login", "/buy/browse", "/buy/item/abc"].map((p) => (
          <Link key={p} href={to(p)} className="type-body-lg" style={{ textDecoration: "underline" }} data-route-link={p}>
            {p}
          </Link>
        ))}
      </nav>
      <ScreenTransition route={route}>
        <section data-stand-in={route} style={{ border: "2px solid var(--color-paper-6)", borderRadius: "var(--radius-sheet)", background: "var(--color-paper-1)" }}>
          <h1 className="type-title-1" style={{ margin: 0, padding: "24px 24px 0" }}>
            {route}
          </h1>
          <StandIn title="A kiosk screen" step="Stand-in" />
        </section>
      </ScreenTransition>
    </div>
  );
}

function Frames() {
  return (
    <>
      <header>
        <p className="type-caption">KIOSK MOTION</p>
        <h1 className="type-title-1" style={{ margin: 0 }}>
          Screen transitions
        </h1>
      </header>

      <table className="type-body-lg" style={{ borderCollapse: "collapse", width: "100%" }} data-moves="">
        <tbody>
          {MOVES.map(([from, to, what]) => {
            const kind = screenMotionFor(from, to);
            return (
              <tr key={what} data-move={`${from}>${to}`} data-kind={kind} style={{ borderBottom: "1px solid var(--color-paper-6)" }}>
                <td style={{ padding: "14px 0" }}>{what}</td>
                <td style={{ padding: "14px 8px", color: "var(--color-paper-11)" }}>
                  {from} → {to}
                </td>
                <td style={{ padding: "14px 0", fontWeight: 700 }}>{WORDS[kind]}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 32 }}>
        {HELD.map(({ kind, label, style }) => (
          <figure key={label} style={{ margin: 0, display: "flex", flexDirection: "column", gap: 12 }} data-held={kind}>
            <figcaption className="type-body-lg" style={{ fontWeight: 700 }}>
              {label}
            </figcaption>
            <div style={{ overflow: "hidden", borderRadius: "var(--radius-sheet)", border: "2px solid var(--color-paper-6)", background: "var(--color-paper-2)" }}>
              <div style={{ background: "var(--color-paper-1)", ...style }}>
                <StandIn title={kind === "reset" ? "Welcome" : kind === "back" ? "Pick an item" : "Enter your code"} step={kind === "reset" ? "Start" : "Step 2 of 4"} />
              </div>
            </div>
          </figure>
        ))}
      </div>
    </>
  );
}

function Views() {
  const live = useSearchParams().get("live");
  return (
    <main data-harness-ready="" style={{ minHeight: "100vh", padding: 48, background: "var(--color-paper-2)", display: "flex", flexDirection: "column", gap: 32 }}>
      {live === "routes" ? <LiveRoutes /> : <Frames />}
    </main>
  );
}

export default function ScreenTransitionsHarness() {
  return (
    <Suspense fallback={null}>
      <Views />
    </Suspense>
  );
}
