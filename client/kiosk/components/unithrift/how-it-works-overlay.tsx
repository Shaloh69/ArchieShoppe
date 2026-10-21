"use client";

/**
 * <HowItWorksOverlay/> — Phase 5B §5B.4, "how to use UniThrift" (kiosk half).
 *
 * Kiosk is a SHARED public device — unlike shop's <TutorialModal/>, this can never persist
 * a "seen it" flag per device (the next person in line is a different student). So it is
 * purely opt-in: a visible "How it works?" affordance on /welcome, /buy/login and
 * /sell/code, never auto-shown, which trivially satisfies "don't block a returning user who
 * already knows the system" — someone who already knows never has to tap it.
 *
 * Content mirrors shop's <TutorialModal/> but phrased from standing-at-the-kiosk-right-now,
 * not browsing-on-your-phone (grounded in the real copy on app/buy/login, app/sell/code,
 * app/buy/confirm — "seller code", "pickup code", "Photographed on drop-off").
 *
 * Reference: design/templates/components/tutorial-ref-dribbble-kiosk-tutorial.png (a real
 * full-screen touch-kiosk onboarding screen, captured live).
 *
 * Built as a plain fixed-overlay <motion.div>, NOT HeroUI's <Modal> — this app already has
 * exactly this full-screen-overlay pattern proven out (app/welcome/page.tsx's own "waking"
 * transition), and it sidesteps the HeroUI-modal-context-duplication risk entirely
 * (docs/decisions/phase-5b-confirm-modal.md) rather than needing a kiosk copy of it.
 */

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AnimatedBackground, DURATION, EASE, Mascot } from "@unithrift/design-system/react";

export type TutorialTrack = "buy" | "sell";

interface TutorialStep {
  title: string;
  body: string;
}

const BUY_STEPS: TutorialStep[] = [
  { title: "Already paid on your phone?", body: "Tap BUY, then enter the 6-character pickup code shown on your order." },
  { title: "Haven't paid yet?", body: "Log in right here, browse, and pay from your wallet — you'll get a pickup code immediately." },
  { title: "Unlock your locker", body: "Enter the code and the matching slot pops open automatically." },
  { title: "Take your item", body: "Close the door when you're done. That's the whole pickup." },
];

const SELL_STEPS: TutorialStep[] = [
  { title: "List on your phone first", body: "Use the UniThrift app to list your item and rent a locker slot before coming to a kiosk." },
  { title: "Enter your seller code", body: "Find your 6-character code under My Listings in the app." },
  { title: "Drop your item in", body: "The matching slot unlocks — place the item inside and close the door. It's photographed on drop-off as the reference image buyers see." },
  { title: "Get paid later", body: "When a buyer unlocks the slot and takes it, the sale amount lands in your wallet." },
];

export interface HowItWorksOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  /** Omit to show a Buy/Sell chooser first (e.g. opened from /welcome, intent unknown yet). */
  initialTrack?: TutorialTrack;
}

