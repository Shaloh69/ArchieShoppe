"use client";

// Kiosk copy of client/shop/components/text-field/text-field.tsx (per-app copies of the template,
// docs/decisions/one-template-shop-kiosk-revamp.md), plus a "touch" size: 88 px, the kiosk target.
// Reference: design/references/elements/text-input/
//
// The shop's text fields: one container, four uses. The parts and their order, and focus as a
// heavier, darker edge, follow M3's anatomy (ref-01); the label always sits above, the error
// message between it and the field with the edge in the danger colour, and a prefix is an
// attached segment outside the value (GOV.UK, ref-02); passwords get a Show / Hide text button
// that goes back to hidden when the form submits (GOV.UK, ref-03); a text area counts what is
// left in a sentence and never cuts pasted text off (GOV.UK, ref-04); search is the same field
// with a magnifier slot (Radix, ref-05), and there is one field look, an edge on paper (Radix
// surface, ref-06).
import {
  forwardRef,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type TextareaHTMLAttributes,
} from "react";

import { Icon, type IconSize } from "@/components/icon/icon";
import type { IconName } from "@/components/icon/map";

export type FieldSize = "sm" | "md" | "lg" | "touch";

// Literal class names, so Tailwind sees every one of them.
const BOX =
  "relative flex w-full items-stretch overflow-hidden rounded-control border " +
  "transition-[border-color,box-shadow] duration-[120ms] motion-reduce:transition-none " +
  // keyboard ring around the whole field when its own control has focus (not the Show or clear button)
  "has-[[data-control]:focus-visible]:outline-2 has-[[data-control]:focus-visible]:outline-offset-2 has-[[data-control]:focus-visible]:outline-paper-12";

const BOX_STATE = {
  // 1 px edge + 1 px inset shadow = the 2 px focused edge, without moving the text
  live:
    "border-paper-8 bg-paper-1 text-paper-12 hover:border-paper-10 " +
    "has-[[data-control]:focus]:border-paper-12 has-[[data-control]:focus]:shadow-[inset_0_0_0_1px_var(--color-paper-12)]",
  invalid: "border-critical-9 bg-paper-1 text-paper-12 shadow-[inset_0_0_0_1px_var(--color-critical-9)]",
  disabled: "cursor-not-allowed border-paper-6 bg-paper-3 text-paper-9",
} as const;

// 16 px text at every size: under 16 px, iOS Safari zooms the page into a focused field.
const HEIGHT: Record<FieldSize, string> = { sm: "h-9", md: "h-11", lg: "h-13", touch: "h-[88px]" };
const TEXT: Record<FieldSize, string> = { sm: "type-body", md: "type-body", lg: "type-body-lg", touch: "type-body-lg" };
const PAD: Record<FieldSize, string> = { sm: "px-2.5", md: "px-3", lg: "px-4", touch: "px-sp-5" };
const ICON_SIZE: Record<FieldSize, IconSize> = { sm: "xs", md: "sm", lg: "md", touch: "sm" };

const CONTROL =
  "min-w-0 flex-1 bg-transparent text-inherit outline-none placeholder:text-paper-10 selection:bg-tag-4 selection:text-paper-12 disabled:cursor-not-allowed " +
  "[&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none";

function boxState(disabled?: boolean, invalid?: boolean) {
  return disabled ? BOX_STATE.disabled : invalid ? BOX_STATE.invalid : BOX_STATE.live;
}

/** The field box at a size and state, for other controls that are fields too (the select). */
export function fieldBox(size: FieldSize, disabled?: boolean, invalid?: boolean) {
  return `${BOX} ${HEIGHT[size]} ${TEXT[size]} ${boxState(disabled, invalid)}`;
}

export { ICON_SIZE as FIELD_ICON_SIZE };

// ── Field: label, hint, error, the control, count ──────────────────────────────

