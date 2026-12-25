"use client";
/** @registry name="number-field" type="ui" title="Number Field" description="A spinbutton for numbers: steppers with press-and-hold repeat, arrow, Page, Home and End keys, min, max and step, and locale formatting for currency, units and percent." */
// Adapted from keenthemes/reui (MIT, © 2025 Keenthemes Inc) registry-reui/bases/radix/reui/number-field.tsx @067aa0d.

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type FocusEvent,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
} from "react";
import { cn } from "@/lib/some-uiux/utils";
import { SURFACE } from "../field-class";
import { clamp, formatNumber, localDigits, parseNumber, roundToFormat, snapToStep, stepFrom } from "./number-field-utils";

export { clamp, decimals, formatNumber, localDigits, parseNumber, roundToFormat, separators, snapToStep, stepFrom } from "./number-field-utils";

export type NumberFieldSize = "sm" | "md" | "lg";
export type NumberFieldStepper = "split" | "stacked" | "none";

export interface NumberFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "defaultValue" | "onChange" | "size" | "type" | "min" | "max" | "step" | "prefix"> {
  /** The number (controlled). null is an empty field. */
  value?: number | null;
  defaultValue?: number | null;
  /** Called when the value settles: a step, Enter, or leaving the field. Not on every keystroke. */
  onValueChange?: (value: number | null) => void;
  min?: number;
  max?: number;
  /** Arrow keys and the buttons move by this. Default 1. */
  step?: number;
  /** PageUp / PageDown move by this. Default 10 × step. */
  largeStep?: number;
  /** How the value reads: currency, unit, percent, fraction digits. Typed text is parsed with the same rules. */
  formatOptions?: Intl.NumberFormatOptions;
  /** BCP 47 locale for separators and symbols. Default: the browser's. */
  locale?: string;
  /** 28, 32 or 36px high, like Input (taller on touch screens). */
  size?: NumberFieldSize;
  /** "split": − value +. "stacked": up and down arrows on the right. "none": keyboard only. */
  stepper?: NumberFieldStepper;
  invalid?: boolean;
  /** Muted text before the value, inside the field. */
  prefix?: ReactNode;
  /** Muted text after the value, inside the field. */
  suffix?: ReactNode;
  /** Let the mouse wheel step the value while the field has focus. Default false. */
  wheel?: boolean;
  /** Names of the two buttons for screen readers. */
  incrementLabel?: string;
  decrementLabel?: string;
  /** Classes for the outer frame. */
  className?: string;
  ref?: Ref<HTMLInputElement>;
}

const SIZE: Record<NumberFieldSize, { frame: string; button: string; pad: string; split: string }> = {
  sm: { frame: "h-7 rounded-[min(8px,calc(var(--radius,1rem)*99))] text-[12.5px] pointer-coarse:h-9", button: "[&_svg]:size-3.5", pad: "px-2.5", split: "w-7 pointer-coarse:w-9" },
  md: { frame: "h-8 rounded-[min(9px,calc(var(--radius,1rem)*99))] text-[13.5px] pointer-coarse:h-10", button: "[&_svg]:size-4", pad: "px-3", split: "w-8 pointer-coarse:w-10" },
  lg: { frame: "h-9 rounded-[min(10px,calc(var(--radius,1rem)*99))] text-sm pointer-coarse:h-11", button: "[&_svg]:size-[17px]", pad: "px-3.5", split: "w-9 pointer-coarse:w-11" },
};

const frameClass = cn(
  "relative flex w-full min-w-0 items-stretch",
  SURFACE,
  "has-[input:focus-visible]:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_22%,transparent)]",
  "has-[input[aria-invalid=true]]:shadow-[0_0_0_1px_rgb(239_68_68/0.6),0_0_0_4px_rgb(239_68_68/0.12)]",
  "has-[input[aria-invalid=true]:focus-visible]:shadow-[0_0_0_1.5px_rgb(239_68_68/0.95),0_0_0_4px_rgb(239_68_68/0.3)]",
);

const HAIR = "border-[color-mix(in_srgb,var(--foreground)_12%,transparent)]";

