"use client";

// Reference: design/references/components/tutorial/
//
// "How UniThrift works", a short tour in the shop's modal (a sheet on a phone, a dialog from 768).
// One idea per step: a glyph tile, a title, two lines (Onboarding modal, ref-01); the shop's Stepper
// on top for where you are, finished steps pressable, Back and Next at the bottom right, the last
// one "Got it" (Progress Bar Modal, ref-02). Skip tour is always there, quiet, at the left. Buying
// and Selling are two tours of one dialog; changing it goes back to step 1. Every way out (Got it,
// Skip, Close, Escape) writes the per-browser seen flag; the scrim does not close it. The copy is
// the real flow and quotes no fee, price or code: those come from the API and the order. Styles in
// tutorial.css.

import { useCallback, useEffect, useId, useState } from "react";
import { Camera, Coins, LockKeyOpen, MagnifyingGlass, Package, Password, Wallet, type Icon as PhosphorIcon } from "@phosphor-icons/react";

import { Button } from "@/components/button/button";
import { Icon, IconButton } from "@/components/icon/icon";
import { OnboardingArt, type OnboardingArtName } from "@/components/imagery/onboarding-art";
import { Modal } from "@/components/modal/modal";
import { Stepper } from "@/components/stepper/stepper";
import { SegmentedControl } from "@/components/tabs/tabs";

import "./tutorial.css";

export const TUTORIAL_SEEN_KEY = "ut_tutorial_seen";

export type TutorialTrack = "buy" | "sell";

interface TourStep {
  key: string;
  label: string;
  title: string;
  body: string;
  glyph: PhosphorIcon;
}

export const TOURS: Record<TutorialTrack, TourStep[]> = {
  buy: [
    { key: "browse", label: "Browse", title: "Browse the shop", body: "Every item was listed by a UCLM student. Filter by price, condition or category.", glyph: MagnifyingGlass },
    { key: "pay", label: "Pay", title: "Pay from your wallet", body: "Top up by GCash and an admin approves it. Then pay from your balance: no cash changes hands.", glyph: Wallet },
    { key: "code", label: "Code", title: "Get your pickup code", body: "A 6-character code appears on your order the moment you pay.", glyph: Password },
    { key: "unlock", label: "Unlock", title: "Open the locker at a kiosk", body: "Enter the code under Buy at any UniThrift kiosk on campus and the locker opens.", glyph: LockKeyOpen },
  ],
  sell: [
    { key: "list", label: "List", title: "List your item", body: "Add a photo, a price and its condition. An admin reviews it before it goes live.", glyph: Camera },
    { key: "slot", label: "Slot", title: "Rent a locker slot", body: "Once it is approved, pick a free slot and a plan in the Sell flow.", glyph: Package },
    { key: "code", label: "Code", title: "Get your seller code", body: "A 6-character code appears under My Listings. You will need it at the kiosk.", glyph: Password },
    { key: "drop", label: "Drop off", title: "Drop it off at a kiosk", body: "Enter the code under Sell, the locker opens and you place the item inside. It is photographed on drop-off.", glyph: LockKeyOpen },
    { key: "paid", label: "Paid", title: "Get paid when it sells", body: "When a buyer collects it, the sale lands in your wallet.", glyph: Coins },
  ],
};

export function markTutorialSeen() {
  try {
    localStorage.setItem(TUTORIAL_SEEN_KEY, "1");
  } catch {
    /* storage blocked: nothing to remember, not an error */
  }
}

export function hasTutorialBeenSeen(): boolean {
  try {
    return localStorage.getItem(TUTORIAL_SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

export interface TutorialDialogProps {
  open: boolean;
  onClose: () => void;
  initialTrack?: TutorialTrack;
  /** Which step the tour opens on (the harness's frames); a person always starts at the first. */
  initialStep?: number;
  placement?: "modal" | "inline";
  /** Each step's illustration (sprites/onboarding-art) in place of the glyph tile; the default stays the tile. */
  illustrated?: boolean;
  [data: `data-${string}`]: string | undefined;
}

export function TutorialDialog({ open, onClose, initialTrack = "buy", initialStep = 0, placement, illustrated, ...data }: TutorialDialogProps) {
  const id = useId();
  const [track, setTrack] = useState<TutorialTrack>(initialTrack);
  const [index, setIndex] = useState(initialStep);

  useEffect(() => {
    if (open) {
      setTrack(initialTrack);
      setIndex(initialStep);
    }
  }, [open, initialTrack, initialStep]);

  const steps = TOURS[track];
  const step = steps[Math.min(index, steps.length - 1)];
  const last = index >= steps.length - 1;

  const finish = useCallback(() => {
    markTutorialSeen();
    onClose();
  }, [onClose]);

  return (
    <Modal
      open={open}
      onClose={finish}
      kind="form"
      labelledBy={`${id}-title`}
      describedBy={`${id}-step`}
      initialFocus={(root) => root.querySelector<HTMLElement>("[data-tutorial-next]")}
      placement={placement}
      {...data}
    >
      <div className="modal-form" data-tutorial="" data-track={track}>
        <div className="modal-head modal-head-form">
          <IconButton name="close" label="Close" onClick={finish} className="modal-close" data-modal-close="" />
          <h2 id={`${id}-title`} className="modal-title">
            How UniThrift works
          </h2>
        </div>
        <div className="modal-body tutorial-body" data-modal-body="">
          <SegmentedControl
            legend="Tour"
            legendHidden
            name={`${id}-track`}
            options={[
              { value: "buy", label: "Buying" },
              { value: "sell", label: "Selling" },
            ]}
            value={track}
            onChange={(v) => {
              setTrack(v as TutorialTrack);
              setIndex(0);
            }}
            data-tutorial-track=""
          />
          <Stepper
            steps={steps.map(({ key, label }) => ({ key, label }))}
            current={index}
            onStep={setIndex}
            label="Tour progress"
            className="tutorial-stepper"
            data-tutorial-stepper=""
          />
          <section id={`${id}-step`} className="tutorial-card" data-tutorial-step={step.key} aria-live="polite">
            {illustrated ? (
              // design/references/sprites/onboarding-art/
              <span className="tutorial-art" aria-hidden data-tutorial-art="">
                <OnboardingArt name={step.key as OnboardingArtName} size="sm" />
              </span>
            ) : (
              <span className="tutorial-tile" aria-hidden>
                <Icon glyph={step.glyph} size="xl" weight="duotone" />
              </span>
            )}
            <h3 className="type-title-3 tutorial-step-title" data-tutorial-step-title="">
              {step.title}
            </h3>
            <p className="type-body text-paper-11">{step.body}</p>
          </section>
        </div>
        <div className="modal-actions tutorial-actions" data-modal-actions="">
          <Button variant="ghost" onClick={finish} data-tutorial-skip="" className="tutorial-skip">
            Skip tour
          </Button>
          <Button variant="secondary" onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={index === 0} data-tutorial-back="">
            Back
          </Button>
          <Button variant="primary" onClick={last ? finish : () => setIndex((i) => i + 1)} data-tutorial-next="">
            {last ? "Got it" : "Next"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
