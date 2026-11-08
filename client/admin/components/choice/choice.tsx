// Ported unchanged from client/shop/components/choice/choice.tsx: the gated template item (elements/checkbox-radio-switch;
// CLAUDE.md §1 rule 2a). Admin's NEW pages build on it; keep in step with the shop copy.
"use client";

// Reference: design/references/elements/checkbox-radio-switch/
//
// The shop's choices. A group is a fieldset whose legend is the question, its hint under it and
// its error between them and the options, as every field's (GOV.UK, ref-01, ref-02); each option
// is a 44 px row whose whole label is the target, the control's own hint under its label. Square
// boxes for "any of these", round for "one of these" (ref-02); checked is a solid ink fill with a
// light check (shadcn, ref-05). A radio can be a card with a title and a quieter line, checked by
// a heavier edge and its radio in the corner (Radix RadioCards, ref-03); a switch is a pill with a
// round thumb, for what takes effect at once (Radix, ref-04). Real inputs throughout (choice.css).
import {
  createContext,
  forwardRef,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";

import { Icon } from "@/components/icon/icon";

import "./choice.css";

// ── Group: fieldset, legend, hint, error ──────────────────────────────────────

interface GroupInfo {
  errorId?: string;
  name?: string;
}

const GroupContext = createContext<GroupInfo>({});

export interface GroupProps {
  legend: ReactNode;
  /** Help under the legend: "Choose all that apply". */
  hint?: ReactNode;
  /** Why the choice was refused; marks every option in the group. */
  error?: ReactNode;
  /** Shows "(optional)" after the legend. */
  optional?: boolean;
  className?: string;
}

function Group({
  legend,
  hint,
  error,
  optional,
  className = "",
  name,
  children,
  ...data
}: GroupProps & { name?: string; children: ReactNode; [d: `data-${string}`]: string | undefined }) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint ? hintId : "", error ? errorId : ""].filter(Boolean).join(" ") || undefined;

  return (
    <fieldset {...data} aria-describedby={describedBy} data-invalid={error ? "" : undefined} className={`m-0 min-w-0 border-0 p-0 ${className}`}>
      <legend className="type-body-sm mb-sp-2 p-0 font-semibold text-paper-12">
        {legend}
        {optional && <span className="font-normal text-paper-11"> (optional)</span>}
      </legend>
      {hint && (
        <p id={hintId} className="type-body-sm -mt-sp-1 mb-sp-2 text-paper-11">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="type-body-sm mb-sp-2 flex items-start gap-sp-1 font-semibold text-critical-11" data-field-error="">
          <Icon name="error" size="xs" className="mt-[0.2em]" />
          <span>
            <span className="sr-only">Error: </span>
            {error}
          </span>
        </p>
      )}
      <GroupContext.Provider value={{ errorId: error ? errorId : undefined, name }}>{children}</GroupContext.Provider>
    </fieldset>
  );
}

// ── one row: the control, its label, its hint ─────────────────────────────────

type InputBase = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "children">;

interface RowProps extends InputBase {
  label: ReactNode;
  hint?: ReactNode;
}

const ROW = "choice-row flex min-h-11 cursor-pointer items-start gap-sp-3 py-[10px]";

/** The label wraps the whole row (one target); the input's name is its label text alone. */
function Row({ control, label, hint, disabled, labelId, hintId }: { control: ReactNode; label: ReactNode; hint?: ReactNode; disabled?: boolean; labelId: string; hintId: string }) {
  return (
    <label className={`${ROW} ${disabled ? "cursor-not-allowed" : ""}`}>
      {control}
      <span className="flex min-w-0 flex-col gap-sp-1">
        <span id={labelId} className={`type-body ${disabled ? "text-paper-9" : "text-paper-12"}`}>
          {label}
        </span>
        {hint && (
          <span id={hintId} className={`type-body-sm ${disabled ? "text-paper-9" : "text-paper-11"}`}>
            {hint}
          </span>
        )}
      </span>
    </label>
  );
}

function useRowIds(hint: ReactNode, extra?: string) {
  const id = useId();
  const labelId = `${id}-label`;
  const hintId = `${id}-hint`;
  const describedBy = [hint ? hintId : "", extra ?? ""].filter(Boolean).join(" ") || undefined;
  return { labelId, hintId, describedBy };
}

// ── Checkbox ───────────────────────────────────────────────────────────────────

export interface CheckboxProps extends RowProps {
  /** Some but not all of what it stands for: a dash, read as "mixed". */
  indeterminate?: boolean;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox({ label, hint, indeterminate, disabled, ...input }, ref) {
  const group = useContext(GroupContext);
  const { labelId, hintId, describedBy } = useRowIds(hint, group.errorId);
  const own = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => own.current!);
  useEffect(() => {
    if (own.current) own.current.indeterminate = !!indeterminate;
  }, [indeterminate]);

  return (
    <Row
      label={label}
      hint={hint}
      disabled={disabled}
      labelId={labelId}
      hintId={hintId}
      control={
        <input
          {...input}
          ref={own}
          type="checkbox"
          name={input.name ?? group.name}
          disabled={disabled}
          aria-labelledby={labelId}
          aria-describedby={describedBy}
          className="choice-box mt-[2px]"
          data-control=""
        />
      }
    />
  );
});

export function CheckboxGroup({ children, ...group }: GroupProps & { name?: string; children: ReactNode; [d: `data-${string}`]: string | undefined }) {
  return (
    <Group {...group}>
      <div className="flex flex-col">{children}</div>
    </Group>
  );
}

