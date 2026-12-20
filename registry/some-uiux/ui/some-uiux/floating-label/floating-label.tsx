"use client";
/** @registry name="floating-label" type="ui" title="Floating Label" description="A text field whose label never disappears: it rests where the value will go and, once the field has focus or a value, glides and shrinks to the top edge, inside the field or above it, so the hint, the placeholder and the value all get room. Driven by CSS alone, so autofill, server render and controlled values land right with no flash; a reserved line under the field swaps hint and error without shifting the form." */
/* Adapted from ddoemonn/interior (MIT, © 2026 ozzy) components/interior/floating-label.tsx @c4ff60a. */

/*
 * The label's resting and raised positions are CSS variables, and the raised state is a sibling selector on the input
 * (focused, holding a value or autofilled), so nothing waits for JavaScript and a value present on first paint is drawn
 * raised from the start. Only translate, scale and colour move.
 */

import { useCallback, useId, useState, type ChangeEvent, type CSSProperties, type InputHTMLAttributes, type ReactNode, type Ref } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { fieldClass } from "@/components/ui/some-uiux/field-class";

export type FloatingLabelPlacement = "inside" | "above";

export interface FloatingLabelInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "size" | "onChange" | "children"> {
  /** The field's name, always visible: in place of the value at rest, at the top edge once raised. */
  label: string;
  /** "inside": a 52px field, the label rises to its top edge. "above": the label rises out of the field into a line kept free for it. Default "inside". */
  placement?: FloatingLabelPlacement;
  /** The new value first, then the event. */
  onChange?: (value: string, event: ChangeEvent<HTMLInputElement>) => void;
  /** A line under the field. Replaced by `error` while there is one. */
  hint?: ReactNode;
  /** Marks the field invalid (red ring and label) and shows in the hint's place. `true` marks it without a message. */
  error?: ReactNode;
  /** A control at the end of the field: a reveal button, a unit, a clear button. */
  end?: ReactNode;
  /** Ref to the native input. */
  inputRef?: Ref<HTMLInputElement>;
  /** On the outer wrapper. */
  className?: string;
  /** On the input. */
  inputClassName?: string;
}

const CSS = `
.su-fl { --su-fl-x: 12px; --su-fl-y: 18px; --su-fl-rx: 12px; --su-fl-ry: 8px; --su-fl-s: 0.8; }
.su-fl[data-placement="above"] { --su-fl-h: 40px; --su-fl-y: calc(24px + var(--su-fl-h) / 2 - 8px); --su-fl-rx: 0px; --su-fl-ry: 1px; --su-fl-s: 0.86; }
@media (pointer: coarse) { .su-fl[data-placement="above"] { --su-fl-h: 44px; } }
.su-fl-label { position: absolute; top: 0; left: 0; transform-origin: 0 0; translate: var(--su-fl-x) var(--su-fl-y); scale: 1; max-width: calc(100% - var(--su-fl-x) * 2 - var(--su-fl-end, 0px)); transition: translate var(--su-dur-glide, 410ms) var(--su-ease-glide, ease-out), scale var(--su-dur-glide, 410ms) var(--su-ease-glide, ease-out), color var(--su-dur, 180ms) var(--su-ease-out, ease-out); }
.su-fl:dir(rtl) .su-fl-label { left: auto; right: 0; transform-origin: 100% 0; translate: calc(var(--su-fl-x) * -1) var(--su-fl-y); }
.su-fl-input:is(:focus, :not(:placeholder-shown), :autofill, :-webkit-autofill) ~ .su-fl-label { translate: var(--su-fl-rx) var(--su-fl-ry); scale: var(--su-fl-s); max-width: calc((100% - var(--su-fl-rx) * 2 - var(--su-fl-end, 0px)) / var(--su-fl-s)); }
.su-fl:dir(rtl) .su-fl-input:is(:focus, :not(:placeholder-shown), :autofill, :-webkit-autofill) ~ .su-fl-label { translate: calc(var(--su-fl-rx) * -1) var(--su-fl-ry); }
.su-fl-input::placeholder { color: transparent; transition: color var(--su-dur, 180ms) var(--su-ease-out, ease-out); }
.su-fl-input:focus::placeholder { color: var(--muted-foreground); }
@media (prefers-reduced-motion: reduce) { .su-fl-label, .su-fl-input::placeholder { transition: none; } }
`;

