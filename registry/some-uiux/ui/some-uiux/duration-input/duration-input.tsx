"use client";
/** @registry name="duration-input" type="ui" title="Duration Input" description="A length of time in segments (days, hours, minutes, seconds, milliseconds: any run of them) that you type, step with the arrow keys or write in shorthand: 90m becomes 1h 30m as you type, and pasting 1:30, 1.5h, 2 days 3 hours or PT1H30M fills every segment. Reads the value back in words, flags lengths outside min and max with the reason, and submits milliseconds." */
/* Adapted from drift-ui/ui (MIT, © 2026 Gautam Anand) registry/default/ui/duration-input.tsx @e12e427: spinbutton segments with unit letters, typed digits, paste of shorthand, step with carry. Rebuilt on the kit's segmented field (as the Time Picker): native inputs for phone keyboards, carry announced, min and max explained, presets, FormField wiring. */

/**
 * DurationInput: the value is a number of milliseconds, or null while empty. Each segment is a text input with role
 * spinbutton and a numeric keyboard. Digits fill a segment and move on once no other digit could follow; a unit letter
 * (d, h, m, s) sends the digits typed so far to that unit instead, so "90m" typed into the hours lands as 1h 30m. A
 * segment that overflows carries into the next unit up (75 minutes → 1h 15m), and the change is read out. Arrow keys
 * step with carry and borrow, Page keys by ten, Home and End go to the segment's ends.
 */

