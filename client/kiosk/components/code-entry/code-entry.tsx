"use client";

// Reference: design/references/pages/kiosk-buy/ (and pages/kiosk-sell-code/, pages/kiosk-return/: the three code screens share
// this composition of gated items: components/screen-header, components/keypad with motion/code-entry-feedback).
//
// One task per screen, top to bottom: the flow's header (steps, "n of N", the title), the six code boxes with one line under
// them that is always the truth of the moment (what to type, checking, why a code was refused, what it found), the keypad, and
// one big Check button. The result of a check stays on this screen: a refused code shakes, tints and clears after
// WRONG_CLEAR_MS with the API's reason in words; an accepted one turns green and shows what it found (the item, the locker)
// for FOUND_MS before the flow moves on, so the person sees their code worked and where to go.

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { ScreenHeader } from "@/components/screen-header/screen-header";
import { CodeSlots, Keypad, WRONG_CLEAR_MS, type SlotsState } from "@/components/keypad/keypad";
import { Icon } from "@/components/icon/icon";

import "./code-entry.css";

export const CODE_LENGTH = 6;
/** How long an accepted code's result stays before the flow moves on. */
export const FOUND_MS = 1400;

/** What a successful check found: shown on the screen, then `next()` moves the flow on. */
export interface CodeFound {
  title: ReactNode;
  detail?: ReactNode;
  next: () => void;
}

export interface CodeEntryProps {
  steps: string[];
  title: string;
  description?: ReactNode;
  /** The line under the boxes while typing (where the code is). */
  hint: ReactNode;
  checkLabel?: string;
  /** Resolve with what was found, or throw an Error whose message says why the code was refused. */
  onCheck: (code: string) => Promise<CodeFound>;
  onCancel: () => void;
  /** Links under the Check button (another way in). */
  footer?: ReactNode;
  /** Start with this code typed (a deep link that carries one). */
  initialCode?: string;
}

type Phase = { state: "typing" } | { state: "checking" } | { state: "wrong"; reason: string } | { state: "accepted"; found: CodeFound };

export function CodeEntry({ steps, title, description, hint, checkLabel = "Check code", onCheck, onCancel, footer, initialCode = "" }: CodeEntryProps) {
  const [code, setCode] = useState(initialCode);
  const [phase, setPhase] = useState<Phase>({ state: "typing" });
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const check = useCallback(async () => {
    if (code.length !== CODE_LENGTH || phase.state === "checking" || phase.state === "accepted") return;
    setPhase({ state: "checking" });
    try {
      const found = await onCheck(code);
      setPhase({ state: "accepted", found });
      timers.current.push(window.setTimeout(() => found.next(), FOUND_MS));
    } catch (e) {
      setPhase({ state: "wrong", reason: (e as Error).message || "That code did not work." });
      // The refused code clears after its shake, so the next try starts empty; the reason stays until typing resumes.
      timers.current.push(window.setTimeout(() => setCode(""), WRONG_CLEAR_MS));
    }
  }, [code, onCheck, phase.state]);

  const slots: SlotsState = phase.state === "wrong" && code.length === 0 ? "typing" : phase.state;
  const busy = phase.state === "checking" || phase.state === "accepted";

  return (
    <div className="ce" data-code-entry={phase.state}>
      <ScreenHeader steps={steps} current={0} title={title} description={description} onCancel={onCancel} />

      <section className="ce-code" aria-label="Your code">
        <CodeSlots value={code} state={slots} />
        <div className="ce-line" role="status" data-ce-line={phase.state}>
          {phase.state === "typing" && <p className="type-body-lg text-paper-11">{hint}</p>}
          {phase.state === "checking" && <p className="type-body-lg text-paper-11">Checking your code…</p>}
          {phase.state === "wrong" && (
            <p className="ce-wrong type-body-lg">
              <Icon name="error" size="sm" />
              {phase.reason}
            </p>
          )}
          {phase.state === "accepted" && (
            <div className="ce-found" data-ce-found="">
              <Icon name="success" size="md" />
              <div>
                <p className="type-title-4">{phase.found.title}</p>
                {phase.found.detail && <p className="type-body text-paper-11">{phase.found.detail}</p>}
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="ce-pad">
        <Keypad
          value={code}
          onChange={(v) => {
            setCode(v);
            if (phase.state === "wrong") setPhase({ state: "typing" });
          }}
          onSubmit={check}
          disabled={busy}
        />
        <button type="button" className="ce-check type-title-4" data-ce-check="" disabled={code.length !== CODE_LENGTH || busy} onClick={check}>
          {phase.state === "checking" ? "Checking…" : checkLabel}
        </button>
      </div>

      {footer && <div className="ce-foot">{footer}</div>}
    </div>
  );
}