export function HowItWorksOverlay({ isOpen, onClose, initialTrack }: HowItWorksOverlayProps) {
  const [track, setTrack] = React.useState<TutorialTrack | null>(initialTrack ?? null);
  const [stepIndex, setStepIndex] = React.useState(0);
  const [mascotPose, setMascotPose] = React.useState<"idle" | "wave">("idle");

  React.useEffect(() => {
    if (!isOpen) return;
    setTrack(initialTrack ?? null);
    setStepIndex(0);
    setMascotPose("wave");
    const timer = window.setTimeout(() => setMascotPose("idle"), 800);
    return () => window.clearTimeout(timer);
  }, [isOpen, initialTrack]);

  if (!isOpen) return null;

  const steps = track === "sell" ? SELL_STEPS : BUY_STEPS;
  const step = steps[stepIndex];
  const isLast = stepIndex === steps.length - 1;

  return (
    <AnimatePresence>
      <motion.div
        animate={{ opacity: 1 }}
        aria-modal="true"
        className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-surface-bg-0"
        exit={{ opacity: 0 }}
        initial={{ opacity: 0 }}
        role="dialog"
        transition={{ duration: DURATION.base, ease: EASE.outSoft }}
      >
        <AnimatedBackground intensity="attract" />

        <button
          aria-label="Close"
          className="focus-ring absolute right-6 top-6 z-10 flex h-14 w-14 items-center justify-center rounded-full bg-surface-bg-2 text-text-2 shadow-sm hover:bg-surface-bg-3"
          onClick={onClose}
        >
          <svg fill="none" height="22" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24" width="22">
            <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
          </svg>
        </button>

        <div className="relative z-[1] mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-7 px-8 py-10">
          <div className="relative mx-auto h-24 w-36">
            <span aria-hidden className="mascot-halo" />
            <Mascot className="relative mx-auto h-24 w-24" pose={mascotPose} />
          </div>

          {track === null ? (
            <div className="flex flex-col items-center gap-6 text-center">
              <div>
                <p className="text-2xl font-semibold text-text-1">How UniThrift works</p>
                <p className="mt-1 text-base text-text-3">What are you here to do?</p>
              </div>
              <div className="grid w-full gap-4 md:grid-cols-2">
                <button
                  className="focus-ring h-24 rounded-2xl border border-border-subtle bg-surface-bg-2 text-xl font-bold text-text-1 transition-colors hover:bg-surface-bg-3"
                  onClick={() => setTrack("buy")}
                >
                  I'm buying
                </button>
                <button
                  className="focus-ring h-24 rounded-2xl border border-border-subtle bg-surface-bg-2 text-xl font-bold text-text-1 transition-colors hover:bg-surface-bg-3"
                  onClick={() => setTrack("sell")}
                >
                  I'm selling
                </button>
              </div>
            </div>
          ) : (
            <>
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${track}-${stepIndex}`}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  initial={{ opacity: 0, x: 20 }}
                  transition={{ duration: DURATION.base, ease: EASE.outSoft }}
                  className="rounded-2xl border border-border-subtle bg-surface-bg-2/90 p-7 text-center backdrop-blur-sm"
                >
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand-action-700 text-xl font-bold text-white">
                    {stepIndex + 1}
                  </div>
                  <p className="text-2xl font-semibold text-text-1">{step.title}</p>
                  <p className="mt-2 text-lg text-text-3">{step.body}</p>
                </motion.div>
              </AnimatePresence>

              <div className="flex items-center justify-center gap-2">
                {steps.map((_, i) => (
                  <span
                    key={i}
                    className={`h-1.5 rounded-full transition-all ${
                      i === stepIndex ? "w-6 bg-brand-primary-500" : "w-1.5 bg-surface-bg-4"
                    }`}
                  />
                ))}
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {stepIndex > 0 ? (
                  <button
                    className="focus-ring h-16 rounded-2xl bg-surface-bg-3 text-lg font-semibold text-text-1 hover:bg-surface-bg-4"
                    onClick={() => setStepIndex((s) => s - 1)}
                  >
                    Back
                  </button>
                ) : (
                  <button
                    className="focus-ring h-16 rounded-2xl bg-surface-bg-3 text-lg font-semibold text-text-1 hover:bg-surface-bg-4"
                    onClick={() => (initialTrack ? onClose() : setTrack(null))}
                  >
                    {initialTrack ? "Close" : "Choose again"}
                  </button>
                )}
                <button
                  className="focus-ring kiosk-glow-action h-16 rounded-2xl bg-brand-action-700 text-lg font-semibold text-white hover:bg-brand-action-600"
                  onClick={() => (isLast ? onClose() : setStepIndex((s) => s + 1))}
                >
                  {isLast ? "Got it" : "Next"}
                </button>
              </div>
            </>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
