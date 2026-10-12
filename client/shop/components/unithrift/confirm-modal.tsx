"use client";

/**
 * <ConfirmModal/> — Phase 5B §5B.1a.
 *
 * Real base component built from scratch, not a re-skin: the §5B.0 component inventory
 * (docs/decisions/phase-5b-component-inventory.md) found NO shared modal wrapper existed
 * anywhere in this codebase before this — every one of the 9 real confirm-style dialogs
 * (approve/reject top-ups and cashouts, reject-refund, test-lock, etc.) composed HeroUI's
 * `<Modal>` + the shared `overlayMotionProps` directly, each re-deriving its own header/
 * icon/footer layout from scratch.
 *
 * Shape follows the reference pulled for this component
 * (design/templates/components/modal-ref-superdesign-confirm-dialogs.png): a rounded-2xl
 * card, a soft-ringed tone icon, a plain-language question title, a quiet secondary action
 * next to a filled primary one — not an alarming hard-stop dialog.
 *
 * Deliberately a per-app component, NOT moved into packages/design-system, even though
 * that package already centralises other shared primitives. Reason: HeroUI's <Modal>
 * relies on React context (its own provider + portal machinery) that must come from the
 * SAME physical module instance the app's own <HeroUIProvider> uses. This repo already hit
 * exactly this class of bug once this session for framer-motion (packages/design-system
 * installs its own separate copy, not deduped -- see docs/decisions/phase-5b-framer-motion-
 * duplicate-instance.md) -- `@heroui/modal` would be the same risk, for a component where a
 * broken context isn't a frozen animation, it's a modal that silently never opens. Shared
 * API, deliberately duplicated per app instead (client/shop has its own copy) -- the same,
 * already-accepted pattern this codebase uses for state-block.tsx/status-chip.tsx/
 * connection-status-banner.tsx per the component inventory.
 */

import * as React from "react";
import { Modal, ModalBody, ModalContent, ModalFooter, ModalHeader } from "@heroui/modal";
import { Button } from "@heroui/button";
import { overlayMotionProps } from "@unithrift/design-system/react";

export type ConfirmModalTone = "neutral" | "success" | "warning" | "danger";

const TONE_ICON_CLASSES: Record<ConfirmModalTone, string> = {
  neutral: "bg-brand-primary-100 text-brand-primary-700 ring-brand-primary-200",
  success: "bg-status-success-100 text-status-success-600 ring-status-success-200",
  warning: "bg-status-warning-100 text-status-warning-600 ring-status-warning-200",
  danger: "bg-status-danger-100 text-status-danger-600 ring-status-danger-200",
};

const TONE_ACCENT_CLASSES: Record<ConfirmModalTone, string> = {
  neutral: "bg-brand-primary-500",
  success: "bg-status-success-500",
  warning: "bg-status-warning-500",
  danger: "bg-status-danger-500",
};

function DefaultIcon({ tone }: { tone: ConfirmModalTone }) {
  if (tone === "danger") {
    return (
      <svg fill="none" height="22" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" width="22">
        <path d="M12 9v4m0 4h.01M10.3 3.9 2.6 17a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (tone === "warning") {
    return (
      <svg fill="none" height="22" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" width="22">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v5M12 16h.01" strokeLinecap="round" />
      </svg>
    );
  }
  if (tone === "success") {
    return (
      <svg fill="none" height="22" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" width="22">
        <path d="m5 13 4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg fill="none" height="22" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" width="22">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 16v-4M12 8h.01" strokeLinecap="round" />
    </svg>
  );
}

export interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  tone?: ConfirmModalTone;
  icon?: React.ReactNode;
  children?: React.ReactNode;
  cancelLabel?: string;
  onCancel?: () => void;
  confirmLabel: string;
  onConfirm: () => void;
  confirmLoading?: boolean;
  /** Overrides the tone-derived default (e.g. a specific brand class like "btn-cta"). */
  confirmClassName?: string;
  size?: "sm" | "md" | "lg";
}

export function ConfirmModal({
  isOpen,
  onClose,
  title,
  tone = "neutral",
  icon,
  children,
  cancelLabel = "Cancel",
  onCancel,
  confirmLabel,
  onConfirm,
  confirmLoading = false,
  confirmClassName,
  size = "sm",
}: ConfirmModalProps) {
  return (
    <Modal isOpen={isOpen} motionProps={overlayMotionProps} size={size} onClose={onClose}>
      <ModalContent>
        <span className={`block h-1.5 w-full rounded-t-2xl ${TONE_ACCENT_CLASSES[tone]}`} aria-hidden="true" />
        <ModalHeader className="flex flex-col items-center gap-3 pb-1 pt-5 text-center">
          <span
            className={`flex h-12 w-12 items-center justify-center rounded-full ring-4 ${TONE_ICON_CLASSES[tone]}`}
          >
            {icon ?? <DefaultIcon tone={tone} />}
          </span>
          <span className="text-lg font-semibold text-text-1">{title}</span>
        </ModalHeader>
        {children && <ModalBody className="space-y-3 text-left">{children}</ModalBody>}
        <ModalFooter className="justify-center gap-2 pb-5">
          <Button variant="flat" onPress={onCancel ?? onClose}>
            {cancelLabel}
          </Button>
          <Button
            className={confirmClassName ?? (tone === "danger" ? "bg-status-danger-600 text-white" : "btn-cta")}
            isLoading={confirmLoading}
            onPress={onConfirm}
          >
            {confirmLabel}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