export interface FieldProps {
  label: ReactNode;
  /** Help under the label: what to enter, in what form. */
  hint?: ReactNode;
  /** Why the value was refused, from the form or the API; marks the field invalid. */
  error?: ReactNode;
  /** Shows "(optional)" after the label; fields are required unless they say so. */
  optional?: boolean;
  /** Keeps the label for screen readers only, where the place says what it is (search in a nav). */
  labelHidden?: boolean;
}

interface Ids {
  control: string;
  describedBy: string | undefined;
}

export function Field({
  label,
  hint,
  error,
  optional,
  labelHidden,
  id,
  extraDescribedBy,
  footer,
  className = "",
  children,
}: FieldProps & {
  id?: string;
  extraDescribedBy?: string;
  footer?: ReactNode;
  className?: string;
  children: (ids: Ids) => ReactNode;
}) {
  const auto = useId();
  const control = id ?? `field-${auto}`;
  const hintId = `${control}-hint`;
  const errorId = `${control}-error`;
  const describedBy = [hint ? hintId : "", error ? errorId : "", extraDescribedBy ?? ""].filter(Boolean).join(" ") || undefined;

  return (
    <div className={`flex flex-col gap-sp-2 ${className}`} data-field="">
      <label htmlFor={control} className={labelHidden ? "sr-only" : "type-body-sm font-semibold text-paper-12"}>
        {label}
        {optional && <span className="font-normal text-paper-11"> (optional)</span>}
      </label>
      {hint && (
        <p id={hintId} className="type-body-sm -mt-sp-1 text-paper-11">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="type-body-sm flex items-start gap-sp-1 font-semibold text-critical-11" data-field-error="">
          <Icon name="error" size="xs" className="mt-[0.2em]" />
          <span>
            <span className="sr-only">Error: </span>
            {error}
          </span>
        </p>
      )}
      {children({ control, describedBy })}
      {footer}
    </div>
  );
}

// ── TextField: text, email, amount ────────────────────────────────────────────

type InputBase = Omit<InputHTMLAttributes<HTMLInputElement>, "size" | "prefix">;

export interface TextFieldProps extends FieldProps, InputBase {
  size?: FieldSize;
  /** An attached segment before the value, outside it ("₱"). Read by nobody: say it in the label. */
  prefix?: string;
  /** An attached segment after the value. */
  suffix?: string;
  /** A leading icon inside the field. */
  icon?: IconName;
  /** Classes for the outer field (label + box), e.g. a width. */
  className?: string;
}

function Segment({ children, side }: { children: ReactNode; side: "start" | "end" }) {
  return (
    <span
      aria-hidden
      className={`flex items-center bg-paper-3 px-3 text-paper-11 ${side === "start" ? "border-r" : "border-l"} border-paper-8`}
      data-segment={side}
    >
      {children}
    </span>
  );
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, labelHidden, hint, error, optional, size = "md", prefix, suffix, icon, id, className, disabled, type = "text", ...input },
  ref,
) {
  return (
    <Field label={label} labelHidden={labelHidden} hint={hint} error={error} optional={optional} id={id} className={className}>
      {({ control, describedBy }) => (
        <div className={`${BOX} ${HEIGHT[size]} ${TEXT[size]} ${boxState(disabled, !!error)}`} data-box="" data-size={size}>
          {prefix && <Segment side="start">{prefix}</Segment>}
          {icon && (
            <span className={`flex items-center ${PAD[size]} pr-0 text-paper-11`}>
              <Icon name={icon} size={ICON_SIZE[size]} />
            </span>
          )}
          <input
            {...input}
            ref={ref}
            id={control}
            type={type}
            disabled={disabled}
            required={input.required ?? !optional}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            className={`${CONTROL} ${PAD[size]}`}
            data-control=""
          />
          {suffix && <Segment side="end">{suffix}</Segment>}
        </div>
      )}
    </Field>
  );
});

// ── PasswordField: Show / Hide ─────────────────────────────────────────────────

export type PasswordFieldProps = Omit<TextFieldProps, "type" | "prefix" | "suffix" | "icon">;