const buttonClass = cn(
  "grid flex-none cursor-pointer place-items-center text-muted-foreground outline-none select-none",
  "transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
  "hover:bg-foreground/[0.05] hover:text-foreground active:bg-foreground/[0.08]",
  "disabled:cursor-not-allowed disabled:text-muted-foreground/50 disabled:hover:bg-transparent",
);

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Minus = () => (
  <svg {...S}>
    <path d="M3.5 8h9" />
  </svg>
);
const Plus = () => (
  <svg {...S}>
    <path d="M3.5 8h9M8 3.5v9" />
  </svg>
);
const Up = () => (
  <svg {...S} className="size-3!">
    <path d="m4.5 10 3.5-3.5 3.5 3.5" />
  </svg>
);
const Down = () => (
  <svg {...S} className="size-3!">
    <path d="m4.5 6 3.5 3.5 3.5-3.5" />
  </svg>
);

const noSubscribe = () => () => {};
const browserLocale = () => new Intl.NumberFormat().resolvedOptions().locale;
const serverLocale = () => "en-US";

/**
 * Intl throws when maximumFractionDigits is below the style's default minimum (2 for most currencies), so
 * `{ style: "currency", maximumFractionDigits: 0 }` would crash. Lower the minimum to match instead.
 */
function withFractionRange(o: Intl.NumberFormatOptions, locale: string): Intl.NumberFormatOptions {
  if (o.maximumFractionDigits === undefined || o.minimumFractionDigits !== undefined) return o;
  const dflt = new Intl.NumberFormat(locale, { ...o, maximumFractionDigits: undefined }).resolvedOptions().minimumFractionDigits ?? 0;
  return dflt > o.maximumFractionDigits ? { ...o, minimumFractionDigits: o.maximumFractionDigits } : o;
}

const HOLD_DELAY = 400;
const HOLD_EVERY = 60;

/**
 * A number input with the WAI-ARIA spinbutton keyboard model: Up/Down step, PageUp/PageDown take a large step,
 * Home/End jump to min/max. Typing is free; the text is parsed in the field's locale when you press Enter or leave,
 * clamped to min/max and shown formatted. Escape undoes typing that was not committed. The buttons repeat while held.
 */
