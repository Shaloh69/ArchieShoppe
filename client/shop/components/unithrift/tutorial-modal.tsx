"use client";

/**
 * <TutorialModal/> — Phase 5B §5B.4, "how to use UniThrift."
 *
 * Real gap this closes (found by investigation, not assumed): neither app explains the
 * web<->kiosk handoff anywhere today. Shop's own /sell wizard explains its FORM fields but
 * never says "then go to a kiosk"; register() redirects straight to /auth/login with no
 * onboarding at all (grepped, confirmed zero `onboard`/`tutorial`/`walkthrough` hits in this
 * app before this file). Content below is the real flow, grounded in the actual pages (not
 * invented): pickup/seller codes are real 6-char `personalCode`/seller-code values
 * (client/kiosk/app/buy/confirm/page.tsx, app/sell/code/page.tsx), "Photographed on
 * drop-off" is the real badge copy already used on /item/[id] — never say "verified."
 *
 * Shape follows the reference pulled for this component
 * (design/templates/components/tutorial-ref-dribbble-onboarding-walkthrough.png): a
 * step-at-a-time card with a numbered badge, prev/next + dot progress, a quiet skip.
 *
 * Deliberately a per-app component (not packages/design-system) — same HeroUI <Modal>
 * provider-context risk already documented for <ConfirmModal/>
 * (docs/decisions/phase-5b-confirm-modal.md): the context must come from the same physical
 * `@heroui/modal` instance as this app's own <HeroUIProvider>.
 */

import * as React from "react";
import { Modal, ModalBody, ModalContent } from "@heroui/modal";
import { AnimatePresence, motion } from "framer-motion";
import { DURATION, EASE, Mascot, overlayMotionProps } from "@unithrift/design-system/react";

export const TUTORIAL_SEEN_KEY = "ut_tutorial_seen";

export type TutorialTrack = "buy" | "sell";

interface TutorialStep {
  title: string;
  body: string;
}

const BUY_STEPS: TutorialStep[] = [
  { title: "Browse the catalogue", body: "Real, photographed items other UCLM students have listed — filter by price, condition, or category." },
  { title: "Pay from your wallet", body: "Top up by GCash (an admin approves it in minutes), then pay straight from your UniThrift balance. No cash changes hands." },
  { title: "Get your pickup code", body: "A 6-character code is generated the moment you pay — you'll see it on your order." },
  { title: "Unlock the locker at a kiosk", body: "Walk up to any UniThrift locker kiosk on campus, enter your code under BUY, and your slot pops open." },
];

const SELL_STEPS: TutorialStep[] = [
  { title: "List your item", body: "Snap a photo, set a price and condition, and submit it — an admin reviews it before it goes live." },
  { title: "Rent a locker slot", body: "Once approved, pick an available slot and plan right here in the Sell wizard." },
  { title: "Get your seller code", body: "A 6-character code appears under My Listings — you'll need it at the kiosk." },
  { title: "Drop it off at a kiosk", body: "Enter your code under SELL, the matching slot unlocks, and you place the item inside — it's photographed on drop-off as the reference image buyers see." },
  { title: "Get paid when it sells", body: "Once a buyer unlocks the slot and takes it, the sale amount lands straight in your wallet." },
];

function markSeen() {
  try {
    localStorage.setItem(TUTORIAL_SEEN_KEY, "1");
  } catch {
    /* private-browsing or storage disabled — nothing to persist, not fatal */
  }
}

