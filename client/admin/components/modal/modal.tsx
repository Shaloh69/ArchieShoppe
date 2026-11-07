// Ported unchanged from client/shop/components/modal/modal.tsx: the gated template item (owner 2026-11-04, one overall template;
// CLAUDE.md §1 rule 2a). Admin's NEW pages build on it; keep in step with the shop copy.
"use client";

// Reference: design/references/components/modal/
//
// The shop's modal, in two shapes. A confirm is a short card in the middle of the screen over a
// dimmed page: the question as the title, the consequence, two actions (Apple's alert, ref-03; M3's
// confirm, ref-02); on a phone the actions are equal halves with the safe one at the left (ref-03),
// from 768 they sit at the bottom right at their own width (M3 ref-02, Fluent ref-05). A form on a
// phone rises from the bottom with a close X beside the title (M3's full-screen dialog, ref-01;
// Apple's sheet, ref-04) and from 768 is a centred dialog; a long one scrolls between a fixed title
// and fixed actions (Fluent, ref-06). The scrim never closes it: an alert waits for an answer
// (ref-05) and a stray click must not lose a typed form. Styles in modal.css.

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from "react";

import { Button } from "@/components/button/button";
import { Icon, IconButton } from "@/components/icon/icon";

import "./modal.css";

// ── errors ────────────────────────────────────────────────────────────────────

/** Thrown from a FormDialog's onSubmit to mark fields (and, optionally, say why above them). */
export class FormError extends Error {
  constructor(
    public fields: Record<string, string>,
    message = "",
  ) {
    super(message);
  }
}

/** An API error in words: the API's own message, or what a lost connection means here. */
export function modalErrorMessage(e: unknown): string {
  const err = e as { status?: number; message?: string; name?: string } | null;
  if (err && (err.status === 0 || err.message === "Failed to fetch" || err.name === "TypeError")) {
    return "No connection. Nothing was changed; try again.";
  }
  return err?.message || "Something went wrong. Nothing was changed; try again.";
}

// ── Modal: the behaviour ──────────────────────────────────────────────────────

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export type ModalKind = "confirm" | "form";

export interface ModalProps {
  open: boolean;
  /** Escape, Cancel or the close button. Not called while busy. */
  onClose: () => void;
  kind: ModalKind;
  /** The title's id, for aria-labelledby. */
  labelledBy: string;
  describedBy?: string;
  /** While an action runs: Escape and the close button do nothing. */
  busy?: boolean;
  /** Where focus goes on open; the first focusable otherwise. */
  initialFocus?: (root: HTMLElement) => HTMLElement | null | undefined;
  /** "inline" draws the panel in place, on its own scrim, with no behaviour: the harness's frames. */
  placement?: "modal" | "inline";
  children: ReactNode;
  [data: `data-${string}`]: string | undefined;
}

