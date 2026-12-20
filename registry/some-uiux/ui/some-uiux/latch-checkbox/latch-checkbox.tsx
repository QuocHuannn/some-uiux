"use client";
/* Adapted from hiteshbandhu/bevel (MIT, © 2026 the Bevel authors) packages/ui/src/components/latch-checkbox.tsx and
   packages/ui/src/styles/latch-checkbox.css @dc3ffb7. */

/**
 * LatchCheckbox: a checkbox as a latching push-key in a recessed collar. Press it and it sinks past the catch, then
 * stays down with its mark lit; press again and it dips once more and springs back up. Mixed holds the key half way
 * with a dash. Underneath is a native <input type="checkbox">, so forms, labels, Space and screen readers work as
 * they do for any checkbox.
 */

import { useEffect, useId, useLayoutEffect, useRef, useState, type ChangeEvent, type InputHTMLAttributes, type ReactNode, type Ref } from "react";
import { cn } from "@/lib/some-uiux/utils";

export type LatchCheckboxSize = "sm" | "md";

export interface LatchCheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size" | "checked" | "defaultChecked"> {
  checked?: boolean;
  defaultChecked?: boolean;
  /** Called with the new state on every press, after the native change event. */
  onCheckedChange?: (checked: boolean) => void;
  /** Partly checked (some of a group): the key sits half way with a dash and screen readers hear "mixed". */
  indeterminate?: boolean;
  label?: ReactNode;
  /** A line under the label, announced with it. */
  description?: ReactNode;
  /** 18 or 22px collar. Default "md". */
  size?: LatchCheckboxSize;
  ref?: Ref<HTMLInputElement>;
}

const SIZE: Record<LatchCheckboxSize, { collar: string; cap: string; glyph: string; text: string; desc: string; line: string }> = {
  sm: { collar: "size-[18px] rounded-[4px] p-[2px]", cap: "rounded-[2px]", glyph: "size-2.5", text: "text-[12.5px] gap-x-2", desc: "text-[12px]", line: "leading-[18px]" },
  md: { collar: "size-[22px] rounded-[5px] p-[3px]", cap: "rounded-[3px]", glyph: "size-3", text: "text-[13.5px] gap-x-2.5", desc: "text-[12.5px]", line: "leading-[22px]" },
};