// ── Radio group: a list or cards ───────────────────────────────────────────────

export interface RadioOption {
  value: string;
  label: string;
  hint?: ReactNode;
  /** Cards only: a quieter line under the title (a plan's days and price). */
  meta?: ReactNode;
  /** Cards only: a small marigold label beside the title (a plan's `highlight`). */
  tag?: string;
  disabled?: boolean;
}

export interface RadioGroupProps extends GroupProps {
  name: string;
  options: RadioOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  required?: boolean;
  /** "cards" for choices that each need a sentence: the locker plan, buyer or seller. */
  variant?: "list" | "cards";
  [d: `data-${string}`]: string | undefined;
}

function RadioCard({ option, input }: { option: RadioOption; input: InputHTMLAttributes<HTMLInputElement> }) {
  const { labelId, hintId, describedBy } = useRowIds(option.meta || option.hint, input["aria-describedby"]);
  return (
    <label
      className={
        "choice-card relative flex min-h-11 cursor-pointer flex-col gap-sp-1 rounded-control border border-paper-8 bg-paper-1 px-sp-4 py-sp-3 " +
        "transition-[border-color,box-shadow,background-color] duration-[120ms] motion-reduce:transition-none hover:border-paper-10 " +
        "has-[:checked]:border-paper-12 has-[:checked]:bg-paper-2 has-[:checked]:shadow-[inset_0_0_0_1px_var(--color-paper-12)] " +
        "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-paper-12 " +
        "has-[:disabled]:cursor-not-allowed has-[:disabled]:border-paper-6 has-[:disabled]:bg-paper-3"
      }
      data-card={option.value}
    >
      <input {...input} aria-labelledby={labelId} aria-describedby={describedBy} className="choice-radio absolute right-sp-4 top-sp-3 mt-[2px]" />
      <span className="flex flex-wrap items-center gap-sp-2 pr-sp-7">
        <span id={labelId} className={`type-body font-semibold ${option.disabled ? "text-paper-9" : "text-paper-12"}`}>
          {option.label}
        </span>
        {option.tag && <span className="type-caption rounded-tight bg-tag-4 px-sp-2 py-px font-semibold text-tag-12">{option.tag}</span>}
      </span>
      {(option.meta || option.hint) && (
        <span id={hintId} className={`type-body-sm tnum ${option.disabled ? "text-paper-9" : "text-paper-11"}`}>
          {option.meta ?? option.hint}
        </span>
      )}
    </label>
  );
}

function RadioRow({ option, input }: { option: RadioOption; input: InputHTMLAttributes<HTMLInputElement> }) {
  const { labelId, hintId, describedBy } = useRowIds(option.hint, input["aria-describedby"]);
  return (
    <Row
      label={option.label}
      hint={option.hint}
      disabled={option.disabled}
      labelId={labelId}
      hintId={hintId}
      control={<input {...input} aria-labelledby={labelId} aria-describedby={describedBy} className="choice-radio mt-[2px]" />}
    />
  );
}

/** The options, inside the group so they can read its error id. */
function RadioOptions({ name, options, value, defaultValue, onValueChange, required, optional, variant }: Omit<RadioGroupProps, "legend" | "hint" | "error" | "className">) {
  const { errorId } = useContext(GroupContext);
  return (
    <div className={variant === "cards" ? "grid gap-sp-3 sm:grid-cols-[repeat(auto-fill,minmax(200px,1fr))]" : "flex flex-col"}>
      {options.map((o) => {
        const input: InputHTMLAttributes<HTMLInputElement> & { "data-control": string } = {
          type: "radio",
          name,
          value: o.value,
          disabled: o.disabled,
          required: required ?? !optional,
          ...(value !== undefined ? { checked: value === o.value } : { defaultChecked: defaultValue === o.value }),
          onChange: (e) => e.target.checked && onValueChange?.(o.value),
          "aria-describedby": errorId,
          "data-control": "",
        };
        return variant === "cards" ? <RadioCard key={o.value} option={o} input={input} /> : <RadioRow key={o.value} option={o} input={input} />;
      })}
    </div>
  );
}

export function RadioGroup({ legend, hint, error, optional, className, name, options, value, defaultValue, onValueChange, required, variant = "list", ...data }: RadioGroupProps) {
  return (
    <Group legend={legend} hint={hint} error={error} optional={optional} className={className} {...data}>
      <RadioOptions
        name={name}
        options={options}
        value={value}
        defaultValue={defaultValue}
        onValueChange={onValueChange}
        required={required}
        optional={optional}
        variant={variant}
      />
    </Group>
  );
}

// ── Switch ─────────────────────────────────────────────────────────────────────

export type SwitchProps = RowProps;

/** On or off, at once, no submit: anything that waits for a form is a checkbox. */
export const Switch = forwardRef<HTMLInputElement, SwitchProps>(function Switch({ label, hint, disabled, ...input }, ref) {
  const { labelId, hintId, describedBy } = useRowIds(hint);
  return (
    <Row
      label={label}
      hint={hint}
      disabled={disabled}
      labelId={labelId}
      hintId={hintId}
      control={
        <input
          {...input}
          ref={ref}
          type="checkbox"
          role="switch"
          disabled={disabled}
          aria-labelledby={labelId}
          aria-describedby={describedBy}
          className="choice-switch"
          data-control=""
        />
      }
    />
  );
});

/** The group's fieldset (legend, hint, error) on its own, for a control that is a group of radios drawn differently (elements/rating-stars). */
export { Group as ChoiceFieldset };