export function Modal({ open, onClose, kind, labelledBy, describedBy, busy, initialFocus, placement = "modal", children, ...data }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const latest = useRef({ onClose, busy, initialFocus });
  latest.current = { onClose, busy, initialFocus };
  // motion/modal-motion (design/references/motion/modal-motion/): on close the last content stays drawn while it leaves
  // (data-closing, 140 ms; the phone sheet 180 ms), then the real close() runs. Reopening during it cancels the exit.
  const [closing, setClosing] = useState(false);
  const lastChildren = useRef<ReactNode>(null);
  if (open) lastChildren.current = children;
  const exitTimer = useRef<number | undefined>(undefined);

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (placement !== "modal" || !dialog) return;
    if (open) {
      window.clearTimeout(exitTimer.current);
      setClosing(false);
    }
    if (open && !dialog.open) {
      opener.current = document.activeElement as HTMLElement | null;
      dialog.showModal();
      document.documentElement.setAttribute("data-modal-open", "");
      const first = latest.current.initialFocus?.(dialog) ?? dialog.querySelector<HTMLElement>(FOCUSABLE);
      first?.focus();
    } else if (!open && dialog.open) {
      const still = document.documentElement.getAttribute("data-qa-mode") === "1" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (still) {
        dialog.close();
      } else {
        const sheet = dialog.getAttribute("data-modal-kind") === "form" && window.matchMedia("(max-width: 767.98px)").matches;
        setClosing(true);
        exitTimer.current = window.setTimeout(() => {
          setClosing(false);
          if (dialog.open) dialog.close();
        }, sheet ? 180 : 140);
      }
    }
  }, [open, placement]);
  useEffect(() => () => window.clearTimeout(exitTimer.current), []);

  // Closed by any path: the page scrolls again and focus goes back where it came from.
  useEffect(() => {
    const dialog = ref.current;
    if (placement !== "modal" || !dialog) return;
    const closed = () => {
      document.documentElement.removeAttribute("data-modal-open");
      const back = opener.current;
      opener.current = null;
      if (back?.isConnected) back.focus();
    };
    dialog.addEventListener("close", closed);
    return () => {
      dialog.removeEventListener("close", closed);
      if (dialog.open) document.documentElement.removeAttribute("data-modal-open");
    };
  }, [placement]);

  const onCancel = useCallback((e: React.SyntheticEvent) => {
    // Escape: the browser would close the dialog on its own; the owner decides instead.
    e.preventDefault();
    if (!latest.current.busy) latest.current.onClose();
  }, []);

  const onKeyDown = useCallback((e: React.KeyboardEvent<HTMLDialogElement>) => {
    if (e.key !== "Tab") return;
    const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    const at = document.activeElement;
    if (e.shiftKey && (at === first || !e.currentTarget.contains(at))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (at === last || !e.currentTarget.contains(at))) {
      e.preventDefault();
      first.focus();
    }
  }, []);

  if (placement === "inline") {
    return (
      <div className="modal-stage" data-modal-kind={kind} {...data}>
        <div role="group" aria-labelledby={labelledBy} aria-describedby={describedBy} className="modal-panel" data-modal-panel="" data-kind={kind}>
          {children}
        </div>
      </div>
    );
  }

  return (
    <dialog
      ref={ref}
      className="modal-dialog"
      data-modal-kind={kind}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      aria-busy={busy || undefined}
      onCancel={onCancel}
      onKeyDown={onKeyDown}
      data-closing={closing && !open ? "" : undefined}
      {...data}
    >
      {(open || closing) && (
        <div className="modal-panel" data-modal-panel="" data-kind={kind}>
          {open ? children : lastChildren.current}
        </div>
      )}
    </dialog>
  );
}

// ── shared parts ──────────────────────────────────────────────────────────────

function Refusal({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="modal-refusal type-body-sm" data-modal-error="">
      <Icon name="error" size="sm" className="mt-px shrink-0" />
      <span>{children}</span>
    </div>
  );
}

/** A body that scrolls between a fixed header and footer, with a rule on each side only while there is more. */
function ScrollBody({ children, id }: { children: ReactNode; id?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ top: false, bottom: false });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setEdges({ top: el.scrollTop > 0, bottom: el.scrollTop + el.clientHeight < el.scrollHeight - 1 });
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => {
      el.removeEventListener("scroll", measure);
      observer.disconnect();
    };
  }, []);
  return (
    <div ref={ref} id={id} className="modal-body" data-scroll-top={edges.top || undefined} data-scroll-bottom={edges.bottom || undefined} data-modal-body="">
      {children}
    </div>
  );
}

/** What the harness frames force: a busy or refused state without a request. */
export interface ModalPreview {
  busy?: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
}

// ── ConfirmDialog ─────────────────────────────────────────────────────────────

export interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  /** The question ("Buy this item?"). */
  title: string;
  /** The consequence, and anything to read before pressing (a price breakdown). */
  children: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: "default" | "danger";
  /** Runs the action; resolve to close, throw to show why inside and stay open. */
  onConfirm: () => Promise<void> | void;
  placement?: "modal" | "inline";
  preview?: ModalPreview;
  [data: `data-${string}`]: string | undefined;
}

