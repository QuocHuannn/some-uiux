"use client";
/** @registry name="scrub-input" type="ui" title="Scrub Input" description="A compact number field for inspectors: drag the label to scrub (pointer lock, Shift coarse, Alt fine, rubber band at the limits), or type exact values with arithmetic and units such as 12*2 or 50%." */
// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/scrub-input/scrub-input.tsx via https://uiarc.dev/r/scrub-input.json (fetched 2026-12-15).

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
} from "react";
import { createPortal } from "react-dom";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { MotionStyle, SPRING, SwapText, createSpring, prefersReducedMotion, type SpringHandle } from "@/lib/some-uiux/motion";
import { constrain, decimalsOf, evaluateScrubExpression, formatScrub, rubber, spokenUnit, stepValue } from "./scrub-input-utils";

export { constrain, decimalsOf, evaluateScrubExpression, formatScrub, roundTo, rubber, spokenUnit, stepValue, type ScrubParsed } from "./scrub-input-utils";

export type ScrubInputSource = "scrub" | "type" | "key" | "reset";
export interface ScrubInputChangeDetails {
  /** What made the change: a label drag, a typed entry, an arrow key, or a double click reset. */
  source: ScrubInputSource;
  /** The unit in effect after the change. */
  unit: string;
}

export interface ScrubInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "defaultValue" | "onChange" | "type" | "size" | "min" | "max" | "step" | "prefix"> {
  /** Text or a 14px icon. An icon label needs `aria-label` so the field keeps a name. */
  label: ReactNode;
  value?: number;
  defaultValue?: number;
  /** Every change, including each step of a scrub. */
  onValueChange?: (value: number, details: ScrubInputChangeDetails) => void;
  /** Once a change settles: a scrub ends, Enter or blur commits typing, a key step lands. */
  onValueCommit?: (value: number, details: ScrubInputChangeDetails) => void;
  min?: number;
  max?: number;
  /** One step for arrows and scrubbing. Default 1. */
  step?: number;
  /** Step with Alt held. Default step / 10. */
  fineStep?: number;
  /** Step with Shift held. Default step × 10. */
  coarseStep?: number;
  /** Decimal places kept. Default: the precision of fineStep. */
  precision?: number;
  /** Pointer travel in px for one step. Default 2. */
  pixelsPerStep?: number;
  /** Wrap from max to min instead of stopping, as an angle does. Needs both limits. */
  wrap?: boolean;
  /** The unit after the number. With two or more `units` it becomes a button that cycles them. */
  unit?: string;
  defaultUnit?: string;
  /** Units a typed value may carry, e.g. ["px", "%"]. Default: the current unit. */
  units?: readonly string[];
  onUnitChange?: (unit: string) => void;
  /** Double click the label to come back here. */
  resetValue?: number;
  /** A quiet fill for where the value sits between min and max. Default on when both are set. */
  track?: boolean;
  /** 28 or 32px high (taller on touch screens). */
  size?: "sm" | "md";
  /** Lock the pointer while scrubbing with a mouse, so a long drag never runs out of screen. Default true. */
  pointerLock?: boolean;
  /** The red ring, for an error from outside. */
  invalid?: boolean;
  ref?: Ref<HTMLInputElement>;
}

/** Movement before a press on the label becomes a scrub; the most pixels of overshoot kept past a limit. */
const SLOP = 3;
const OVERSHOOT_CAP = 90;

const SIZE = {
  sm: { root: "h-7 text-[12.5px] pointer-coarse:h-9", radius: "rounded-[8px]" },
  md: { root: "h-8 text-[13px] pointer-coarse:h-10", radius: "rounded-[9px]" },
} as const;

type Drag = { id: number; lastX: number; travel: number; raw: number; start: number; moved: boolean; locked: boolean; mouse: boolean; /** A pointer lock was asked for and has not been refused. */ locking: boolean };

/**
 * A compact number field for inspectors and property panels. Drag the label sideways to scrub the value, or click in
 * and type: `12*2`, `(100-24)/2` and a unit from `units` such as `50%` all work. Shift moves ten times coarser, Alt ten
 * times finer. At min and max the field strains past the limit and springs back on release. Arrow keys step, Enter
 * commits, Escape restores, a double click on the label resets.
 */