export function hasTutorialBeenSeen(): boolean {
  try {
    return localStorage.getItem(TUTORIAL_SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

export interface TutorialModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTrack?: TutorialTrack;
}

export function TutorialModal({ isOpen, onClose, initialTrack = "buy" }: TutorialModalProps) {
  const [track, setTrack] = React.useState<TutorialTrack>(initialTrack);
  const [stepIndex, setStepIndex] = React.useState(0);

  React.useEffect(() => {
    if (isOpen) {
      setTrack(initialTrack);
      setStepIndex(0);
    }
  }, [isOpen, initialTrack]);

  const steps = track === "buy" ? BUY_STEPS : SELL_STEPS;
  const step = steps[stepIndex];
  const isLast = stepIndex === steps.length - 1;

  const finish = () => {
    markSeen();
    onClose();
  };

  const switchTrack = (next: TutorialTrack) => {
    setTrack(next);
    setStepIndex(0);
  };

  return (
    // hideCloseButton: Skip already covers "dismiss" -- HeroUI's own default X is redundant
    // here, and its default icon also throws a harmless but noisy SVG path console error on
    // every open (pre-existing in @heroui/modal, confirmed present even in <ConfirmModal/>,
    // not something introduced by this component -- flagged in docs/decisions/phase-5b-
    // tutorial.md rather than drive-by-patched on an unrelated component).
    <Modal hideCloseButton isOpen={isOpen} motionProps={overlayMotionProps} size="md" onClose={finish}>
      <ModalContent>
        <ModalBody className="gap-5 px-6 pb-6 pt-7">
          <div className="flex items-center gap-3">
            <Mascot className="h-12 w-12 shrink-0" pose="idle" />
            <div>
              <p className="text-lg font-semibold text-text-1">How UniThrift works</p>
              <p className="text-xs text-text-3">A locker marketplace — list or buy on your phone, pick up in person.</p>
            </div>
          </div>

          <div className="relative flex gap-1 rounded-full bg-surface-bg-3 p-1" role="tablist">
            {/* A plain CSS-transitioned pill, not a Framer `layoutId` shared transition --
                found live (docs/decisions/phase-5b-tutorial.md) that a layoutId projection
                node nested inside HeroUI <Modal>'s own AnimatePresence permanently blocks
                the modal's exit animation after the first track switch, regardless of which
                track it ends on: finish() → onClose() genuinely fire, but the dialog never
                unmounts. A plain `left`/`transition` pill gets the same visual slide with
                none of that nested-AnimatePresence risk. */}
            <span
              aria-hidden
              className="absolute inset-y-1 w-[calc(50%-0.125rem)] rounded-full bg-brand-primary-600 transition-[left] duration-300 ease-out"
              style={{ left: track === "buy" ? "0.25rem" : "calc(50% + 0.125rem)" }}
            />
            {(["buy", "sell"] as const).map((t) => (
              <button
                key={t}
                aria-selected={track === t}
                className={`focus-ring relative flex-1 rounded-full py-1.5 text-sm font-medium transition-colors ${
                  track === t ? "text-white" : "text-text-2 hover:text-text-1"
                }`}
                role="tab"
                onClick={() => switchTrack(t)}
              >
                {t === "buy" ? "Buying" : "Selling"}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={`${track}-${stepIndex}`}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              initial={{ opacity: 0, x: 16 }}
              transition={{ duration: DURATION.base, ease: EASE.outSoft }}
              className="min-h-[9.5rem] rounded-2xl border border-border-subtle bg-surface-bg-2 p-5"
            >
              <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-full bg-brand-primary-600 text-base font-bold text-white">
                {stepIndex + 1}
              </div>
              <p className="text-base font-semibold text-text-1">{step.title}</p>
              <p className="mt-1.5 text-sm text-text-3">{step.body}</p>
            </motion.div>
          </AnimatePresence>

          <div className="flex items-center justify-center gap-1.5">
            {steps.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all ${
                  i === stepIndex ? "w-5 bg-brand-primary-600" : "w-1.5 bg-border-strong"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <button className="focus-ring rounded-lg px-2 py-1.5 text-sm font-medium text-text-3 hover:text-text-1" onClick={finish}>
              Skip
            </button>
            <div className="flex gap-2">
              {stepIndex > 0 && (
                <button
                  className="focus-ring rounded-xl bg-surface-bg-3 px-4 py-2 text-sm font-semibold text-text-1 hover:bg-surface-bg-4"
                  onClick={() => setStepIndex((s) => s - 1)}
                >
                  Back
                </button>
              )}
              <button
                className="focus-ring btn-cta rounded-xl px-5 py-2 text-sm"
                onClick={() => (isLast ? finish() : setStepIndex((s) => s + 1))}
              >
                {isLast ? "Got it" : "Next"}
              </button>
            </div>
          </div>
        </ModalBody>
      </ModalContent>
    </Modal>
  );
}