export function ConfirmDialog({ open, onClose, title, children, confirmLabel, cancelLabel = "Cancel", tone = "default", onConfirm, placement, preview, ...data }: ConfirmDialogProps) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setBusy(false);
      setError("");
    }
  }, [open]);

  const isBusy = preview?.busy ?? busy;
  const shownError = preview?.error ?? error;

  const confirm = async () => {
    setBusy(true);
    setError("");
    try {
      await onConfirm();
      setBusy(false);
      onClose();
    } catch (e) {
      setBusy(false);
      setError(modalErrorMessage(e));
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      kind="confirm"
      labelledBy={`${id}-title`}
      describedBy={`${id}-body`}
      busy={isBusy}
      initialFocus={(root) => root.querySelector<HTMLElement>("[data-modal-cancel]")}
      placement={placement}
      {...data}
    >
      <div className="modal-head">
        <h2 id={`${id}-title`} className="modal-title">
          {title}
        </h2>
      </div>
      <div id={`${id}-body`} className="modal-body modal-body-static type-body text-paper-11">
        {children}
      </div>
      {shownError && (
        <div className="modal-notice">
          <Refusal>{shownError}</Refusal>
        </div>
      )}
      <div className="modal-actions" data-modal-actions="">
        <Button variant="secondary" onClick={onClose} disabled={isBusy} data-modal-cancel="">
          {cancelLabel}
        </Button>
        <Button variant={tone === "danger" ? "danger" : "primary"} onClick={confirm} loading={isBusy} data-modal-confirm="">
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

// ── FormDialog ────────────────────────────────────────────────────────────────

export interface FormDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  /** The fields; give each its error from `fieldErrors[name]`. */
  children: (state: { fieldErrors: Record<string, string>; busy: boolean }) => ReactNode;
  submitLabel: string;
  cancelLabel?: string;
  /**
   * Checks and sends the form. Resolve to close; throw a FormError to mark fields (nothing sent
   * or the API refused them), or any other error to say why above the actions.
   */
  onSubmit: (form: HTMLFormElement) => Promise<void> | void;
  placement?: "modal" | "inline";
  preview?: ModalPreview;
  [data: `data-${string}`]: string | undefined;
}

export function FormDialog({ open, onClose, title, description, children, submitLabel, cancelLabel = "Cancel", onSubmit, placement, preview, ...data }: FormDialogProps) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) {
      setBusy(false);
      setError("");
      setFieldErrors({});
    }
  }, [open]);

  const isBusy = preview?.busy ?? busy;
  const shownError = preview?.error ?? error;
  const shownFields = preview?.fieldErrors ?? fieldErrors;

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isBusy) return;
    const form = e.currentTarget;
    setBusy(true);
    setError("");
    setFieldErrors({});
    try {
      await onSubmit(form);
      setBusy(false);
      onClose();
    } catch (err) {
      setBusy(false);
      if (err instanceof FormError) {
        setFieldErrors(err.fields);
        if (err.message) setError(err.message);
        // The first refused field takes focus, as the error summary would send it (GOV.UK).
        requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      } else {
        setError(modalErrorMessage(err));
      }
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      kind="form"
      labelledBy={`${id}-title`}
      describedBy={description ? `${id}-desc` : undefined}
      busy={isBusy}
      initialFocus={(root) => root.querySelector<HTMLElement>("[data-modal-body] input, [data-modal-body] textarea, [data-modal-body] select")}
      placement={placement}
      {...data}
    >
      <form className="modal-form" onSubmit={submit} noValidate>
        <div className="modal-head modal-head-form">
          <IconButton name="close" label="Close" onClick={onClose} disabled={isBusy} className="modal-close" data-modal-close="" />
          <h2 id={`${id}-title`} className="modal-title">
            {title}
          </h2>
        </div>
        <ScrollBody>
          {description && (
            <p id={`${id}-desc`} className="type-body mb-sp-4 text-paper-11">
              {description}
            </p>
          )}
          <fieldset disabled={isBusy} className="modal-fields">
            {children({ fieldErrors: shownFields, busy: isBusy })}
          </fieldset>
        </ScrollBody>
        {shownError && (
          <div className="modal-notice">
            <Refusal>{shownError}</Refusal>
          </div>
        )}
        <div className="modal-actions" data-modal-actions="">
          <Button variant="secondary" onClick={onClose} disabled={isBusy} data-modal-cancel="">
            {cancelLabel}
          </Button>
          <Button type="submit" variant="primary" loading={isBusy} data-modal-confirm="">
            {submitLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