export const PasswordField = forwardRef<HTMLInputElement, PasswordFieldProps>(function PasswordField(
  { label, labelHidden, hint, error, optional, size = "md", id, className, disabled, autoComplete = "current-password", ...input },
  ref,
) {
  const inner = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => inner.current!);
  const [shown, setShown] = useState(false);
  const [said, setSaid] = useState("");

  // Back to hidden when the form is sent, so the browser's password manager sees a password
  // field (GOV.UK, ref-03). Set on the element at once: React's re-render would come too late.
  useEffect(() => {
    const form = inner.current?.form;
    if (!form) return;
    const hide = () => {
      if (inner.current) inner.current.type = "password";
      setShown(false);
    };
    form.addEventListener("submit", hide);
    return () => form.removeEventListener("submit", hide);
  }, []);

  const toggle = () => {
    setShown((s) => !s);
    setSaid(shown ? "Your password is hidden" : "Your password is visible");
  };

  return (
    <Field label={label} labelHidden={labelHidden} hint={hint} error={error} optional={optional} id={id} className={className}>
      {({ control, describedBy }) => (
        <div className={`${BOX} ${HEIGHT[size]} ${TEXT[size]} ${boxState(disabled, !!error)}`} data-box="" data-size={size}>
          <input
            {...input}
            ref={inner}
            id={control}
            type={shown ? "text" : "password"}
            disabled={disabled}
            required={input.required ?? !optional}
            autoComplete={autoComplete}
            autoCapitalize="none"
            spellCheck={false}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            className={`${CONTROL} ${PAD[size]}`}
            data-control=""
          />
          <button
            type="button"
            onClick={toggle}
            disabled={disabled}
            aria-controls={control}
            aria-label={shown ? "Hide password" : "Show password"}
            className="type-body-sm m-1 shrink-0 cursor-pointer rounded-[7px] px-2.5 font-semibold text-paper-12 hover:bg-paper-3 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-paper-12 disabled:cursor-not-allowed disabled:text-paper-9 disabled:hover:bg-transparent"
            data-toggle=""
          >
            {shown ? "Hide" : "Show"}
          </button>
          <span className="sr-only" aria-live="polite" data-said="">
            {said}
          </span>
        </div>
      )}
    </Field>
  );
});

// ── SearchField: magnifier + clear ─────────────────────────────────────────────

export interface SearchFieldProps extends Omit<TextFieldProps, "type" | "prefix" | "suffix" | "icon"> {
  /** Label of the clear button; the visible part is an ×. */
  clearLabel?: string;
}

/** Empties an input the way typing would, so a controlled field's onChange hears it. */
function clearNative(el: HTMLInputElement) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, "");
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

export const SearchField = forwardRef<HTMLInputElement, SearchFieldProps>(function SearchField(
  { label, labelHidden, hint, error, optional, size = "md", id, className, disabled, clearLabel = "Clear search", onKeyDown, onInput, ...input },
  ref,
) {
  const inner = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => inner.current!);
  const [typed, setTyped] = useState(Boolean(input.defaultValue));
  const hasValue = input.value !== undefined ? String(input.value) !== "" : typed;

  const clear = () => {
    if (!inner.current) return;
    clearNative(inner.current);
    setTyped(false);
    inner.current.focus();
  };

  const keyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape" && hasValue) {
      e.preventDefault();
      clear();
    }
    onKeyDown?.(e);
  };

  return (
    <Field label={label} labelHidden={labelHidden} hint={hint} error={error} optional={optional} id={id} className={className}>
      {({ control, describedBy }) => (
        <div className={`${BOX} ${HEIGHT[size]} ${TEXT[size]} ${boxState(disabled, !!error)}`} data-box="" data-size={size}>
          <span className={`flex items-center ${PAD[size]} pr-0 text-paper-11`}>
            <Icon name="search" size={ICON_SIZE[size]} />
          </span>
          <input
            {...input}
            ref={inner}
            id={control}
            type="search"
            role="searchbox"
            enterKeyHint="search"
            disabled={disabled}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            onKeyDown={keyDown}
            onInput={(e) => {
              setTyped(e.currentTarget.value !== "");
              onInput?.(e);
            }}
            className={`${CONTROL} ${PAD[size]}`}
            data-control=""
          />
          {hasValue && !disabled && (
            <button
              type="button"
              onClick={clear}
              aria-label={clearLabel}
              className="m-1 flex aspect-square shrink-0 cursor-pointer items-center justify-center rounded-pill text-paper-11 hover:bg-paper-3 hover:text-paper-12 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-paper-12 transition-opacity duration-[120ms] starting:opacity-0 motion-reduce:transition-none"
              data-clear=""
            >
              <Icon name="close" size={ICON_SIZE[size]} />
            </button>
          )}
        </div>
      )}
    </Field>
  );
});