export function ScrubInput({
  label,
  value,
  defaultValue = 0,
  onValueChange,
  onValueCommit,
  min = -Infinity,
  max = Infinity,
  step = 1,
  fineStep,
  coarseStep,
  precision,
  pixelsPerStep = 2,
  wrap = false,
  unit: unitProp,
  defaultUnit,
  units,
  onUnitChange,
  resetValue,
  track,
  size = "md",
  pointerLock = true,
  invalid: invalidProp,
  className,
  disabled,
  readOnly,
  id: idProp,
  onFocus,
  onBlur,
  onKeyDown,
  ref,
  ...rest
}: ScrubInputProps) {
  const uid = useId();
  const id = idProp ?? `${uid}-scrub`;
  const inputRef = useRef<HTMLInputElement | null>(null);
  const shellRef = useRef<HTMLSpanElement>(null);
  const bodyRef = useRef<HTMLSpanElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const handleRef = useRef<HTMLLabelElement>(null);
  const cursorRef = useRef<HTMLSpanElement>(null);

  const fine = fineStep ?? step / 10;
  const coarse = coarseStep ?? step * 10;
  const places = precision ?? Math.max(decimalsOf(step), decimalsOf(fine));
  const canWrap = wrap && Number.isFinite(min) && Number.isFinite(max) && max > min;
  const showTrack = (track ?? true) && Number.isFinite(min) && Number.isFinite(max) && max > min;
  const canEdit = !disabled && !readOnly;
  const limits = { min, max, places, wrap: canWrap };

  const [inner, setInner] = useState(defaultValue);
  const current = value ?? inner;
  const [innerUnit, setInnerUnit] = useState(defaultUnit ?? unitProp ?? units?.[0] ?? "");
  const unit = unitProp ?? innerUnit;
  const unitList = units ?? (unit ? [unit] : []);
  const [draft, setDraft] = useState<string | null>(null);
  const [scrubbing, setScrubbing] = useState<null | { locked: boolean }>(null);
  const [modifier, setModifier] = useState<"fine" | "coarse" | null>(null);
  const [flagged, setFlagged] = useState(false);
  const invalid = invalidProp || flagged;

  const latest = useRef({ current, unit });
  useLayoutEffect(() => {
    latest.current = { current, unit };
  }, [current, unit]);
  const drag = useRef<Drag | null>(null);
  const suppressClick = useRef(false);
  const flagTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(flagTimer.current), []);

  const fraction = showTrack ? Math.min(1, Math.max(0, (current - min) / (max - min))) : 0;
  // React paints the first fill only; after that the spring owns the style, so a render never snaps it to the end.
  const [firstFraction] = useState(fraction);

  /* ── Strain, fill and the stand-in cursor are written to styles, never to state ── */
  // Strain past a limit in px: positive past max, negative past min. The shell stretches by it and the value leans half as far.
  const strain = useRef<SpringHandle | null>(null);
  const fill = useRef<SpringHandle | null>(null);
  // A layout effect, declared before the fill's own, so the springs exist before the first value lands.
  useLayoutEffect(() => {
    const paintStrain = (s: number) => {
      const shell = shellRef.current;
      const body = bodyRef.current;
      if (shell) {
        shell.style.transformOrigin = s >= 0 ? "left center" : "right center";
        shell.style.transform = s ? `scaleX(${1 + Math.abs(s) / Math.max(1, shell.offsetWidth)})` : "";
      }
      if (body) body.style.transform = s ? `translateX(${s * 0.5}px)` : "";
    };
    // Kept across a remount of the effect (Strict Mode), so the fill never restarts from 0.
    strain.current ??= createSpring(0, { config: SPRING.glide, onUpdate: paintStrain });
    fill.current ??= createSpring(firstFraction, {
      config: SPRING.glide,
      onUpdate: (f) => {
        if (fillRef.current) fillRef.current.style.transform = `scaleX(${f})`;
      },
    });
    return () => {
      strain.current?.stop();
      fill.current?.stop();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- firstFraction is the mount value by design

  // The fill follows a drag 1:1 and glides to typed or stepped values.
  useLayoutEffect(() => {
    const f = fill.current;
    if (!f || f.target === fraction) return;
    if (drag.current?.moved) f.jump(fraction);
    else f.set(fraction);
  }, [fraction]);

  const emit = useCallback(
    (next: number, source: ScrubInputSource, commit: boolean, nextUnit = latest.current.unit) => {
      if (next !== latest.current.current) {
        latest.current = { current: next, unit: nextUnit };
        if (value === undefined) setInner(next);
        onValueChange?.(next, { source, unit: nextUnit });
      }
      if (commit) onValueCommit?.(next, { source, unit: nextUnit });
    },
    [onValueChange, onValueCommit, value],
  );

  /** A kick on the strain: the field leans toward the push and springs home. */
  const bump = (dir: number) => strain.current?.set(0, { velocity: dir * 260 });

  function flagInvalid() {
    setFlagged(true);
    window.clearTimeout(flagTimer.current);
    flagTimer.current = window.setTimeout(() => setFlagged(false), 900);
    bump(-1);
  }

  /** Reads the typed text. Returns false (and flags the field) when it holds no number. */
  function commitDraft(text: string | null = draft) {
    setDraft(null);
    if (text === null || text.trim() === formatScrub(current, places)) return true;
    const parsed = evaluateScrubExpression(text, unitList);
    if (!parsed) {
      flagInvalid();
      return false;
    }
    let nextUnit = latest.current.unit;
    if (parsed.unit && parsed.unit !== nextUnit) {
      nextUnit = parsed.unit;
      if (unitProp === undefined) setInnerUnit(nextUnit);
      onUnitChange?.(nextUnit);
    }
    if (!canWrap && (parsed.value > max || parsed.value < min)) bump(parsed.value > max ? 1 : -1);
    emit(constrain(parsed.value, limits), "type", true, nextUnit);
    return true;
  }

  function stepBy(dir: 1 | -1, e: { shiftKey: boolean; altKey: boolean }) {
    const amount = e.shiftKey ? coarse : e.altKey ? fine : step;
    const base = latest.current.current;
    if (!canWrap && ((dir > 0 && base >= max) || (dir < 0 && base <= min))) {
      bump(dir);
      return;
    }
    emit(constrain(stepValue(base, dir, amount, e.shiftKey), limits), "key", true);
  }

  /* ── Scrubbing ── */
  const endScrub = useCallback(
    (cancel: boolean) => {
      const state = drag.current;
      drag.current = null;
      if (!state) return;
      document.documentElement.style.removeProperty("cursor");
      if (document.pointerLockElement === handleRef.current) document.exitPointerLock?.();
      setScrubbing(null);
      setModifier(null);
      if (!state.moved) return;
      suppressClick.current = true;
      if (cancel) emit(state.start, "scrub", true);
      else onValueCommit?.(latest.current.current, { source: "scrub", unit: latest.current.unit });
      strain.current?.set(0);
    },
    [emit, onValueCommit],
  );

  useEffect(() => {
    if (!scrubbing) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        endScrub(true);
        return;
      }
      if (e.key === "Shift" || e.key === "Alt") setModifier(e.shiftKey ? "coarse" : e.altKey ? "fine" : null);
    };
    // The browser keeps Escape for itself while the pointer is locked: it drops the lock instead of sending the key.
    // A lock lost mid-drag is therefore that Escape, and cancels like it.
    const onLock = () => {
      if (drag.current?.locked && document.pointerLockElement !== handleRef.current) endScrub(true);
    };
    // A scrub cut off by a lost window (an alert, a switched tab) ends where it was.
    const onBlurWin = () => endScrub(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    window.addEventListener("blur", onBlurWin);
    document.addEventListener("pointerlockchange", onLock);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      window.removeEventListener("blur", onBlurWin);
      document.removeEventListener("pointerlockchange", onLock);
    };
  }, [endScrub, scrubbing]);

  useEffect(
    () => () => {
      document.documentElement.style.removeProperty("cursor");
    },
    [],
  );

  const placeCursor = (x: number, y: number) => {
    if (cursorRef.current) cursorRef.current.style.transform = `translate(${x}px, ${y}px)`;
  };
  const cursorAt = useRef({ x: 0, y: 0 });

  function onHandleDown(e: PointerEvent<HTMLLabelElement>) {
    if (!canEdit || drag.current || (e.pointerType === "mouse" && e.button !== 0)) return;
    // Mouse: no text selection or focus change on press. Touch keeps the default so a vertical swipe still scrolls.
    if (e.pointerType === "mouse") e.preventDefault();
    if (draft !== null) commitDraft();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, lastX: e.clientX, travel: 0, raw: latest.current.current, start: latest.current.current, moved: false, locked: false, mouse: e.pointerType === "mouse", locking: false };
    cursorAt.current = { x: e.clientX, y: e.clientY };
  }

  function onHandleMove(e: PointerEvent<HTMLLabelElement>) {
    const state = drag.current;
    if (!state || e.pointerId !== state.id) return;
    const locked = document.pointerLockElement === handleRef.current;
    const dx = locked ? e.movementX : e.clientX - state.lastX;
    state.lastX = e.clientX;
    state.travel += dx;
    if (!state.moved) {
      if (Math.abs(state.travel) < SLOP) return;
      state.moved = true;
      inputRef.current?.blur();
      document.documentElement.style.cursor = "ew-resize";
      if (pointerLock && state.mouse && handleRef.current?.requestPointerLock) {
        // A granted lock takes over from pointer capture and fires lostpointercapture; that must not end the scrub.
        state.locking = true;
        const refused = () => {
          state.locking = false;
        };
        try {
          const req = handleRef.current.requestPointerLock() as unknown;
          if (req instanceof Promise) req.catch(refused);
        } catch {
          // Pointer lock is optional: the scrub carries on with the captured pointer.
          refused();
        }
      }
      setScrubbing({ locked: false });
    }
    if (locked && !state.locked) {
      state.locked = true;
      setScrubbing({ locked: true });
    }
    // The stand-in cursor follows the locked pointer and wraps at the window edges, the way long scrubs do in design tools.
    if (locked) {
      const w = window.innerWidth;
      cursorAt.current.x = (((cursorAt.current.x + dx) % w) + w) % w;
      placeCursor(cursorAt.current.x, cursorAt.current.y);
    }

    const amount = e.shiftKey ? coarse : e.altKey ? fine : step;
    const mode = e.shiftKey ? "coarse" : e.altKey ? "fine" : null;
    if (mode !== modifier) setModifier(mode);
    state.raw += (dx / pixelsPerStep) * amount;

    if (!canWrap) {
      const perPx = amount / pixelsPerStep;
      const over = state.raw > max ? (state.raw - max) / perPx : state.raw < min ? (state.raw - min) / perPx : 0;
      // Cap the stored overshoot, so turning back moves the value again after a short relax, not a long walk.
      if (Math.abs(over) > OVERSHOOT_CAP) state.raw = (over > 0 ? max : min) + Math.sign(over) * OVERSHOOT_CAP * perPx;
      strain.current?.jump(prefersReducedMotion() ? 0 : rubber(Math.max(-OVERSHOOT_CAP, Math.min(OVERSHOOT_CAP, over))));
    }
    const next = constrain(Math.round(state.raw / amount) * amount, limits);
    if (next !== latest.current.current) emit(next, "scrub", false);
  }

  function onHandleUp(e: PointerEvent<HTMLLabelElement>) {
    if (drag.current && e.pointerId === drag.current.id) endScrub(false);
  }

  /** Capture lost for another reason than the pointer lock taking over (the element went away, a system gesture): end there. */
  function onLostCapture(e: PointerEvent<HTMLLabelElement>) {
    const state = drag.current;
    if (!state || e.pointerId !== state.id) return;
    if (state.locking || document.pointerLockElement === handleRef.current) return;
    endScrub(false);
  }

  function onHandleClick(e: MouseEvent<HTMLLabelElement>) {
    if (suppressClick.current) {
      suppressClick.current = false;
      e.preventDefault();
      return;
    }
    if (disabled) return;
    e.preventDefault();
    inputRef.current?.focus();
    inputRef.current?.select();
  }

  /* ── Typing ── */
  const reselect = () => requestAnimationFrame(() => inputRef.current?.select());

  function onInputKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    onKeyDown?.(e);
    if (e.defaultPrevented || !canEdit || e.nativeEvent.isComposing) return;
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      if (draft !== null && !commitDraft()) return;
      stepBy(e.key === "ArrowUp" ? 1 : -1, e);
      reselect();
    } else if ((e.key === "Home" && Number.isFinite(min)) || (e.key === "End" && Number.isFinite(max))) {
      e.preventDefault();
      setDraft(null);
      emit(e.key === "Home" ? min : max, "key", true);
      reselect();
    } else if (e.key === "Enter") {
      e.preventDefault();
      commitDraft();
      reselect();
    } else if (e.key === "Escape" && draft !== null) {
      // Escape undoes the typing; without typing it falls through, so an enclosing dialog still closes.
      e.preventDefault();
      e.stopPropagation();
      setDraft(null);
      reselect();
    }
  }

  function cycleUnit() {
    if (unitList.length < 2 || !canEdit) return;
    const next = unitList[(unitList.indexOf(unit) + 1) % unitList.length] ?? unit;
    if (unitProp === undefined) setInnerUnit(next);
    onUnitChange?.(next);
    latest.current = { ...latest.current, unit: next };
  }

  const text = draft ?? formatScrub(current, places);
  const valueText = `${formatScrub(current, places)}${unit ? ` ${spokenUnit(unit)}` : ""}`;
  const multiplier = modifier === "coarse" ? `×${formatScrub(coarse / step, 2)}` : modifier === "fine" ? `×${formatScrub(fine / step, 3)}` : null;
  const textLabel = typeof label === "string" || typeof label === "number";
  const s = SIZE[size];

  return (
    <span
      data-slot="scrub-input"
      data-scrubbing={scrubbing ? "" : undefined}
      data-invalid={invalid || undefined}
      data-disabled={disabled || undefined}
      className={cn("group/scrub relative isolate grid w-full min-w-0 grid-cols-[auto_minmax(0,1fr)] items-stretch text-foreground", s.root, disabled && "opacity-50", className)}
    >
      <MotionStyle />
      {/* The surface is its own layer, so it can strain past a limit without stretching the text. */}
      <span
        ref={shellRef}
        aria-hidden="true"
        className={cn(
          "absolute inset-0 -z-10 overflow-hidden",
          s.radius,
          "bg-[color-mix(in_srgb,var(--foreground)_4%,var(--card))] shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_8%,transparent)] dark:bg-[color-mix(in_srgb,var(--foreground)_6%,var(--card))]",
          "transition-[box-shadow,background-color] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
          "group-hover/scrub:shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_16%,transparent)]",
          "group-data-scrubbing/scrub:shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_24%,transparent)]",
          "group-has-[input:focus]/scrub:bg-card group-has-[input:focus]/scrub:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_22%,transparent)]",
          "group-data-invalid/scrub:shadow-[0_0_0_1px_rgb(239_68_68/0.6),0_0_0_4px_rgb(239_68_68/0.12)]",
          "group-data-invalid/scrub:group-has-[input:focus]/scrub:shadow-[0_0_0_1.5px_rgb(239_68_68/0.95),0_0_0_4px_rgb(239_68_68/0.3)]",
          "group-data-disabled/scrub:shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_8%,transparent)]",
        )}
      >
        {showTrack && (
          <span
            ref={fillRef}
            className="absolute inset-0 origin-left bg-[color-mix(in_srgb,var(--foreground)_6%,transparent)] group-data-scrubbing/scrub:bg-[color-mix(in_srgb,var(--foreground)_10%,transparent)]"
            style={{ transform: `scaleX(${firstFraction})` }}
          />
        )}
      </span>
      {/* The label is the grab handle: it reads as a label until the pointer finds it. */}
      <label
        ref={handleRef}
        htmlFor={id}
        onPointerDown={onHandleDown}
        onPointerMove={onHandleMove}
        onPointerUp={onHandleUp}
        onPointerCancel={onHandleUp}
        onLostPointerCapture={onLostCapture}
        onClick={onHandleClick}
        onDoubleClick={() => {
          if (canEdit && resetValue !== undefined) emit(constrain(resetValue, limits), "reset", true);
        }}
        className={cn(
          "flex min-w-7 touch-pan-y items-center justify-center pr-1 pl-2.5 text-muted-foreground select-none [-webkit-tap-highlight-color:transparent] [&_svg]:size-3.5 [&_svg]:flex-none",
          "transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
          textLabel && "font-medium",
          canEdit ? "cursor-ew-resize hover:text-foreground group-data-scrubbing/scrub:text-foreground" : disabled ? "cursor-not-allowed" : "cursor-default",
        )}
      >
        {label}
      </label>
      <span ref={bodyRef} className="flex min-w-0 items-center gap-0.5 pr-1.5">
        <input
          {...rest}
          ref={(el) => {
            inputRef.current = el;
            if (typeof ref === "function") ref(el);
            else if (ref) (ref as { current: HTMLInputElement | null }).current = el;
          }}
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          role="spinbutton"
          aria-valuenow={current}
          aria-valuemin={Number.isFinite(min) ? min : undefined}
          aria-valuemax={Number.isFinite(max) ? max : undefined}
          aria-valuetext={valueText}
          aria-invalid={invalid || undefined}
          aria-readonly={readOnly || undefined}
          disabled={disabled}
          readOnly={readOnly}
          value={text}
          onChange={(e) => setDraft(e.target.value)}
          onFocus={(e: FocusEvent<HTMLInputElement>) => {
            onFocus?.(e);
            e.currentTarget.select();
          }}
          onBlur={(e: FocusEvent<HTMLInputElement>) => {
            onBlur?.(e);
            commitDraft();
          }}
          onKeyDown={onInputKeyDown}
          className="h-full w-full min-w-0 flex-1 truncate bg-transparent pl-1 tabular-nums outline-none selection:bg-[color-mix(in_srgb,var(--foreground)_16%,transparent)] disabled:cursor-not-allowed"
        />
        {unit &&
          (unitList.length > 1 ? (
            <button
              type="button"
              disabled={!canEdit}
              onClick={cycleUnit}
              aria-label={`Unit: ${unit}. Change unit`}
              className={cn(
                "inline-flex h-5.5 min-w-5 flex-none cursor-pointer items-center justify-center rounded-[6px] px-1 text-[11.5px] text-muted-foreground [-webkit-tap-highlight-color:transparent]",
                "transition-[background-color,color,scale] duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)] hover:text-foreground active:scale-[.94] motion-reduce:transition-none",
                "disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-muted-foreground",
                focusRing,
              )}
            >
              <SwapText value={unit}>{unit}</SwapText>
            </button>
          ) : (
            <span aria-hidden="true" className="inline-flex min-w-5 flex-none items-center justify-center px-1 text-[11.5px] text-muted-foreground">
              {unit}
            </span>
          ))}
      </span>
      {multiplier && !scrubbing?.locked && (
        <span
          aria-hidden="true"
          data-su-m="pop"
          // Inside the field over the unit, so it never covers a neighbour in a dense grid.
          className="pointer-events-none absolute top-1/2 right-1.5 z-10 -translate-y-1/2 rounded-full bg-foreground px-1.5 text-[11px] leading-4 text-background tabular-nums"
        >
          {multiplier}
        </span>
      )}
      {scrubbing?.locked &&
        createPortal(
          <span
            ref={(el) => {
              cursorRef.current = el;
              if (el) placeCursor(cursorAt.current.x, cursorAt.current.y);
            }}
            aria-hidden="true"
            className="pointer-events-none fixed top-0 left-0 z-[2147483647] -mt-2 -ml-[13px] flex items-center gap-1"
          >
            {/* The stand-in cursor lives on <body>, so it uses fixed ink that reads on any page. */}
            <svg width="26" height="16" viewBox="0 0 26 16" className="drop-shadow-[0_1px_2px_rgb(0_0_0/0.3)]">
              <path d="M1.5 8 L7.5 2.5 V6 H18.5 V2.5 L24.5 8 L18.5 13.5 V10 H7.5 V13.5 Z" fill="#171717" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
            </svg>
            {multiplier && <span className="rounded-full bg-[#171717] px-1.5 font-sans text-[11px] leading-4 text-white tabular-nums">{multiplier}</span>}
          </span>,
          document.body,
        )}
    </span>
  );
}

export default ScrubInput;
