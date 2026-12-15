"use client";
/**
 * Quantity Morph. Collapsed, this is a pill reading "Add +". The first tap opens a − count + stepper in the same pill,
 * and the + is one element pinned to the trailing edge in both states, so repeat taps never chase a moving target.
 * Counts roll on odometer digits; at the lowest count − is drawn as a bin; going below it collapses the pill again;
 * a tap that would pass a limit is declined: the digits lean toward that end and a small note explains why.
 */

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MotionStyle, Odometer, createSpring, prefersReducedMotion, SPRING, type SpringConfig, type SpringHandle } from "@/lib/some-uiux/motion";
import { SURFACE } from "../field-class";

export type QuantityMorphSize = "sm" | "md";
export type QuantityRefusal = "min" | "max";

export interface QuantityMorphProps {
  /** Quantity, controlled. 0 shows the Add button. */
  value?: number;
  /** Quantity at first render when uncontrolled. */
  defaultValue?: number;
  /** Every new quantity, 0 included when the item is removed. */
  onValueChange?: (value: number) => void;
  /** Lowest count once added (default 1). The first tap lands here, and going lower takes the item out. */
  min?: number;
  /** Largest quantity. The value slot reserves room for its digits, so the pill never resizes while counting. */
  max?: number;
  /** Size of one change. Page Up / Page Down change the count by five of these. */
  step?: number;
  /** Whether a decrease at the minimum removes the item. When false it is refused instead. */
  removable?: boolean;
  /** Product name, used in accessible names ("Add Miso eggplant") and announcements. */
  name: string;
  /** Text on the collapsed button. */
  addLabel?: string;
  /** Text of the floating note (also read out) for a declined tap, given which end was hit and its value. */
  limitMessage?: (reason: QuantityRefusal, limit: number) => string;
  /** Fires on each declined tap or key, e.g. to track how often people hit the stock ceiling. */
  onRefuse?: (reason: QuantityRefusal) => void;
  /** 32px for dense lists or 36px; 36px and 44px on touch screens. */
  size?: QuantityMorphSize;
  /** Turns every control off, for example while the cart saves. */
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

const SIZE: Record<QuantityMorphSize, { pill: string; cell: string; text: string; icon: string; label: string }> = {
  sm: { pill: "h-8 pointer-coarse:h-9", cell: "w-8 pointer-coarse:w-9", text: "text-[13px]", icon: "[&_svg]:size-3.5", label: "pl-3" },
  md: { pill: "h-9 pointer-coarse:h-11", cell: "w-9 pointer-coarse:w-11", text: "text-[13.5px]", icon: "[&_svg]:size-4", label: "pl-3.5" },
};

// Opening carries a little overshoot (the pill arrives), closing is near critical (it tucks away).
const OPEN_SPRING: SpringConfig = { stiffness: 420, damping: 27 };
const CLOSE_SPRING: SpringConfig = SPRING.glide;
// A refusal: an impulse on a stiff spring, so the digits lean toward the wall and settle within a quarter second.
const LEAN_SPRING: SpringConfig = { stiffness: 900, damping: 24 };
const NOTE_MS = 1800;
// After a tap removes the item the Add pill sits under the same finger: taps this soon after are the tail of a burst.
const READD_GUARD_MS = 450;

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const PlusIcon = () => (
  <svg {...S}>
    <path d="M3.5 8h9M8 3.5v9" />
  </svg>
);
const MinusIcon = () => (
  <svg {...S}>
    <path d="M3.5 8h9" />
  </svg>
);
const TrashIcon = () => (
  <svg {...S}>
    <path d="M3 4.5h10M6.5 4.5V3.25h3V4.5M4.6 4.5l.45 8.15a.9.9 0 0 0 .9.85h4.1a.9.9 0 0 0 .9-.85l.45-8.15M7 7.25v3.5M9 7.25v3.5" />
  </svg>
);

const defaultMessage = (reason: QuantityRefusal, limit: number) => (reason === "max" ? `Limit ${limit} per order` : `Minimum ${limit}`);

// The soft disc a press lands on inside a cell, instead of scaling the whole pill.
const cellClass = cn(
  "relative grid h-full flex-none cursor-pointer place-items-center text-muted-foreground outline-none select-none",
  "transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
  "after:pointer-events-none after:absolute after:inset-1 after:rounded-full after:bg-foreground/0 after:transition-[background-color,scale] after:duration-(--su-dur-fast) after:content-['']",
  "hover:text-foreground hover:after:bg-foreground/[0.05] active:after:scale-90 active:after:bg-foreground/[0.1] motion-reduce:after:transition-none motion-reduce:active:after:scale-100",
  // Disabled stays focusable (aria-disabled), so focus that follows the control never lands on a dead button.
  "group-data-disabled/q:cursor-not-allowed group-data-disabled/q:text-muted-foreground/60 group-data-disabled/q:hover:after:bg-transparent group-data-disabled/q:active:after:bg-transparent",
);

export function QuantityMorph({
  value,
  defaultValue = 0,
  onValueChange,
  min: minProp = 1,
  max: maxProp = 10,
  step = 1,
  removable = true,
  name,
  addLabel = "Add",
  limitMessage = defaultMessage,
  onRefuse,
  size = "md",
  disabled = false,
  className,
  style,
}: QuantityMorphProps) {
  const min = Math.max(1, minProp);
  const max = Math.max(min, maxProp);
  const [inner, setInner] = useState(defaultValue);
  const q = value ?? inner;
  const open = q > 0;
  // While folding closed the stepper still shows the last quantity, not 0.
  const [lastShown, setLastShown] = useState(q > 0 ? q : min);
  if (q > 0 && q !== lastShown) setLastShown(q);
  const shown = q > 0 ? q : lastShown;
  const atMin = shown <= min;
  const atMax = shown >= max;

  const [note, setNote] = useState<{ text: string; n: number } | null>(null);
  const [said, setSaid] = useState<{ text: string; n: number }>({ text: "", n: 0 });
  const root = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLDivElement>(null);
  const addFace = useRef<HTMLSpanElement>(null);
  const stepFace = useRef<HTMLDivElement>(null);
  const plus = useRef<HTMLButtonElement>(null);
  const spin = useRef<HTMLDivElement>(null);
  const digits = useRef<HTMLSpanElement>(null);
  const widthSpring = useRef<SpringHandle | null>(null);
  const leanSpring = useRef<SpringHandle | null>(null);
  const noteTimer = useRef(0);
  const keyboard = useRef(false);
  const hadFocus = useRef(false);
  const removedAt = useRef(-Infinity);
  const wasOpen = useRef(open);
  const rangeId = useId();

  const announce = (text: string) => setSaid((s) => ({ text, n: s.n + 1 }));

  const commit = (next: number) => {
    if (next === q) return;
    if (next === 0 && !keyboard.current) removedAt.current = performance.now();
    if (value === undefined) setInner(next);
    onValueChange?.(next);
    if (next === 0) announce(`Removed ${name}`);
    else if (q === 0) announce(`Added ${name}, quantity ${next}`);
    else announce(`${name}, quantity ${next}`);
  };

  const refuse = (reason: QuantityRefusal) => {
    const text = limitMessage(reason, reason === "max" ? max : min);
    onRefuse?.(reason);
    setNote((n) => ({ text, n: (n?.n ?? 0) + 1 }));
    announce(text);
    window.clearTimeout(noteTimer.current);
    noteTimer.current = window.setTimeout(() => setNote(null), NOTE_MS);
    if (!prefersReducedMotion()) {
      leanSpring.current ??= createSpring(0, {
        config: LEAN_SPRING,
        onUpdate: (x) => {
          if (digits.current) digits.current.style.transform = x === 0 ? "" : `translateX(${x.toFixed(2)}px) skewX(${(-x * 1.6).toFixed(2)}deg)`;
        },
      });
      leanSpring.current.set(0, { velocity: reason === "max" ? 160 : -160 });
    }
  };

  /** One press or key: `delta` in steps, or a jump to `to`. */
  const change = (delta: number, to?: number) => {
    if (disabled) return;
    hadFocus.current = root.current?.contains(document.activeElement) ?? false;
    if (!open) {
      if (!keyboard.current && performance.now() - removedAt.current < READD_GUARD_MS) return;
      if (delta > 0 || to !== undefined) commit(to !== undefined ? Math.min(max, Math.max(min, to)) : min);
      return;
    }
    const target = to ?? q + delta * step;
    if (target > q && q >= max) return refuse("max");
    if (target < q && q <= min) return removable ? commit(0) : refuse("min");
    commit(Math.min(max, Math.max(min, target)));
  };

  const remove = () => {
    if (disabled || !open) return;
    hadFocus.current = root.current?.contains(document.activeElement) ?? false;
    if (removable) commit(0);
    else refuse("min");
  };

  // Width: measured from the two real faces, sprung between them and handed back to auto at rest.
  useLayoutEffect(() => {
    if (wasOpen.current === open) return;
    wasOpen.current = open;
    // Focus follows the control, only when it was already inside: a controlled update never steals it.
    const active = document.activeElement;
    if (hadFocus.current || root.current?.contains(active)) {
      const to = open ? spin.current : plus.current;
      if (to && active !== to) to.focus({ preventScroll: true, focusVisible: keyboard.current } as FocusOptions);
    }
    hadFocus.current = false;
    const el = pill.current;
    const cell = plus.current?.offsetWidth ?? 0;
    const from = (open ? addFace.current : stepFace.current)?.offsetWidth ?? 0;
    const target = (open ? stepFace.current : addFace.current)?.offsetWidth ?? 0;
    if (!el || prefersReducedMotion()) return;
    // A pill caught mid-flight keeps its width and speed; the character switches with the direction.
    const prev = widthSpring.current;
    const start = prev?.running ? prev.value : from + cell;
    const velocity = prev?.running ? prev.velocity : 0;
    prev?.stop();
    const spring = createSpring(start, {
      config: open ? OPEN_SPRING : CLOSE_SPRING,
      onUpdate: (w) => (el.style.width = `${w}px`),
      onRest: () => (el.style.width = ""),
    });
    widthSpring.current = spring;
    el.style.width = `${start}px`;
    spring.set(target + cell, { velocity });
  }, [open]);

  useEffect(
    () => () => {
      window.clearTimeout(noteTimer.current);
      widthSpring.current?.stop();
      leanSpring.current?.stop();
    },
    [],
  );

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, () => void> = {
      ArrowUp: () => change(1),
      ArrowRight: () => change(1),
      ArrowDown: () => change(-1),
      ArrowLeft: () => change(-1),
      PageUp: () => change(5),
      PageDown: () => change(-5),
      Home: () => (q === min ? undefined : change(-1, min)),
      End: () => (disabled ? undefined : q >= max ? refuse("max") : change(1, max)),
      Delete: remove,
      Backspace: remove,
    };
    const run = keys[e.key];
    if (!run) return;
    e.preventDefault();
    run();
  };

