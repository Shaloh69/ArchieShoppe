"use client";

// Reference: design/references/shop/elements/select/
//
// The shop's select: a real <select> in the text field's box, so a form of inputs and selects
// reads as one column (GOV.UK, ref-01), with the same label, hint and error between them and
// the edge (ref-02). An optional leading mark says what the value is, the chevron is calm and
// on the right (Chrome, ref-03). On a phone the OS picker opens; where the browser has the
// customizable select, the open list is a paper card below the field with the chosen row
// checked (shadcn ref-04, Radix ref-05; select.css).
import { forwardRef, type SelectHTMLAttributes } from "react";

import { Icon } from "@/components/icon/icon";
import type { IconName } from "@/components/icon/map";
import { FIELD_ICON_SIZE, Field, fieldBox, type FieldProps, type FieldSize } from "@/components/text-field/text-field";

import "./select.css";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends FieldProps, Omit<SelectHTMLAttributes<HTMLSelectElement>, "size" | "children"> {
  options: SelectOption[];
  /** A first "Choose…" option with an empty value: a required select left on it blocks the form. */
  placeholder?: string;
  size?: FieldSize;
  /** A leading mark for what the value is (the cashout method's wallet, the sort's arrows). */
  icon?: IconName;
  /** Classes for the outer field (label + box), e.g. a width. */
  className?: string;
}

// The select fills the whole box (its list is anchored to it), so the icons sit over it and
// the select keeps room for them: the field's side padding, the icon, an 8 px gap.
const PAD_START: Record<FieldSize, [string, string]> = {
  sm: ["pl-2.5", "pl-[34px]"],
  md: ["pl-3", "pl-[40px]"],
  lg: ["pl-4", "pl-[48px]"],
};
const PAD_END: Record<FieldSize, string> = { sm: "pr-[34px]", md: "pr-[40px]", lg: "pr-[48px]" };
const ICON_INSET: Record<FieldSize, string> = { sm: "px-2.5", md: "px-3", lg: "px-4" };

// While the list is open the field keeps its focused edge, though focus is in the list.
const OPEN =
  "has-[[data-control]:open]:border-paper-12 has-[[data-control]:open]:shadow-[inset_0_0_0_1px_var(--color-paper-12)]";

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, labelHidden, hint, error, optional, size = "md", options, placeholder, icon, id, className, disabled, ...select },
  ref,
) {
  const unset = select.value === undefined && select.defaultValue === undefined;
  const inset = `pointer-events-none absolute inset-y-0 flex items-center ${ICON_INSET[size]} ${disabled ? "text-paper-9" : "text-paper-11"}`;

  return (
    <Field label={label} labelHidden={labelHidden} hint={hint} error={error} optional={optional} id={id} className={className}>
      {({ control, describedBy }) => (
        <div className={`${fieldBox(size, disabled, !!error)} ${disabled || error ? "" : OPEN}`} data-box="" data-size={size}>
          {icon && (
            <span className={`${inset} left-0`} data-select-icon="">
              <Icon name={icon} size={FIELD_ICON_SIZE[size]} />
            </span>
          )}
          <select
            {...select}
            // A disabled placeholder is never chosen by the browser on its own: start on it.
            defaultValue={unset && placeholder !== undefined ? "" : select.defaultValue}
            ref={ref}
            id={control}
            disabled={disabled}
            required={select.required ?? !optional}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            className={`select-control ${PAD_START[size][icon ? 1 : 0]} ${PAD_END[size]}`}
            data-control=""
          >
            {placeholder !== undefined && (
              <option value="" disabled hidden>
                {placeholder}
              </option>
            )}
            {options.map((o) => (
              <option key={o.value} value={o.value} disabled={o.disabled}>
                {o.label}
              </option>
            ))}
          </select>
          <span className={`${inset} right-0`} data-chevron="">
            <Icon name="expand" size={FIELD_ICON_SIZE[size]} />
          </span>
        </div>
      )}
    </Field>
  );
});