export function NumberField({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  min,
  max,
  step = 1,
  largeStep,
  formatOptions,
  locale: localeProp,
  size = "md",
  stepper = "split",
  invalid,
  prefix,
  suffix,
  wheel = false,
  incrementLabel = "Increase",
  decrementLabel = "Decrease",
  disabled,
  readOnly,
  name,
  id,
  className,
  ref,
  onKeyDown,
  onBlur,
  onFocus,
  placeholder,
  ...rest
}: NumberFieldProps) {
  // The server cannot know the reader's locale: it renders en-US, and the browser's locale takes over after hydration.
  const detected = useSyncExternalStore(noSubscribe, browserLocale, serverLocale);
  const locale = localeProp ?? detected;
  const opts = useMemo(() => withFractionRange(formatOptions ?? {}, locale), [formatOptions, locale]);
  const [own, setOwn] = useState<number | null>(defaultValue);
  const value = valueProp !== undefined ? valueProp : own;
  const [draft, setDraft] = useState<string | null>(null);

  const base = useId();
  const inputId = id ?? `${base}-input`;
  const input = useRef<HTMLInputElement | null>(null);
  const latest = useRef({ value, draft });
  latest.current = { value, draft };

  const big = largeStep ?? step * 10;
  const lo = min ?? -Infinity;
  const hi = max ?? Infinity;
  const canEdit = !disabled && !readOnly;

  // Characters a person may type: digits, signs and whatever the format prints (separators, symbol, unit, %).
  const allowed = useMemo(() => {
    const chars = new Set(`0123456789-+()\u2212 ${localDigits(locale)}\uff10\uff11\uff12\uff13\uff14\uff15\uff16\uff17\uff18\uff19`.split(""));
    for (const ch of new Intl.NumberFormat(locale, { ...opts, useGrouping: true }).format(-12345.678)) chars.add(ch);
    for (const ch of new Intl.NumberFormat(locale, { ...opts, minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(1.5)) chars.add(ch);
    return chars;
  }, [locale, opts]);
  const fractions = useMemo(() => (new Intl.NumberFormat(locale, opts).resolvedOptions().maximumFractionDigits ?? 0) > 0 || opts.style === "percent", [locale, opts]);

  const setValue = useCallback(
    (next: number | null) => {
      const settled = next === null ? null : roundToFormat(clamp(next, lo, hi), locale, opts);
      setDraft(null);
      if (settled === latest.current.value) return settled;
      latest.current.value = settled;
      if (valueProp === undefined) setOwn(settled);
      onValueChange?.(settled);
      return settled;
    },
    [hi, lo, locale, opts, onValueChange, valueProp],
  );

  /** Parses typed text into the value; text with no number in it is dropped and the last value shows again. */
  const commitDraft = useCallback(() => {
    const { draft: d, value: v } = latest.current;
    if (d === null) return v;
    const parsed = parseNumber(d, locale, opts);
    if (parsed !== null && Number.isNaN(parsed)) {
      setDraft(null);
      return v;
    }
    return setValue(parsed);
  }, [locale, opts, setValue]);

  /** One step, or with `large` one large step (then back onto the step grid): 4 + PageUp with step 1 is 14. */
  const stepBy = useCallback(
    (dir: 1 | -1, large = false) => {
      if (!canEdit) return null;
      const cur = commitDraft();
      if (cur === null) return setValue(clamp(0, lo, hi));
      return setValue(large ? snapToStep(cur + dir * big, step, min ?? 0) : stepFrom(cur, dir, step, min ?? 0));
    },
    [big, canEdit, commitDraft, hi, lo, min, setValue, step],
  );

  /* ── Press and hold ── */
  const hold = useRef<{ timer: number; dir: 1 | -1 } | null>(null);
  /** Ends a hold: timers and the window listeners that watch for the release, also on unmount mid-hold. */
  const stopHold = useCallback(function stop() {
    const h = hold.current;
    if (!h) return;
    window.clearTimeout(h.timer);
    window.clearInterval(h.timer);
    window.removeEventListener("pointerup", stop);
    window.removeEventListener("pointercancel", stop);
    window.removeEventListener("blur", stop);
    hold.current = null;
  }, []);
  useEffect(() => stopHold, [stopHold]);

  const startHold = (e: PointerEvent<HTMLButtonElement>, dir: 1 | -1) => {
    if (e.button !== 0 || !canEdit) return;
    // Keep focus (and the caret) in the input; a touch does not focus it, so no on-screen keyboard pops up.
    e.preventDefault();
    if (e.pointerType === "mouse" && document.activeElement !== input.current) input.current?.focus({ preventScroll: true });
    stopHold();
    const atEnd = () => {
      const v = latest.current.value;
      return v !== null && (dir > 0 ? v >= hi : v <= lo);
    };
    stepBy(dir);
    if (atEnd()) return;
    const h = { dir, timer: 0 };
    hold.current = h;
    h.timer = window.setTimeout(() => {
      if (hold.current !== h) return;
      h.timer = window.setInterval(() => {
        stepBy(dir);
        if (atEnd()) stopHold();
      }, HOLD_EVERY);
    }, HOLD_DELAY);
    window.addEventListener("pointerup", stopHold);
    window.addEventListener("pointercancel", stopHold);
    window.addEventListener("blur", stopHold);
  };

  /* ── Wheel, only while focused, so a page scroll never changes a value by accident ── */
  const wheelStep = useRef(stepBy);
  wheelStep.current = stepBy;
  useEffect(() => {
    const el = input.current;
    if (!wheel || !el) return;
    const onWheel = (e: WheelEvent) => {
      if (document.activeElement !== el || e.deltaY === 0 || e.ctrlKey) return;
      e.preventDefault();
      wheelStep.current(e.deltaY < 0 ? 1 : -1);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [wheel]);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey) return;
    let handled = true;
    switch (e.key) {
      case "ArrowUp":
        stepBy(1);
        break;
      case "ArrowDown":
        stepBy(-1);
        break;
      case "PageUp":
        stepBy(1, true);
        break;
      case "PageDown":
        stepBy(-1, true);
        break;
      case "Home":
        if (min !== undefined && canEdit) setValue(min);
        else handled = false;
        break;
      case "End":
        if (max !== undefined && canEdit) setValue(max);
        else handled = false;
        break;
      case "Enter":
        commitDraft();
        handled = false;
        break;
      case "Escape":
        if (latest.current.draft !== null) setDraft(null);
        else handled = false;
        break;
      default:
        handled = false;
    }
    if (handled) e.preventDefault();
  };

  const text = draft ?? formatNumber(value, locale, opts);
  const valueText = value === null ? "Empty" : formatNumber(value, locale, opts);
  const s = SIZE[size];
  const decDisabled = !canEdit || (value !== null && value <= lo);
  const incDisabled = !canEdit || (value !== null && value >= hi);

  const field = (
    <input
      ref={(el) => {
        input.current = el;
        if (typeof ref === "function") ref(el);
        else if (ref) (ref as { current: HTMLInputElement | null }).current = el;
      }}
      id={inputId}
      type="text"
      role="spinbutton"
      inputMode={lo < 0 ? "text" : fractions ? "decimal" : "numeric"}
      autoComplete="off"
      autoCorrect="off"
      spellCheck={false}
      aria-valuenow={value ?? undefined}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuetext={valueText}
      aria-invalid={invalid || undefined}
      aria-readonly={readOnly || undefined}
      disabled={disabled}
      readOnly={readOnly}
      placeholder={placeholder}
      value={text}
      onChange={(e) => {
        const next = e.target.value;
        for (const ch of next) if (!allowed.has(ch)) return;
        setDraft(next);
      }}
      onKeyDown={handleKeyDown}
      onFocus={onFocus}
      onBlur={(e: FocusEvent<HTMLInputElement>) => {
        commitDraft();
        onBlur?.(e);
      }}
      className={cn(
        "h-full w-full min-w-0 flex-1 bg-transparent tabular-nums outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed",
        stepper === "split" && !prefix && !suffix ? "text-center" : "text-left",
      )}
      {...rest}
    />
  );

  const affix = (node: ReactNode) => <span className="flex flex-none items-center select-none whitespace-nowrap text-muted-foreground">{node}</span>;

  const button = (dir: 1 | -1, cls: string, icon: ReactNode) => (
    <button
      type="button"
      tabIndex={-1}
      aria-label={dir > 0 ? incrementLabel : decrementLabel}
      aria-controls={inputId}
      disabled={dir > 0 ? incDisabled : decDisabled}
      onPointerDown={(e) => startHold(e, dir)}
      // Keyboard and screen-reader activation (detail 0); pointer presses are handled on pointerdown.
      onClick={(e) => {
        if (e.detail === 0) stepBy(dir);
      }}
      onContextMenu={(e) => e.preventDefault()}
      className={cn(buttonClass, s.button, cls)}
    >
      {icon}
    </button>
  );

  return (
    <span
      data-slot="number-field"
      className={cn(frameClass, s.frame, "cursor-text", disabled && "cursor-not-allowed opacity-50", className)}
      onMouseDown={(e) => {
        const t = e.target as HTMLElement;
        if (t === input.current || t.closest("button")) return;
        e.preventDefault();
        input.current?.focus();
      }}
    >
      {stepper === "split" && button(-1, cn("rounded-l-[inherit] border-r", HAIR, s.split), <Minus />)}
      <span className={cn("flex min-w-0 flex-1 items-center gap-1.5", stepper === "split" ? "px-2" : s.pad)}>
        {prefix && affix(prefix)}
        {field}
        {suffix && affix(suffix)}
      </span>
      {stepper === "split" && button(1, cn("rounded-r-[inherit] border-l", HAIR, s.split), <Plus />)}
      {stepper === "stacked" && (
        <span className={cn("flex w-6 flex-none flex-col border-l pointer-coarse:w-8", HAIR)}>
          {button(1, "flex-1 rounded-tr-[inherit]", <Up />)}
          <span aria-hidden="true" className={cn("border-t", HAIR)} />
          {button(-1, "flex-1 rounded-br-[inherit]", <Down />)}
        </span>
      )}
      {name && <input type="hidden" name={name} value={value ?? ""} disabled={disabled} />}
    </span>
  );
}