// ── TextArea: grows, counts ────────────────────────────────────────────────────

export interface TextAreaProps extends FieldProps, Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "rows"> {
  /** Lines shown when empty. */
  rows?: number;
  /** It grows with the text up to this many lines, then scrolls. */
  maxRows?: number;
  /** Counts what is left; over it the field is invalid, but nothing is cut off. */
  maxChars?: number;
  className?: string;
}

function countSentence(left: number) {
  const n = Math.abs(left);
  const unit = n === 1 ? "character" : "characters";
  return left >= 0 ? `You have ${n} ${unit} remaining` : `You have ${n} ${unit} too many`;
}

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(function TextArea(
  { label, labelHidden, hint, error, optional, rows = 3, maxRows = 8, maxChars, id, className, disabled, onInput, ...area },
  ref,
) {
  const [length, setLength] = useState(String(area.value ?? area.defaultValue ?? "").length);
  const len = area.value !== undefined ? String(area.value).length : length;
  const left = maxChars !== undefined ? maxChars - len : 0;
  const over = maxChars !== undefined && left < 0;

  // Screen readers hear the count once typing pauses, not on every key (GOV.UK, ref-04).
  const [spoken, setSpoken] = useState("");
  useEffect(() => {
    if (maxChars === undefined) return;
    const t = window.setTimeout(() => setSpoken(countSentence(left)), 1000);
    return () => window.clearTimeout(t);
  }, [left, maxChars]);

  const auto = useId();
  const control = id ?? `field-${auto}`;
  const limitId = `${control}-limit`;

  const footer =
    maxChars === undefined ? null : (
      <>
        <p id={limitId} className="sr-only">
          You can enter up to {maxChars} characters
        </p>
        <p aria-hidden className={`type-body-sm tnum ${over ? "font-semibold text-critical-11" : "text-paper-11"}`} data-count={over ? "over" : "under"}>
          {countSentence(left)}
        </p>
        <span className="sr-only" aria-live="polite" data-said="">
          {spoken}
        </span>
      </>
    );

  return (
    <Field
      label={label}
      labelHidden={labelHidden}
      hint={hint}
      error={error}
      optional={optional}
      id={control}
      className={className}
      extraDescribedBy={maxChars !== undefined ? limitId : undefined}
      footer={footer}
    >
      {({ describedBy }) => (
        <div className={`${BOX} type-body ${boxState(disabled, !!error || over)}`} data-box="" data-size="area">
          <textarea
            {...area}
            ref={ref}
            id={control}
            rows={rows}
            disabled={disabled}
            required={area.required ?? !optional}
            aria-invalid={error || over ? true : undefined}
            aria-describedby={describedBy}
            onInput={(e) => {
              setLength(e.currentTarget.value.length);
              onInput?.(e);
            }}
            style={{
              minBlockSize: `calc(${rows}lh + 1.25rem)`,
              maxBlockSize: `calc(${maxRows}lh + 1.25rem)`,
              ...area.style,
            }}
            className={`${CONTROL} resize-none overflow-y-auto px-3 py-2.5 [field-sizing:content]`}
            data-control=""
          />
        </div>
      )}
    </Field>
  );
});
