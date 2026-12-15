"use client";
/** @registry name="form-field" type="ui" title="Form Field" description="Wraps any control with a label, a required or optional marker, a hint and a character count. Errors and confirmations swap in on a reserved line, so the form never shifts; custom controls get the wiring through useFormField." */
// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/form-field/form-field.tsx via https://uiarc.dev/r/form-field.json (fetched 2026-12-15).

import { Children, cloneElement, createContext, isValidElement, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type HTMLAttributes, type ReactElement, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MOTION, MotionStyle, Odometer, useMotionList } from "@/lib/some-uiux/motion";

/** Props FormField hands to its control: spread them on any input, textarea, select or custom control. */
export interface FormFieldControlProps {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
  "aria-required"?: true;
  disabled?: boolean;
}

export interface FormFieldProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /** The visible label, tied to the control. */
  label: ReactNode;
  /** One control element, wired automatically, or a function that receives the control props. */
  children: ReactElement | ((control: FormFieldControlProps) => ReactNode);
  /** Help under the control. An error or a success message takes its place on the same line. */
  hint?: ReactNode;
  /** Validation message. Any truthy value marks the control invalid. */
  error?: ReactNode;
  /** A positive confirmation, such as an available handle. Ignored while there is an error. */
  success?: ReactNode;
  /** A caution that does not block, such as a value below last month's usage: amber, and the control stays valid. Ignored while there is an error. */
  warning?: ReactNode;
  /**
   * Keep the message line when it is empty, so a message that appears later does not push the form down. Default: on
   * when the field can speak (a hint, error, warning, success, maxLength or required), off for a field that never does.
   */
  reserve?: boolean;
  /** Marks the control required: an asterisk and aria-required. */
  required?: boolean;
  /** Shows "Optional" (or your text) next to the label instead. */
  optional?: boolean | ReactNode;
  /** A character count against this soft limit; going over marks the control invalid. */
  maxLength?: number;
  /** The current length, when it cannot be read from the control. By default the field counts what is typed. */
  count?: number;
  /** Control id. Generated when left out; an id on the control itself wins. */
  id?: string;
  disabled?: boolean;
}

const FieldContext = createContext<FormFieldControlProps | null>(null);

/** Control props for a custom control rendered anywhere inside a FormField. Null outside one. */
export function useFormField() {
  return useContext(FieldContext);
}

type Tone = "error" | "warning" | "success" | "hint";

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Alert = () => (
  <svg {...S} strokeWidth={1.5} className="mt-px size-3.5 flex-none">
    <circle cx="8" cy="8" r="6.25" />
    <path d="M8 4.75V8.5M8 11v.01" />
  </svg>
);
const Check = () => (
  <svg {...S} strokeWidth={1.75} className="mt-px size-3.5 flex-none">
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);

/**
 * A label, a control and one reserved line under it. The line holds the hint, the error or a confirmation, which swap
 * in place, so the layout below only moves when a message wraps to a second line, and then it glides.
 */
