"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@heroui/button";

import { AlphaKeypad } from "@/components/unithrift/alpha-keypad";
import { KioskScreenHeader, KioskSteps } from "@/components/unithrift/kiosk-screen-header";

const CODE_LENGTH = 6;

/**
 * Phase 5B §5B.7: the one layout behind every 6-character code screen (/buy pickup,
 * /sell/code drop-off, /return's first stage). Template:
 * design/templates/kiosk-buy.png (Dribbble "kiosk pin entry"): one task per screen,
 * a box per character instead of a dotted field, the keypad low in the screen.
 *
 * Before this, each page was a small card centred on a 1080x1920 portrait screen with
 * roughly half the screen empty above and below it.
 *
 * Owns the code and the busy state. `onSubmit` throws to reject a code: the boxes shake
 * and clear, and the page shows its own toast before throwing. Without `onCancel` the
 * secondary button clears the code (/buy's "Clear"); with it, it leaves the screen.
 */
export function CodeEntryScreen({
  eyebrow,
  title,
  description,
  submitLabel,
  cancelLabel,
  onCancel,
  onSubmit,
  steps,
  footer,
}: {
  eyebrow: string;
  title: string;
  description: ReactNode;
  submitLabel: string;
  cancelLabel: string;
  onCancel?: () => void;
  onSubmit: (code: string) => Promise<void>;
  /** What happens after the code, step 1 being "type it": shown while the code is typed. */
  steps: [string, string, string];
  footer?: ReactNode;
}) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [rejections, setRejections] = useState(0);
  const [mascotPose, setMascotPose] = useState<"idle" | "wave">("idle");

  // A one-shot wave the moment the code is complete. <Mascot/> never owns a timer.
  useEffect(() => {
    if (code.length !== CODE_LENGTH) return;
    setMascotPose("wave");
    const timer = window.setTimeout(() => setMascotPose("idle"), 800);
    return () => window.clearTimeout(timer);
  }, [code.length]);

  const submit = async () => {
    if (code.length !== CODE_LENGTH) return;
    setLoading(true);
    try {
      await onSubmit(code);
    } catch {
      setCode("");
      setRejections((n) => n + 1);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-4xl flex-col px-2 pb-4 pt-6">
      <div className="flex flex-1 flex-col justify-center py-8">
        <KioskScreenHeader
          description={description}
          eyebrow={eyebrow}
          mascotPose={mascotPose}
          title={title}
        />

        <CodeSlots rejections={rejections} value={code} />

        <KioskSteps steps={steps} />
      </div>

      <section className="rounded-[2rem] border border-border-subtle bg-surface-bg-2/95 p-6 shadow-[0_24px_60px_-28px_rgba(46,42,36,0.35)]">
        <AlphaKeypad disabled={loading} value={code} onChange={setCode} />
        <div className="mt-4 grid grid-cols-2 gap-4">
          <Button
            className="h-20 bg-surface-bg-3 text-xl text-text-1 hover:bg-surface-bg-4"
            isDisabled={loading}
            onPress={onCancel ?? (() => setCode(""))}
          >
            {cancelLabel}
          </Button>
          <Button
            className="h-20 btn-cta text-xl font-semibold"
            isDisabled={code.length !== CODE_LENGTH || loading}
            isLoading={loading}
            onPress={submit}
          >
            {submitLabel}
          </Button>
        </div>
      </section>

      {footer ? <div className="mt-6 flex justify-center">{footer}</div> : null}
    </div>
  );
}

/**
 * One box per character. A typed character pops in (keyed span, so it replays per
 * character); the next empty box carries a blinking caret; a rejected code shakes the
 * row (keyed on the rejection count). All CSS keyframes in globals.css, so QA mode and
 * reduced motion freeze them like every other continuous animation in this app.
 */
function CodeSlots({
  value,
  rejections,
}: {
  value: string;
  rejections: number;
}) {
  return (
    <div
      key={rejections}
      aria-label={`Code entered: ${value.length} of ${CODE_LENGTH} characters`}
      className={`mx-auto mt-10 flex gap-3 ${rejections > 0 ? "code-slots-shake" : ""}`}
      role="status"
    >
      {Array.from({ length: CODE_LENGTH }, (_, i) => {
        const ch = value[i];
        const active = i === value.length;
        return (
          <div
            key={i}
            className={`relative flex h-28 w-24 items-center justify-center rounded-2xl border-2 text-5xl font-bold text-text-1 ${
              ch
                ? "border-brand-primary-500 bg-surface-bg-1"
                : active
                  ? "border-brand-primary-400 bg-surface-bg-2"
                  : "border-border-subtle bg-surface-bg-3"
            }`}
          >
            {ch ? (
              <span key={`${i}-${ch}`} className="code-slot-pop">
                {ch}
              </span>
            ) : active ? (
              <span aria-hidden className="code-slot-caret" />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