import { useId, useLayoutEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent, type MouseEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { MotionStyle } from "@/lib/some-uiux/motion";
import { SURFACE } from "../field-class";
import { UNIT_MS, UNIT_NAMES, decompose, formatDuration, parseDuration, roundTo, segmentMax, sortUnits, spellDuration, toIsoDuration, type DurationUnit } from "./duration-utils";

export { UNIT_MS, UNIT_NAMES, compose, decompose, formatDuration, parseDuration, roundTo, segmentMax, sortUnits, spellDuration, toIsoDuration } from "./duration-utils";
export type { DurationParse, DurationUnit } from "./duration-utils";

export interface DurationInputProps {
  /** Milliseconds, or null while empty. */
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (ms: number | null) => void;
  /** The segments, any run of w, d, h, m, s, ms. Default ["h", "m"]. */
  units?: DurationUnit[];
  /** Shortest and longest allowed, in ms. A typed length outside is kept and flagged; the arrow keys stay inside. */
  min?: number;
  max?: number;
  /** Preset chips under the field, in ms. */
  presets?: number[];
  /** The value in words under the field. Default true. */
  readback?: boolean;
  /** The ISO 8601 form beside the words. Default false. */
  showIso?: boolean;
  /** Announce carries, pastes and presets politely. Default true. */
  announce?: boolean;
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  readOnly?: boolean;
  invalid?: boolean;
  /** Id of the first segment, for a <label for> or FormField. */
  id?: string;
  /** Submits the milliseconds through a hidden input. */
  name?: string;
  className?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false";
  "aria-required"?: boolean | "true" | "false";
}

const SIZE = {
  sm: "h-7 rounded-[8px] px-1.5 text-[12.5px] pointer-coarse:h-9",
  md: "h-8 rounded-[9px] px-2 text-[13.5px] pointer-coarse:h-10",
  lg: "h-9 rounded-[10px] px-2.5 text-sm pointer-coarse:h-11",
} as const;

const frame = cn(
  "inline-flex min-w-0 max-w-full items-center",
  SURFACE,
  "focus-within:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_22%,transparent)]",
  "data-[invalid]:shadow-[0_0_0_1px_rgb(239_68_68/0.6),0_0_0_4px_rgb(239_68_68/0.12)]",
);

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const digitsOf = (n: number) => String(n).length;

export function DurationInput({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  units: unitsProp = ["h", "m"],
  min = 0,
  max,
  presets,
  readback = true,
  showIso = false,
  announce = true,
  size = "md",
  disabled = false,
  readOnly = false,
  invalid,
  id,
  name,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  "aria-invalid": ariaInvalid,
  "aria-required": ariaRequired,
}: DurationInputProps) {
  const units = sortUnits(unitsProp.length ? unitsProp : ["h", "m"]);
  const [own, setOwn] = useState<number | null>(defaultValue);
  const value = valueProp !== undefined ? valueProp : own;
  const parts = value === null ? null : decompose(value, units);

  /**
   * Digits typed into a segment so far and the value before typing began. Once a unit letter is typed the entry turns
   * into shorthand: `acc` holds the length written so far ("1h" of "1h30m"), and it replaces the whole value.
   */
  const [entry, setEntry] = useState<{ unit: DurationUnit; text: string; base: number | null; acc: number | null } | null>(null);
  const [pasteProblem, setPasteProblem] = useState("");
  const [spoken, setSpoken] = useState("");
  const refs = useRef<Partial<Record<DurationUnit, HTMLInputElement | null>>>({});
  const group = useRef<HTMLDivElement>(null);
  const base = useId();
  const firstId = id ?? `${base}-first`;
  const readId = `${base}-read`;

  const problem = pasteProblem || (value !== null && value < min ? `Shortest is ${spellDuration(min, units)}.` : value !== null && max !== undefined && value > max ? `Longest is ${spellDuration(max, units)}.` : "");
  const bad = !!problem || !!invalid || ariaInvalid === true || ariaInvalid === "true";

  /* Name the group like the field: aria-label, else the <label for> text. Read from the DOM after mount. */
  useLayoutEffect(() => {
    const g = group.current;
    if (!g || ariaLabel || labelledBy) return;
    g.setAttribute("aria-label", document.querySelector(`label[for="${CSS.escape(firstId)}"]`)?.textContent?.replace("*", "").trim() || "Duration");
  }, [ariaLabel, labelledBy, firstId]);

  /* The focused segment stays fully selected, so the next key replaces it. */
  useLayoutEffect(() => {
    const el = document.activeElement;
    if (el instanceof HTMLInputElement && Object.values(refs.current).includes(el)) el.setSelectionRange(0, el.value.length);
  });

  const commit = (next: number | null, say?: string) => {
    setPasteProblem("");
    if (next !== value) {
      if (valueProp === undefined) setOwn(next);
      onValueChange?.(next);
    }
    if (say && announce) setSpoken(say);
  };

  /** The value with one unit's part replaced by n (n may overflow: it carries). */
  const withPart = (from: number | null, unit: DurationUnit, n: number) => {
    const p = decompose(from ?? 0, units);
    return Math.max(0, (from ?? 0) - p[unit] * UNIT_MS[unit] + n * UNIT_MS[unit]);
  };

  const focusSeg = (unit: DurationUnit | undefined) => {
    const el = unit ? refs.current[unit] : null;
    if (!el) return;
    el.focus();
    el.setSelectionRange(0, el.value.length);
  };
  const neighbour = (unit: DurationUnit, dir: 1 | -1) => units[units.indexOf(unit) + dir];

  /** Settles typed digits: carries an overflow and says so. */
  const settle = (unit: DurationUnit, text: string, from: number | null) => {
    const n = Number(text);
    const next = withPart(from, unit, n);
    const cap = segmentMax(unit, units);
    const carried = n > cap && unit !== units[0];
    commit(next, carried ? `${n} ${UNIT_NAMES[unit][n === 1 ? 0 : 1]} is ${spellDuration(next, units)}.` : undefined);
  };

  /** Ends typing in a segment: shorthand adds its last token in the segment's unit; plain digits settle into the segment. */
  const finish = () => {
    if (!entry) return;
    setEntry(null);
    if (entry.acc !== null) {
      if (entry.text) commit(roundTo(entry.acc + Number(entry.text) * UNIT_MS[entry.unit], units));
    } else if (entry.text) settle(entry.unit, entry.text, entry.base);
  };

  const typeDigit = (unit: DurationUnit, d: string) => {
    if (entry && entry.acc !== null) {
      if (entry.text.length < 6) setEntry({ ...entry, text: entry.text + d });
      return;
    }
    const from = entry?.unit === unit ? entry.base : value;
    const text = (entry?.unit === unit ? entry.text : "") + d;
    const cap = segmentMax(unit, units);
    const limit = unit === units[0] ? 4 : digitsOf(cap);
    if (unit !== units[0] && (text.length >= limit || Number(text) * 10 > cap)) {
      setEntry(null);
      settle(unit, text, from);
      focusSeg(neighbour(unit, 1));
      return;
    }
    if (text.length > limit) return;
    setEntry({ unit, text, base: from, acc: null });
    // The first segment holds any number of digits, so it commits when typing ends, not on every digit (90 would
    // briefly read as 90 hours on the way to 90m).
    if (unit !== units[0]) commit(withPart(from, unit, Number(text)));
  };

  /** A unit letter after digits is shorthand (90m, then 1h30m): the length written so far replaces the value. Alone, it jumps to that segment. */
  const typeUnit = (letter: DurationUnit) => {
    if (!units.includes(letter)) return;
    if (!entry?.text) return focusSeg(letter);
    const n = Number(entry.text);
    const acc = (entry.acc ?? 0) + n * UNIT_MS[letter];
    const next = roundTo(acc, units);
    setEntry({ unit: entry.unit, text: "", base: entry.base, acc });
    const carried = n > segmentMax(letter, units) && letter !== units[0];
    commit(next, carried ? `${n} ${UNIT_NAMES[letter][n === 1 ? 0 : 1]} is ${spellDuration(next, units)}.` : undefined);
  };

  /** The value including digits typed but not yet committed. */
  const pending = () => {
    if (!entry || !entry.text) return entry?.acc ?? value;
    if (entry.acc !== null) return entry.acc + Number(entry.text) * UNIT_MS[entry.unit];
    return withPart(entry.base, entry.unit, Number(entry.text));
  };

  const step = (unit: DurationUnit, delta: number) => {
    const lo = min;
    const hi = max ?? Infinity;
    const next = Math.min(hi, Math.max(lo, (pending() ?? 0) + delta * UNIT_MS[unit]));
    setEntry(null);
    commit(roundTo(next, units));
  };

  const onKey = (unit: DurationUnit, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.metaKey || e.ctrlKey) return;
    const k = e.key;
    if (k === "ArrowLeft" || k === "ArrowRight") {
      e.preventDefault();
      finish();
      return focusSeg(neighbour(unit, k === "ArrowLeft" ? -1 : 1));
    }
    if (readOnly) return;
    if (k === "ArrowUp" || k === "ArrowDown") {
      e.preventDefault();
      return step(unit, k === "ArrowUp" ? 1 : -1);
    }
    if (k === "PageUp" || k === "PageDown") {
      e.preventDefault();
      return step(unit, k === "PageUp" ? 10 : -10);
    }
    if (k === "Home" || k === "End") {
      e.preventDefault();
      const now = pending();
      setEntry(null);
      return commit(withPart(now, unit, k === "Home" ? 0 : unit === units[0] ? decompose(now ?? 0, units)[unit] : segmentMax(unit, units)));
    }
    if (k === "Backspace" || k === "Delete") {
      e.preventDefault();
      if (entry?.acc !== null && entry?.acc !== undefined) {
        if (entry.text) return setEntry({ ...entry, text: entry.text.slice(0, -1) });
        return setEntry(null);
      }
      if (entry?.unit === unit && entry.text.length > 1) {
        const text = entry.text.slice(0, -1);
        setEntry({ ...entry, text });
        if (unit !== units[0]) commit(withPart(entry.base, unit, Number(text)));
        return;
      }
      setEntry(null);
      if (value === null || (parts && parts[unit] === 0)) {
        // An empty segment: Backspace moves back; with every segment at zero the field empties.
        if (value === 0 || value === null) commit(null);
        if (k === "Backspace") focusSeg(neighbour(unit, -1));
        return;
      }
      return commit(withPart(value, unit, 0));
    }
    if (k === "Enter") return finish();
    if (k === ":" || k === " " || k === "." || k === ",") {
      e.preventDefault();
      const shorthand = entry?.acc !== null && entry?.acc !== undefined;
      finish();
      return shorthand ? undefined : focusSeg(neighbour(unit, 1));
    }
    if (/^\d$/.test(k)) {
      e.preventDefault();
      return typeDigit(unit, k);
    }
    const letter = k.toLowerCase();
    if (k.length === 1 && "wdhms".includes(letter)) {
      e.preventDefault();
      return typeUnit(letter as DurationUnit);
    }
    if (k.length === 1 && !e.altKey) e.preventDefault(); // letters never land in a number segment
  };

  /** Phone keyboards send "Unidentified" keys: read the inserted character instead. */
  const onInput = (unit: DurationUnit, text: string, data: string | null) => {
    if (readOnly) return;
    const ch = (data ?? text).slice(-1);
    if (!ch) return commit(withPart(value, unit, 0));
    if (/\d/.test(ch)) typeDigit(unit, ch);
    else if ("wdhms".includes(ch.toLowerCase())) typeUnit(ch.toLowerCase() as DurationUnit);
    else if (/[:., ]/.test(ch)) {
      const shorthand = entry?.acc !== null && entry?.acc !== undefined;
      finish();
      if (!shorthand) focusSeg(neighbour(unit, 1));
    }
  };

  const onPaste = (unit: DurationUnit, e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (readOnly) return;
    const r = parseDuration(e.clipboardData.getData("text"), unit);
    setEntry(null);
    if (!r.ok) {
      setPasteProblem(r.message);
      if (announce) setSpoken(r.message);
      return;
    }
    const next = roundTo(r.ms, units);
    commit(next, `${spellDuration(next, units)}.`);
  };

  const segText = (unit: DurationUnit) => {
    if (entry?.unit === unit && entry.text) return unit === units[0] || entry.acc !== null ? entry.text : entry.text.padStart(unit === "ms" ? 3 : 2, "0");
    if (!parts) return unit === "ms" ? "---" : "--";
    const n = parts[unit];
    return unit === units[0] ? String(n) : String(n).padStart(unit === "ms" ? 3 : 2, "0");
  };

  // A press on the frame (not on a segment) focuses the first segment.
  const onFrameDown = (e: MouseEvent<HTMLDivElement>) => {
    if (disabled || (e.target as HTMLElement).closest("input")) return;
    e.preventDefault();
    focusSeg(units[0]);
  };

  const describedAll = [describedBy, readback || problem ? readId : undefined].filter(Boolean).join(" ") || undefined;

  return (
    <div data-slot="duration-input" className={cn("grid min-w-0 justify-items-start gap-1.5", className)}>
      <MotionStyle />
      <div
        ref={group}
        role="group"
        aria-label={labelledBy ? undefined : ariaLabel}
        aria-labelledby={labelledBy}
        aria-describedby={describedAll}
        aria-disabled={disabled || undefined}
        data-invalid={bad || undefined}
        onMouseDown={onFrameDown}
        className={cn(frame, SIZE[size], disabled ? "cursor-not-allowed opacity-50" : "cursor-text")}
      >
        {units.map((unit, i) => {
          const n = parts?.[unit];
          return (
            <span key={unit} className={cn("flex items-baseline", i > 0 && "ml-1.5")}>
              <input
                ref={(el) => void (refs.current[unit] = el)}
                id={i === 0 ? firstId : undefined}
                type="text"
                role="spinbutton"
                inputMode="numeric"
                enterKeyHint="next"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                translate="no"
                aria-label={capital(UNIT_NAMES[unit][1])}
                aria-valuenow={n}
                aria-valuemin={0}
                aria-valuemax={i === 0 ? undefined : segmentMax(unit, units)}
                aria-valuetext={n === undefined ? "Empty" : `${n} ${UNIT_NAMES[unit][n === 1 ? 0 : 1]}`}
                aria-describedby={describedAll}
                aria-invalid={bad || undefined}
                aria-required={i === 0 && (ariaRequired === true || ariaRequired === "true") ? true : undefined}
                disabled={disabled}
                readOnly={readOnly}
                value={segText(unit)}
                onChange={(e) => onInput(unit, e.target.value, (e.nativeEvent as InputEvent).data ?? null)}
                onKeyDown={(e) => onKey(unit, e)}
                onPaste={(e) => onPaste(unit, e)}
                onFocus={(e) => e.currentTarget.setSelectionRange(0, e.currentTarget.value.length)}
                onMouseUp={(e) => e.currentTarget.setSelectionRange(0, e.currentTarget.value.length)}
                onBlur={() => {
                  if (entry?.unit === unit) finish();
                }}
                style={{ width: `calc(${Math.max(i === 0 ? 1 : unit === "ms" ? 3 : 2, segText(unit).length)}ch + 6px)` }}
                className={cn(
                  "h-6 rounded-[5px] bg-transparent px-[3px] text-right tabular-nums outline-none caret-transparent selection:bg-transparent",
                  "transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)",
                  "focus:bg-[color-mix(in_srgb,var(--primary)_16%,transparent)] focus:text-foreground disabled:cursor-not-allowed",
                  n === undefined && entry?.unit !== unit && "text-muted-foreground",
                )}
              />
              <span aria-hidden="true" className="pl-0.5 text-muted-foreground select-none">
                {unit}
              </span>
            </span>
          );
        })}
      </div>
      {name && <input type="hidden" name={name} value={value ?? ""} disabled={disabled} />}

      {(readback || problem) && (
        <p id={readId} className={cn("flex min-h-[18px] min-w-0 items-start gap-1.5 text-[12.5px] leading-[18px]", problem ? "text-red-600 dark:text-red-400" : "text-muted-foreground")}>
          {problem ? (
            <span key={problem} data-su-m="arrive" className="min-w-0 [overflow-wrap:anywhere]">
              {problem}
            </span>
          ) : value === null ? (
            <span>Type 1h 30m, 90m or 1:30, or step with the arrow keys.</span>
          ) : (
            <span className="min-w-0 [overflow-wrap:anywhere]">
              <span className="text-foreground">{spellDuration(value, units)}</span>
              {showIso && <span className="font-mono text-[11.5px]"> · {toIsoDuration(value)}</span>}
            </span>
          )}
        </p>
      )}

      {presets && presets.length > 0 && (
        <div role="group" aria-label="Presets" className="flex flex-wrap gap-1.5">
          {presets.map((ms) => {
            const on = value === ms;
            return (
              <button
                key={ms}
                type="button"
                aria-pressed={on}
                aria-label={spellDuration(ms, units)}
                disabled={disabled || readOnly}
                onClick={() => {
                  setEntry(null);
                  commit(ms, `${spellDuration(ms, units)}.`);
                }}
                className={cn(
                  "h-7 cursor-pointer rounded-full px-2.5 text-[12px] whitespace-nowrap tabular-nums transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) disabled:cursor-not-allowed disabled:opacity-50 pointer-coarse:h-8",
                  on ? "bg-[color-mix(in_srgb,var(--primary)_14%,transparent)] text-foreground shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--primary)_45%,transparent)]" : "text-muted-foreground shadow-[inset_0_0_0_1px_var(--border)] hover:bg-muted hover:text-foreground",
                  focusRing,
                )}
              >
                {formatDuration(ms, units)}
              </button>
            );
          })}
        </div>
      )}
      {announce && (
        <span role="status" aria-live="polite" className="sr-only">
          {spoken}
        </span>
      )}
    </div>
  );
}