export function FormField({ label, children, hint, error, success, warning, reserve, required, optional, maxLength, count, id, disabled, className, ...rest }: FormFieldProps) {
  const generated = useId();
  const child = typeof children === "function" ? null : Children.only(children);
  const childId = isValidElement<{ id?: unknown }>(child) && typeof child.props.id === "string" ? child.props.id : undefined;
  const controlId = childId ?? id ?? generated;
  const controlRef = useRef<HTMLDivElement>(null);
  const [typed, setTyped] = useState(0);

  // The field counts characters itself from input events that bubble up from the control, controlled or not.
  const childValue = isValidElement<{ value?: unknown }>(child) ? child.props.value : undefined;
  const length = count ?? (typeof childValue === "string" ? childValue.length : typed);
  useLayoutEffect(() => {
    if (maxLength === undefined || count !== undefined) return;
    const node = controlRef.current?.querySelector<HTMLInputElement | HTMLTextAreaElement>("input:not([type=hidden]), textarea");
    // The starting length lives in the DOM (an uncontrolled defaultValue).
    if (node) setTyped(node.value.length);
  }, [maxLength, count]);

  const over = maxLength !== undefined && length > maxLength;
  const invalid = Boolean(error) || over;
  // A confirmation never shows over a red ring: past the soft limit the hint comes back instead.
  const ok = success && !over ? success : undefined;
  const tone: Tone | null = error ? "error" : warning ? "warning" : ok ? "success" : hint ? "hint" : null;
  const text = error || warning || ok || hint;
  const reserved = reserve ?? !!(hint || error || warning || success || maxLength !== undefined || required);
  const messageId = tone ? `${controlId}-message` : undefined;
  const countId = maxLength !== undefined ? `${controlId}-count` : undefined;

  const control: FormFieldControlProps = {
    id: controlId,
    "aria-describedby": [messageId, countId].filter(Boolean).join(" ") || undefined,
    "aria-invalid": invalid ? true : undefined,
    "aria-required": required ? true : undefined,
    disabled: disabled || undefined,
  };

  // A control that forwards only its id still gets the wiring: the aria attributes are mirrored onto the element that
  // carries the control id. For native controls they already match, so nothing changes.
  const mirrored = useRef({ invalid: false, required: false });
  useLayoutEffect(() => {
    const node = Array.from(controlRef.current?.querySelectorAll<HTMLElement>("[id]") ?? []).find((el) => el.id === controlId);
    if (!node) return;
    const ours = [`${controlId}-message`, `${controlId}-count`];
    const kept = (node.getAttribute("aria-describedby") ?? "").split(/\s+/).filter((t) => t && !ours.includes(t));
    const describedBy = [...kept, messageId, countId].filter(Boolean).join(" ");
    if (describedBy) node.setAttribute("aria-describedby", describedBy);
    else node.removeAttribute("aria-describedby");
    // Only attributes this field added are taken away again; ones the control set itself stay.
    const mirror = (attr: "aria-invalid" | "aria-required", key: "invalid" | "required", on: boolean | undefined) => {
      if (on) {
        if (node.getAttribute(attr) !== "true") {
          node.setAttribute(attr, "true");
          mirrored.current[key] = true;
        }
      } else if (mirrored.current[key]) {
        node.removeAttribute(attr);
        mirrored.current[key] = false;
      }
    };
    mirror("aria-invalid", "invalid", invalid);
    mirror("aria-required", "required", required);
  });

  let rendered: ReactNode;
  if (typeof children === "function") rendered = children(control);
  else if (isValidElement<Record<string, unknown>>(child)) {
    const own = child.props;
    rendered = cloneElement(child, {
      id: controlId,
      "aria-describedby": [own["aria-describedby"], control["aria-describedby"]].filter(Boolean).join(" ") || undefined,
      "aria-invalid": control["aria-invalid"] ?? own["aria-invalid"],
      "aria-required": control["aria-required"] ?? own["aria-required"],
      disabled: disabled ?? own.disabled,
    });
  } else rendered = children;

  return (
    <FieldContext.Provider value={control}>
      <div {...rest} data-slot="form-field" data-invalid={invalid || undefined} data-disabled={disabled || undefined} className={cn("grid min-w-0 content-start", className)}>
        <MotionStyle />
        <div className="mb-1.5 flex items-baseline gap-1.5">
          {/* id `<control id>-label`, for a custom control that is not labelable (a radiogroup) to point aria-labelledby at. */}
          <label id={`${controlId}-label`} htmlFor={controlId} className={cn("text-[13px] font-medium", disabled && "text-muted-foreground")}>
            {label}
            {required && (
              <span aria-hidden="true" className="ml-0.5 text-red-600 dark:text-red-400">
                *
              </span>
            )}
          </label>
          {optional && !required && <span className="text-[12px] text-muted-foreground">{optional === true ? "Optional" : optional}</span>}
        </div>
        <div
          ref={controlRef}
          className="grid min-w-0"
          onInput={
            maxLength !== undefined && count === undefined
              ? (e) => {
                  const t = e.target as HTMLInputElement;
                  if (typeof t.value === "string") setTyped(t.value.length);
                }
              : undefined
          }
        >
          {rendered}
        </div>
        {(reserved || tone) && (
          <div className="flex items-start gap-3 pt-1.5 text-[12px] leading-[18px]">
            <MessageLine id={messageId} tone={tone} text={text} />
            {maxLength !== undefined && countId && <Counter id={countId} length={length} max={maxLength} />}
          </div>
        )}
      </div>
    </FieldContext.Provider>
  );
}

