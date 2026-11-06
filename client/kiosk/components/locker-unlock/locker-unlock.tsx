"use client";

// Reference: design/references/components/locker-unlock/ (Ant Design Progress circle: a thick ring that empties, and the same
// ring as the end state, check or X; Statistic timer: the seconds as large tabular digits under a small label).
//
// The locker's door and its Open locker button. The opening itself is hooks/use-open-locker.ts (unchanged): pressing sends
// UNLOCK_SLOT through the API to the ESP32 and the solenoid releases for OPEN_SECONDS. The ring counts those seconds down.
// Its motion (the open moment, the drain, the tick): design/references/motion/unlock-countdown/ (locker-unlock.css).

import { OPEN_SECONDS, type useOpenLocker } from "@/hooks/use-open-locker";

import "./locker-unlock.css";

type Locker = ReturnType<typeof useOpenLocker>;

const R = 120;
const C = 2 * Math.PI * R;

export interface LockerUnlockProps {
  slotId: string;
  locker: Locker;
  /** What to do once the door is open ("Take your item", "Put your item in"). */
  whatToDo: string;
  onHelp?: () => void;
}

export function LockerUnlock({ slotId, locker, whatToDo, onHelp }: LockerUnlockProps) {
  const { state, secondsLeft, opens, press } = locker;
  const ended = state === "ready" && opens > 0;
  const view = state === "unreachable" ? "unreachable" : state === "open" ? "open" : state === "sending" ? "sending" : ended ? "ended" : "ready";
  const fraction = view === "open" ? secondsLeft / OPEN_SECONDS : view === "ended" ? 0 : 1;

  const title = {
    ready: `Stand at locker ${slotId}`,
    sending: "Opening your locker…",
    open: "Open the door now",
    ended: "Did the door open?",
    unreachable: "The locker did not answer",
  }[view];
  const line = {
    ready: "When you are in front of it, press Open locker. It unlocks for 5 seconds.",
    sending: "One moment.",
    open: whatToDo,
    ended: `If it stayed shut, press Open again. ${whatToDo}, then close the door.`,
    unreachable: "Press Try again. If it still does not open, ask an attendant.",
  }[view];
  const button = view === "sending" ? "Opening…" : view === "open" ? `Unlocked: ${secondsLeft} s left` : view === "unreachable" ? "Try again" : opens > 0 ? `Open again (${OPEN_SECONDS} s)` : `Open locker (${OPEN_SECONDS} s)`;

  return (
    <section className="lu" data-unlock={view} data-seconds={secondsLeft} aria-label={`Locker ${slotId}`}>
      <div className="lu-ring" aria-hidden>
        <svg viewBox="0 0 280 280" width="280" height="280">
          <circle className="lu-track" cx="140" cy="140" r={R} />
          <circle className="lu-arc" cx="140" cy="140" r={R} strokeDasharray={C} strokeDashoffset={C * (1 - fraction)} transform="rotate(-90 140 140)" />
        </svg>
        <span className="lu-centre">
          {view === "open" ? (
            <>
              <span className="lu-label">Door unlocked</span>
              {/* Keyed by the second so each new number plays its tick (motion/unlock-countdown). */}
              <span key={secondsLeft} className="lu-seconds">
                {secondsLeft}
              </span>
            </>
          ) : view === "unreachable" ? (
            <svg viewBox="0 0 24 24" width="96" height="96" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          ) : (
            <>
              <span className="lu-label">Locker</span>
              <span className="lu-slot">{slotId}</span>
            </>
          )}
        </span>
      </div>

      <div className="lu-text" role="status" aria-live="polite">
        <h2 className="type-title-1">{title}</h2>
        <p className="type-body-lg">{line}</p>
      </div>

      <div className="lu-actions">
        <button type="button" className="lu-button lu-primary" data-unlock-press="" disabled={view === "open" || view === "sending"} onClick={() => void press()}>
          {button}
        </button>
        {view === "unreachable" && onHelp && (
          <button type="button" className="lu-button lu-secondary" data-unlock-help="" onClick={onHelp}>
            Ask an attendant
          </button>
        )}
      </div>
    </section>
  );
}
