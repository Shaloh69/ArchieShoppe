"use client";

import type { ReactNode } from "react";
import { Button } from "@heroui/button";
import { LockerUnlockAnimation, type MascotPose } from "@unithrift/design-system/react";

import { KioskScreenHeader, KioskSteps } from "@/components/unithrift/kiosk-screen-header";
import { CameraCapturePanel } from "@/components/unithrift/camera-capture-panel";
import { OPEN_SECONDS, useOpenLocker } from "@/hooks/use-open-locker";

/**
 * Phase 5B §5B.7: the screens after a code is accepted (/sell/slot, /sell/place, /return's
 * unlock, capture and done stages; /buy/success borrows <LockerDoor/> and the layout). Same
 * composition as <CodeEntryScreen/>: header and steps fill the upper screen, the actions sit
 * in one panel low down where a hand reaches on the portrait kiosk. Templates:
 * design/templates/kiosk-sell-slot.png (Dribbble "smart locker app": the locker number is
 * the hero), kiosk-sell-place.png ("kiosk camera scan": one big framed viewfinder),
 * kiosk-return.png. Before: a small card centred on 1080x1920, half the screen empty.
 */
/** Each flow's three steps, shared by its screens so a task reads as one across them. */
export const BUY_STEPS: [string, string, string] = ["Log in", "Pick an item", "Pay from your wallet, locker opens"];
export const SELL_STEPS: [string, string, string] = ["Type your seller code", "Your locker opens", "Place your item, close the door"];
export const RETURN_STEPS: [string, string, string] = ["Type your pickup code", "Your locker opens", "Photograph and place the item"];

export function KioskTaskLayout({
  header,
  steps,
  current,
  children,
  actions,
}: {
  header: ReactNode;
  steps: [string, string, string];
  current: number;
  children?: ReactNode;
  actions: ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-4xl flex-col px-2 pb-4 pt-6">
      <div className="flex flex-1 flex-col justify-center py-8">
        {header}
        {children}
        <KioskSteps current={current} steps={steps} />
      </div>
      <section className="rounded-[2rem] border border-border-subtle bg-surface-bg-2/95 p-6 shadow-[0_24px_60px_-28px_rgba(46,42,36,0.35)]">
        {actions}
      </section>
    </div>
  );
}

/** The slot as a locker door: vents, the number large, a handle. Reads from across a room. */
export function LockerDoor({ slot, label = "Your locker" }: { slot: string; label?: string }) {
  return (
    <div className="locker-door relative flex h-72 w-64 flex-col rounded-3xl border-2 border-border-strong bg-surface-bg-1 px-6 pb-8 pt-6">
      <div aria-hidden className="flex w-full flex-col gap-2">
        <span className="h-2 rounded-full bg-surface-bg-3" />
        <span className="h-2 rounded-full bg-surface-bg-3" />
        <span className="h-2 rounded-full bg-surface-bg-3" />
      </div>
      <div className="flex flex-1 flex-col items-center justify-center pr-4">
        <span className="text-sm font-semibold uppercase tracking-[0.14em] text-text-3">{label}</span>
        <span className="mt-1 text-6xl font-bold tracking-tight text-text-1">{slot}</span>
      </div>
      <span aria-hidden className="absolute right-4 top-1/2 h-16 w-2.5 -translate-y-1/2 rounded-full bg-brand-primary-500" />
    </div>
  );
}

const ACTION_BUTTON = "h-20 text-xl";
const SECONDARY = `${ACTION_BUTTON} bg-surface-bg-3 text-text-1 hover:bg-surface-bg-4`;
const PRIMARY = `${ACTION_BUTTON} btn-cta font-semibold`;

/** The big button and its live label, shared by every screen that opens a locker. */
export function OpenLockerButton({
  locker,
  className = "",
}: {
  locker: ReturnType<typeof useOpenLocker>;
  className?: string;
}) {
  const { state, secondsLeft, opens, press } = locker;
  const label =
    state === "sending"
      ? "Opening…"
      : state === "open"
        ? `Unlocked: ${secondsLeft} s left`
        : state === "unreachable"
          ? "Try unlocking again"
          : opens > 0
            ? `Open again (${OPEN_SECONDS} s)`
            : `Open locker (${OPEN_SECONDS} s)`;
  return (
    <Button
      className={`${PRIMARY} w-full ${className}`}
      isDisabled={state === "open"}
      isLoading={state === "sending"}
      onPress={press}
    >
      {label}
    </Button>
  );
}