const TONE: Record<Tone, string> = {
  hint: "text-muted-foreground",
  error: "text-red-600 dark:text-red-400",
  success: "text-emerald-700 dark:text-emerald-400",
  warning: "text-amber-700 dark:text-amber-400",
};

/**
 * One reserved line under the control. A new message replaces the old one in place (the old one fades out on top of
 * it), so the form below never moves for a one-line message; a message that wraps grows the line on the glide curve.
 */
function MessageLine({ id, tone, text }: { id?: string; tone: Tone | null; text: ReactNode }) {
  const slot = useRef<HTMLDivElement>(null);
  const stack = useRef<HTMLDivElement>(null);
  // A new key per message, so a changed error replaces the old one instead of editing it in place.
  const items = tone ? [{ key: `${tone}:${typeof text === "string" ? text : ""}`, tone, text }] : [];
  const rows = useMotionList(items, (m) => m.key);

  useEffect(() => {
    const outer = slot.current;
    const inner = stack.current;
    if (!outer || !inner || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      outer.style.height = `${Math.max(18, inner.offsetHeight)}px`;
    });
    ro.observe(inner);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={slot} className="min-h-[18px] min-w-0 flex-1 overflow-hidden transition-[height] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none">
      <div ref={stack} className="grid" aria-live="polite">
        {rows.map((r) => (
          <p
            key={r.key}
            id={r.exiting ? undefined : id}
            aria-hidden={r.exiting || undefined}
            data-entering={r.entering || undefined}
            className={cn(
              "m-0 flex min-w-0 items-start gap-1.5 [grid-area:1/1]",
              TONE[r.item.tone],
              r.entering && "motion-safe:animate-[su-form-field-in_var(--su-dur)_var(--su-ease-out)_backwards]",
              r.exiting && "pointer-events-none opacity-0 transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
            )}
          >
            {r.item.tone === "error" || r.item.tone === "warning" ? <Alert /> : r.item.tone === "success" ? <Check /> : null}
            <span className="min-w-0 [overflow-wrap:anywhere]">{r.item.text}</span>
          </p>
        ))}
      </div>
    </div>
  );
}

/** "12/80" with digits that roll up as the count grows and down as it shrinks, in a box sized for the longest count. */
function Counter({ id, length, max }: { id: string; length: number; max: number }) {
  const near = length >= max * 0.9;
  const remaining = max - length;
  // Spoken only near the limit, so every keystroke is not announced.
  const spoken = remaining < 0 ? `${-remaining} characters over the limit` : `${remaining} characters left`;
  return (
    <span className={cn("inline-flex flex-none items-baseline tabular-nums transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", length > max ? "text-red-600 dark:text-red-400" : near ? "text-foreground" : "text-muted-foreground")}>
      <span id={id} className="sr-only">{`${length} of ${max} characters`}</span>
      <span className="sr-only" aria-live="polite">
        {near ? spoken : ""}
      </span>
      <span aria-hidden="true" className="inline-flex justify-end" style={{ minWidth: `${String(max).length}ch` }}>
        <Odometer value={length} ms={MOTION.slow} />
      </span>
      <span aria-hidden="true" className="text-muted-foreground">
        /{max}
      </span>
    </span>
  );
}

export default FormField;