export function LatchCheckbox({
  checked,
  defaultChecked = false,
  onCheckedChange,
  onChange,
  indeterminate = false,
  label,
  description,
  size = "md",
  disabled,
  id: idProp,
  className,
  ref,
  "aria-describedby": describedBy,
  ...rest
}: LatchCheckboxProps) {
  const [own, setOwn] = useState(defaultChecked);
  const on = checked ?? own;
  const auto = useId();
  const id = idProp ?? auto;
  const descId = `${id}-desc`;
  const input = useRef<HTMLInputElement | null>(null);
  const s = SIZE[size];

  // `indeterminate` is a DOM property, not an attribute.
  useLayoutEffect(() => {
    if (input.current) input.current.indeterminate = indeterminate;
  }, [indeterminate, on]);

  // A form reset: the browser puts the box back to its default after this event without telling React, so the key
  // follows defaultChecked and the box is lined up with the key again afterwards (a controlled app may keep its value).
  const latest = useRef({ on, defaultChecked, controlled: checked !== undefined, onCheckedChange });
  useEffect(() => {
    latest.current = { on, defaultChecked, controlled: checked !== undefined, onCheckedChange };
  });
  useEffect(() => {
    const form = input.current?.form;
    if (!form) return;
    const onReset = () => {
      const l = latest.current;
      if (l.on !== l.defaultChecked) {
        if (!l.controlled) setOwn(l.defaultChecked);
        l.onCheckedChange?.(l.defaultChecked);
      }
      setTimeout(() => {
        if (input.current) input.current.checked = latest.current.on;
      });
    };
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, [rest.form]);

  const state = indeterminate ? "mixed" : on ? "on" : "off";
  const describe = [description ? descId : null, describedBy].filter(Boolean).join(" ") || undefined;

  const key = (
    <span
      data-su-latch-checkbox=""
      data-state={state}
      className={cn(
        "group/latch relative inline-grid shrink-0",
        "bg-[oklch(0.84_0.004_260)] dark:bg-[oklch(0.15_0.005_260)]",
        "shadow-[inset_0_1px_2px_rgb(0_0_0/0.32),0_0_0_1px_color-mix(in_srgb,var(--foreground)_28%,transparent),0_1px_0_rgb(255_255_255/0.6)] dark:shadow-[inset_0_1px_2px_rgb(0_0_0/0.8),0_0_0_1px_color-mix(in_srgb,var(--foreground)_30%,transparent)]",
        "has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring has-[input:focus-visible]:outline-solid",
        disabled && "opacity-55",
        s.collar,
      )}
    >
      <input
        {...rest}
        ref={(el) => {
          input.current = el;
          if (typeof ref === "function") ref(el);
          else if (ref) ref.current = el;
        }}
        id={id}
        type="checkbox"
        checked={on}
        disabled={disabled}
        aria-describedby={describe}
        onChange={(e: ChangeEvent<HTMLInputElement>) => {
          onChange?.(e);
          if (checked === undefined) setOwn(e.target.checked);
          onCheckedChange?.(e.target.checked);
        }}
        className={cn(
          "peer absolute inset-0 z-10 m-0 size-full cursor-pointer appearance-none rounded-[inherit] opacity-0",
          // High contrast themes drop the key's paint: show the native box there instead, which the system draws.
          "forced-colors:appearance-auto forced-colors:opacity-100",
          disabled && "cursor-not-allowed",
        )}
      />
      {/* The key: up when off; past the catch while pressed; latched a little lower when on; half way when mixed. */}
      <span
        aria-hidden
        className={cn(
          "grid size-full place-items-center forced-colors:invisible",
          "bg-[linear-gradient(to_bottom,oklch(0.995_0.004_90),oklch(0.93_0.008_90))] dark:bg-[linear-gradient(to_bottom,oklch(0.44_0.006_260),oklch(0.36_0.006_260))]",
          "shadow-[inset_0_1px_0_rgb(255_255_255/0.9),inset_0_-1.5px_0_oklch(0.76_0.008_90),0_1px_1.5px_rgb(0_0_0/0.35)] dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.18),inset_0_-1.5px_0_oklch(0.24_0.006_260),0_1px_1.5px_rgb(0_0_0/0.6)]",
          "transition-[translate,box-shadow] duration-(--su-dur-slow) ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none",
          "group-data-[state=on]/latch:translate-y-[1.5px] group-data-[state=on]/latch:shadow-[inset_0_1px_0_rgb(255_255_255/0.6),inset_0_-0.5px_0_oklch(0.76_0.008_90),0_0.5px_0.5px_rgb(0_0_0/0.3)] group-data-[state=on]/latch:duration-(--su-dur-fast) group-data-[state=on]/latch:ease-(--su-ease-out)",
          "group-data-[state=mixed]/latch:translate-y-[0.75px] group-data-[state=mixed]/latch:duration-(--su-dur-fast) group-data-[state=mixed]/latch:ease-(--su-ease-out)",
          "peer-active:translate-y-[2.5px] peer-active:shadow-[inset_0_1px_1px_rgb(0_0_0/0.15)] peer-active:duration-75 peer-active:ease-(--su-ease-out) peer-disabled:peer-active:translate-y-0",
          s.cap,
        )}
      >
        <svg
          viewBox="0 0 12 12"
          fill="none"
          className={cn(
            "text-[oklch(0.58_0.16_55)] drop-shadow-[0_0_2px_oklch(0.8_0.16_70/0.7)] dark:text-[oklch(0.84_0.16_75)]",
            "opacity-0 transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) group-data-[state=mixed]/latch:opacity-100 group-data-[state=on]/latch:opacity-100 motion-reduce:transition-none",
            s.glyph,
          )}
        >
          {state === "mixed" ? (
            <path d="M3 6h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          ) : (
            <path d="M2.5 6.25 5 8.75l4.5-5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          )}
        </svg>
      </span>
    </span>
  );

  if (!label && !description) return <span className={cn("inline-flex", className)}>{key}</span>;
  return (
    <div className={cn("grid grid-cols-[auto_minmax(0,1fr)] items-start", s.text, className)}>
      {key}
      <label htmlFor={id} className={cn("col-start-2 font-medium", s.line, disabled ? "cursor-not-allowed text-muted-foreground" : "cursor-pointer")}>
        {label}
      </label>
      {description && (
        <p id={descId} className={cn("col-start-2 text-muted-foreground", s.desc)}>
          {description}
        </p>
      )}
    </div>
  );
}