/** What the screen says for each state of the button, in plain words. */
export function openLockerCopy(
  locker: ReturnType<typeof useOpenLocker>,
  whatToDo: string,
): { title: string; message: string; tone: string; animation: "opening" | "confirmed" | "failed" | null } {
  const { state, secondsLeft, opens } = locker;
  if (state === "unreachable") {
    return {
      title: "The Locker Didn't Open",
      message:
        "We couldn't reach the locker hardware. Press Try unlocking again, or see an attendant to open it.",
      tone: "border-status-danger-600/40 bg-status-danger-100 text-status-danger-700",
      animation: "failed",
    };
  }
  if (state === "sending") {
    return {
      title: "Opening Your Locker…",
      message: "Sending the unlock to your locker.",
      tone: "border-border-subtle bg-surface-bg-2 text-text-2",
      animation: "opening",
    };
  }
  if (state === "open") {
    return {
      title: "Unlocked: Pull the Door Now",
      message: `${whatToDo} The lock stays released for ${secondsLeft} more second${secondsLeft === 1 ? "" : "s"}; once the door is open it stays open.`,
      tone: "border-status-success-600/40 bg-status-success-100 text-status-success-700",
      animation: "confirmed",
    };
  }
  if (opens > 0) {
    return {
      title: "Locked Again",
      message: `The lock has re-engaged. If the door didn't open in time, press Open again. ${whatToDo}`,
      tone: "border-border-subtle bg-surface-bg-2 text-text-2",
      animation: null,
    };
  }
  return {
    title: "Ready to Open Your Locker",
    message: `Stand at the locker first. When you press Open, it unlocks for ${OPEN_SECONDS} seconds.`,
    tone: "border-border-subtle bg-surface-bg-2 text-text-2",
    animation: null,
  };
}

/**
 * The "open your locker" step, shared by /sell/slot and /return. Nothing opens until the
 * person presses the button (owner request 2026-10-29); each press releases the lock for
 * 5 s. The door and the lock state sit side by side, and the message below says in words
 * what is happening, since the animation alone is not enough for a stranger at a kiosk.
 */
export function KioskUnlockScreen({
  eyebrow,
  slot,
  slotLine,
  sendOpen,
  whatToDo,
  onCancel,
  onContinue,
  steps,
}: {
  eyebrow: string;
  slot: string;
  /** One line naming the slot in words; the return-flow spec reads "Slot S-0x". */
  slotLine: string;
  /** Re-checks the code with `open: true`; resolves to whether a locker board took it. */
  sendOpen: () => Promise<boolean>;
  /** What to do once it is open, e.g. "Place your item inside and close the door." */
  whatToDo: string;
  onCancel: () => void;
  onContinue: () => void;
  steps: [string, string, string];
}) {
  const locker = useOpenLocker(sendOpen);
  const copy = openLockerCopy(locker, whatToDo);

  return (
    <KioskTaskLayout
      actions={
        <div className="space-y-4">
          <OpenLockerButton locker={locker} />
          <div className="grid grid-cols-2 gap-4">
            <Button className={SECONDARY} onPress={onCancel}>
              Cancel
            </Button>
            <Button className={PRIMARY} isDisabled={locker.opens === 0} onPress={onContinue}>
              Continue
            </Button>
          </div>
        </div>
      }
      current={1}
      header={
        <KioskScreenHeader
          description={slotLine}
          eyebrow={eyebrow}
          mascotPose={locker.state === "open" ? "celebrate" : "idle"}
          title={copy.title}
        />
      }
      steps={steps}
    >
      <div className="mx-auto mt-10 flex items-center gap-10">
        <LockerDoor slot={slot} />
        {copy.animation ? <LockerUnlockAnimation state={copy.animation} /> : null}
      </div>
      <p className={`mx-auto mt-8 max-w-2xl rounded-2xl border px-6 py-4 text-center text-xl ${copy.tone}`} role="status">
        {copy.message}
      </p>
    </KioskTaskLayout>
  );
}

/** The photo step, shared by /sell/place and /return: the viewfinder is the screen. */
export function KioskCaptureScreen({
  eyebrow,
  title,
  description,
  slot,
  code,
  captureType,
  onDone,
  steps,
}: {
  eyebrow: string;
  title: string;
  description: ReactNode;
  slot: string;
  code: string;
  captureType: "PLACEMENT" | "RETURN";
  onDone: (result: { skipped: boolean }) => void;
  steps: [string, string, string];
}) {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-4xl flex-col justify-center px-2 pb-4 pt-6">
      <div className="py-6">
        <KioskScreenHeader description={description} eyebrow={eyebrow} title={title} />
        <KioskSteps className="mt-10 max-w-3xl" current={2} steps={steps} />
      </div>
      <section className="mt-4 rounded-[2rem] border border-border-subtle bg-surface-bg-2/95 p-6 shadow-[0_24px_60px_-28px_rgba(46,42,36,0.35)]">
        <CameraCapturePanel captureType={captureType} code={code} slotId={slot} onDone={onDone} />
      </section>
    </div>
  );
}

/** The end of a task: the mascot celebrates, a check pops, one big Done. */
export function KioskDoneScreen({
  eyebrow,
  title,
  message,
  details,
  steps,
  onDone,
  mascotPose = "celebrate",
}: {
  eyebrow: string;
  title: string;
  message: ReactNode;
  details?: ReactNode;
  steps: [string, string, string];
  onDone: () => void;
  mascotPose?: MascotPose;
}) {
  return (
    <KioskTaskLayout
      actions={
        <Button className={`${PRIMARY} w-full`} onPress={onDone}>
          Done
        </Button>
      }
      current={3}
      header={
        <KioskScreenHeader description={message} eyebrow={eyebrow} mascotPose={mascotPose} title={title} />
      }
      steps={steps}
    >
      <div
        aria-hidden
        className="done-badge-pop mx-auto mt-10 flex h-32 w-32 items-center justify-center rounded-full border-4 border-status-success-600/40 bg-status-success-100 text-6xl font-bold text-status-success-600"
      >
        ✓
      </div>
      {details ? <div className="mx-auto mt-8 w-full max-w-2xl">{details}</div> : null}
    </KioskTaskLayout>
  );
}
