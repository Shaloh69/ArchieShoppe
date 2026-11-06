import type { ComponentType } from "react";

import KeypadHarness from "./components/keypad";
import QrHarness from "./elements/qr-code";
import ScreenHeaderHarness from "./components/screen-header";
import OverlayHarness from "./components/overlay";
import CameraCaptureHarness from "./components/camera-capture";
import LockerUnlockHarness from "./components/locker-unlock";
import IdlePromptHarness from "./components/idle-prompt";
import InstructionArtHarness from "./sprites/instruction-art";
import AttractArtHarness from "./sprites/attract-art";

/**
 * Phase 5D §5D.1: the kiosk harness, one entry per element, component or theming item
 * (CLAUDE.md §1.2: "Components and elements are gated in isolation (a harness page per app
 * showing every variant and state) before any page uses them").
 *
 * Key: "<kind>/<item>" as in design/references/<kind>/<item>/, served at
 * /harness/<kind>/<item>. The component renders every variant and state of the item, and
 * sets data-harness-ready on its root once it has (the gate waits for it). Entries are
 * kiosk-only: nothing here is shared with the other apps (owner, 2026-10-30).
 */
export interface HarnessEntry {
  title: string;
  /** design/references/<kind>/<item>/ */
  reference: string;
  component: ComponentType;
}

export const HARNESS: Record<string, HarnessEntry> = {
  "elements/qr-code": { title: "QR block", reference: "design/references/elements/qr-code/", component: QrHarness },
  "components/screen-header": { title: "Screen header", reference: "design/references/components/screen-header/", component: ScreenHeaderHarness },
  "components/overlay": { title: "How it works overlay", reference: "design/references/components/overlay/", component: OverlayHarness },
  "components/camera-capture": { title: "Camera capture", reference: "design/references/components/camera-capture/", component: CameraCaptureHarness },
  "components/locker-unlock": { title: "Locker unlock", reference: "design/references/components/locker-unlock/", component: LockerUnlockHarness },
  "components/idle-prompt": { title: "Idle prompt", reference: "design/references/components/idle-prompt/", component: IdlePromptHarness },
  "sprites/instruction-art": { title: "Instruction art", reference: "design/references/sprites/instruction-art/", component: InstructionArtHarness },
  "sprites/attract-art": { title: "Attract art", reference: "design/references/sprites/attract-art/", component: AttractArtHarness },
  "components/keypad": { title: "Keypad", reference: "design/references/components/keypad/", component: KeypadHarness },
};
