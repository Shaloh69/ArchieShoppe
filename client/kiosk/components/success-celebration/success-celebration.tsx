"use client";

// Reference: design/references/motion/success-celebration/ (Ghosh "Payment Successful": an outline ring draws, fills, eight
// short rays burst out and fade, the check appears; the Yu-Hsin kiosk "Thanks for your payment": the picture turns into a
// large green check in the same circle and the screen holds it, then says Goodbye before the start screen returns).
//
// The kiosk's "done" moment (item taken, item placed, return logged). Plays once on mount: ring 0-320 ms, fill 280-480 ms,
// rays 420-900 ms, check 480-820 ms, words 600-1000 ms. The rest frame is the filled green circle with its check and the
// words, which is also what QA mode and reduced motion show. `goodbye` swaps the words for a short "Goodbye" (ref-02) for
// the last seconds before the screen resets.

import "./success-celebration.css";

export interface SuccessCelebrationProps {
  title: string;
  line?: string;
  /** Show "Goodbye" instead of the title and line (ref-02's last beat before the reset). */
  goodbye?: boolean;
}

const RAYS = Array.from({ length: 8 }, (_, i) => i * 45);

export function SuccessCelebration({ title, line, goodbye = false }: SuccessCelebrationProps) {
  return (
    <section className="sc" data-success={goodbye ? "goodbye" : "done"} role="status" aria-live="polite">
      <svg className="sc-mark" viewBox="0 0 240 240" width="240" height="240" aria-hidden>
        <g className="sc-rays">
          {RAYS.map((a) => (
            <line key={a} x1="120" y1="12" x2="120" y2="30" transform={`rotate(${a} 120 120)`} />
          ))}
        </g>
        <circle className="sc-fill" cx="120" cy="120" r="76" />
        <circle className="sc-ring" cx="120" cy="120" r="76" transform="rotate(-90 120 120)" />
        <path className="sc-check" d="M86 122 L110 146 L156 98" />
      </svg>
      {goodbye ? (
        <div key="bye" className="sc-words">
          <h2 className="type-display sc-title">Goodbye</h2>
        </div>
      ) : (
        <div key="done" className="sc-words">
          <h2 className="type-display sc-title">{title}</h2>
          {line && <p className="type-body-lg sc-line">{line}</p>}
        </div>
      )}
    </section>
  );
}