  const markKeyboard = (e: KeyboardEvent) => {
    if (!e.metaKey && !e.ctrlKey && !e.altKey) keyboard.current = true;
  };
  // A press on minus or plus keeps focus on the quantity, so arrows keep working after a click and no ring shows.
  const holdFocus = (e: MouseEvent) => {
    if (!open) return;
    e.preventDefault();
    if (document.activeElement !== spin.current) spin.current?.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
  };

  const sz = SIZE[size];
  // At least two digits, so steppers in a list line up whatever each row's limit is.
  const digitsWidth = `${Math.max(2, String(max).length)}ch`;
  const minusLabel = atMin && removable ? `Remove ${name}` : `Decrease ${name}`;

  return (
    <div
      ref={root}
      role="group"
      aria-label={name}
      data-open={open || undefined}
      data-disabled={disabled || undefined}
      onKeyDownCapture={markKeyboard}
      onPointerDownCapture={() => (keyboard.current = false)}
      className={cn("group/q relative inline-flex flex-none justify-end", sz.text, className)}
      style={style}
    >
      <MotionStyle />
      <div
        ref={pill}
        className={cn(
          "relative inline-flex flex-none items-stretch justify-end overflow-clip rounded-full",
          SURFACE,
          sz.pill,
          disabled && "opacity-60",
          !open && !disabled && "hover:bg-muted/60 dark:hover:bg-muted/50",
          "has-[[data-su-q-face=add]:focus-visible]:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_22%,transparent)]",
          "has-[[role=spinbutton]:focus-visible]:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_22%,transparent)]",
        )}
      >
        <div className="relative flex flex-none">
          <span
            ref={addFace}
            aria-hidden="true"
            onClick={() => change(1)}
            className={cn(
              "flex flex-none items-center pr-0.5 font-medium whitespace-nowrap text-foreground select-none",
              !open && !disabled && "cursor-pointer",
              "transition-[opacity,translate,filter] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-[opacity]",
              sz.label,
              open ? "pointer-events-none absolute inset-y-0 right-0 -translate-x-2 opacity-0 blur-[2px] motion-reduce:translate-x-0 motion-reduce:blur-none" : "relative",
            )}
          >
            {addLabel}
          </span>
          <div ref={stepFace} inert={!open} className={cn("flex flex-none items-stretch", open ? "relative" : "pointer-events-none absolute inset-y-0 right-0")}>
            <button
              type="button"
              tabIndex={-1}
              aria-label={minusLabel}
              aria-disabled={disabled || (atMin && !removable) || undefined}
              data-at-min={atMin || undefined}
              onMouseDown={holdFocus}
              onClick={() => change(-1)}
              className={cn(
                cellClass,
                sz.cell,
                sz.icon,
                "transition-[opacity,translate,scale,color] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-[opacity,color]",
                atMin && removable && "text-destructive/85 hover:text-destructive",
                atMin && !removable && "text-muted-foreground/50 hover:text-muted-foreground/50",
                !open && "translate-x-[160%] scale-50 opacity-0 motion-reduce:translate-x-0 motion-reduce:scale-100",
              )}
            >
              <span className="relative grid place-items-center">
                <span className={cn("grid place-items-center transition-[opacity,rotate] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-opacity", atMin && removable ? "-rotate-90 opacity-0" : "opacity-100")}>
                  <MinusIcon />
                </span>
                <span className={cn("absolute inset-0 grid place-items-center transition-[opacity,rotate] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-opacity", atMin && removable ? "opacity-100" : "rotate-90 opacity-0")}>
                  <TrashIcon />
                </span>
              </span>
            </button>
            <div
              ref={spin}
              role="spinbutton"
              tabIndex={open ? 0 : -1}
              aria-label={`Quantity of ${name}`}
              aria-valuenow={shown}
              aria-valuemin={min}
              aria-valuemax={max}
              aria-describedby={rangeId}
              aria-disabled={disabled || undefined}
              onKeyDown={onKeyDown}
              className={cn(
                "grid flex-none cursor-default place-items-center px-0.5 font-medium text-foreground tabular-nums outline-none select-none",
                "transition-[opacity,translate] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-opacity",
                !open && "translate-y-1.5 opacity-0 motion-reduce:translate-y-0",
              )}
              style={{ minWidth: `calc(${digitsWidth} + 0.25rem)` }}
            >
              <span ref={digits} className="inline-flex justify-center will-change-transform">
                <Odometer value={shown} />
              </span>
            </div>
            <span id={rangeId} hidden>
              {removable ? `From ${min} to ${max}. Lowering below ${min} removes it.` : `From ${min} to ${max}.`}
            </span>
          </div>
        </div>
        <button
          ref={plus}
          type="button"
          data-su-q-face={open ? "plus" : "add"}
          tabIndex={open ? -1 : 0}
          aria-label={open ? `Increase ${name}` : `${addLabel} ${name}`}
          aria-disabled={disabled || (open && atMax) || undefined}
          onMouseDown={holdFocus}
          onClick={() => change(1)}
          className={cn(
            cellClass,
            sz.cell,
            sz.icon,
            "text-foreground",
            // Collapsed, the pill itself lights on hover, so the disc stays out of it.
            !open && "after:hidden",
            open && atMax && "text-muted-foreground/60 hover:text-muted-foreground/60",
          )}
        >
          <PlusIcon />
        </button>
      </div>
      {note && (
        <span
          key={note.n}
          aria-hidden="true"
          data-su-m="arrive"
          className="pointer-events-none absolute top-1/2 right-full z-10 mr-2 max-w-[12rem] -translate-y-1/2 truncate rounded-full border border-border bg-popover px-2.5 py-1 text-[11.5px] leading-4 font-medium text-popover-foreground shadow-sm"
        >
          {note.text}
        </span>
      )}
      <span role="status" aria-live="polite" className="sr-only">
        <span key={said.n}>{said.text}</span>
      </span>
    </div>
  );
}