/**
 * A text input with a label that floats up instead of vanishing. Uncontrolled (`defaultValue`) or controlled (`value`);
 * any other input attribute passes through to the native input.
 */
export function FloatingLabelInput({
  label,
  placement = "inside",
  onChange,
  hint,
  error,
  end,
  inputRef,
  id,
  placeholder,
  required,
  disabled,
  maxLength,
  value,
  defaultValue,
  className,
  inputClassName,
  "aria-describedby": describedBy,
  ...rest
}: FloatingLabelInputProps) {
  const auto = useId();
  const fieldId = id ?? `${auto}-field`;
  const lineId = `${auto}-line`;
  const invalid = error !== undefined && error !== false && error !== null;
  const message = invalid && error !== true ? error : hint;
  // Only the counter needs the length; the label itself reads the field state from CSS.
  const [typed, setTyped] = useState(() => String(value ?? defaultValue ?? "").length);
  const length = value !== undefined ? String(value).length : typed;
  const counted = maxLength !== undefined && maxLength > 0;

  const change = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      setTyped(event.currentTarget.value.length);
      onChange?.(event.currentTarget.value, event);
    },
    [onChange],
  );

  const above = placement === "above";
  const describe = [describedBy, message || counted ? lineId : null].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("su-fl w-full min-w-0", disabled && "cursor-not-allowed opacity-50", className)} data-placement={placement}>
      <style href="su-floating-label" precedence="default">
        {CSS}
      </style>
      <div className={cn("relative", above && "pt-6")} style={end ? ({ "--su-fl-end": "40px" } as CSSProperties) : undefined}>
        <input
          {...rest}
          ref={inputRef}
          id={fieldId}
          value={value}
          defaultValue={defaultValue}
          maxLength={maxLength}
          required={required}
          disabled={disabled}
          // A space keeps :placeholder-shown meaningful when no placeholder is given; it is never visible.
          placeholder={placeholder || " "}
          aria-invalid={invalid || undefined}
          aria-describedby={describe}
          onChange={change}
          className={cn(
            fieldClass,
            "su-fl-input peer block px-3 text-[14px] disabled:opacity-100",
            above ? "h-10 rounded-[10px] leading-5 pointer-coarse:h-11" : "h-[52px] rounded-[10px] pt-[22px] pb-2.5 leading-5",
            end && "pe-11",
            inputClassName,
          )}
        />
        {end && <div className={cn("absolute end-1.5 bottom-0 flex items-center", above ? "h-10 pointer-coarse:h-11" : "h-[52px]")}>{end}</div>}
        <label
          htmlFor={fieldId}
          className={cn(
            "su-fl-label pointer-events-none block truncate text-[14px] leading-4 select-none",
            invalid
              ? "text-red-600 dark:text-red-400"
              : "text-muted-foreground peer-focus:text-foreground peer-[:not(:focus):not(:placeholder-shown)]:text-[color-mix(in_srgb,var(--foreground)_72%,var(--muted-foreground))]",
            above && "font-medium",
          )}
        >
          {label}
          {required && (
            <span aria-hidden="true" className="ms-0.5 text-muted-foreground">
              *
            </span>
          )}
        </label>
      </div>
      <div className="flex min-h-[18px] items-start gap-3 pt-1.5 pb-1.5 text-[12px] leading-[18px]">
        <p id={message || counted ? lineId : undefined} className={cn("min-w-0 flex-1", invalid ? "text-red-600 dark:text-red-400" : "text-muted-foreground")}>
          {message}
          {counted && <span className="sr-only">{`${message ? ". " : ""}${length} of ${maxLength} characters`}</span>}
        </p>
        {counted && (
          <span aria-hidden="true" className="grid shrink-0 justify-items-end text-[11.5px] text-muted-foreground tabular-nums">
            <span className="invisible col-start-1 row-start-1">{`${maxLength} / ${maxLength}`}</span>
            <span className={cn("col-start-1 row-start-1", length >= maxLength && "text-foreground")}>{`${length} / ${maxLength}`}</span>
          </span>
        )}
      </div>
    </div>
  );
}
