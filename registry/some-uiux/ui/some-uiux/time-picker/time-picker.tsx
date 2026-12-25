"use client";
/** @registry name="time-picker" type="ui" title="Time picker" description="A time field in segments (hours, minutes, optional seconds, AM/PM) that you type into or step with the arrow keys, plus a popover of scrolling columns. 12 or 24-hour clock from the locale, minute steps, earliest and latest times, paste of '2:30 pm', Now and Clear. Intl only." */

/**
 * Adapted from sadmann7/diceui (MIT, © 2024 Sadman Sakib) docs/registry/bases/radix/ui/time-picker.tsx @9e4685e.
 *
 * TimePicker: one time of day as "HH:mm" (or "HH:mm:ss"), the same string a native time input gives. The field is a
 * row of spin buttons, one per segment. Typing a digit fills a segment and moves on once no other digit could follow
 * ("7" is 07, "1" waits for a second digit); ":" or a space also moves on. Arrow keys step a segment (minutes by
 * `minuteStep`), Left and Right move between segments, Backspace empties one. In 12-hour mode A and P set the period.
 * The clock button opens columns of hours, minutes, seconds and AM/PM; the arrow keys move in a column and select,
 * Left and Right change column. Times outside `min` and `max` are greyed in the columns, and a typed one is marked
 * invalid with the reason beside it. The value is "" until every segment is filled.
 */

import {
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ClipboardEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { SURFACE } from "../field-class";
import { Popover } from "../popover";

/* ── Pure helpers (exported for tests) ── */

export type Period = "AM" | "PM";
export type HourCycle = 12 | 24;
export type TimeSegment = "hour" | "minute" | "second" | "period";
export interface TimeParts {
  h: number;
  m: number;
  s: number;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** "09:30" or "09:30:15" (24-hour) → parts; anything else → null. */
export function parseTime(value: string | null | undefined): TimeParts | null {
  const r = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec((value ?? "").trim());
  if (!r) return null;
  const h = Number(r[1]);
  const m = Number(r[2]);
  const s = r[3] ? Number(r[3]) : 0;
  return h > 23 || m > 59 || s > 59 ? null : { h, m, s };
}

/** Loose text people paste or type: "14:30", "2:30 pm", "2pm", "1430", "9.05", "21:30:10". Returns 24-hour parts or null. */
export function parseLooseTime(text: string): TimeParts | null {
  const t = text.trim().toLowerCase().replace(/\s+/g, " ");
  const r = /^(\d{1,2})(?:[:.h ]?(\d{2}))?(?:[:.](\d{2}))?\s*([ap])?\.?m?\.?$/.exec(t);
  if (!r) return null;
  let h = Number(r[1]);
  const m = r[2] ? Number(r[2]) : 0;
  const s = r[3] ? Number(r[3]) : 0;
  if (r[4]) {
    if (h < 1 || h > 12) return null;
    h = (h % 12) + (r[4] === "p" ? 12 : 0);
  } else if (!r[2]) return null; // a bare "9" is not a time
  return h > 23 || m > 59 || s > 59 ? null : { h, m, s };
}

/** "HH:mm", or "HH:mm:ss" with `seconds`. */
export function formatTime(t: TimeParts, seconds = false): string {
  return `${pad(t.h)}:${pad(t.m)}${seconds ? `:${pad(t.s)}` : ""}`;
}

/** 24-hour hour → the hour on a 12-hour clock and its period. 0 is 12 AM, 12 is 12 PM. */
export function to12(h: number): { h: number; period: Period } {
  return { h: h % 12 === 0 ? 12 : h % 12, period: h < 12 ? "AM" : "PM" };
}

/** 12-hour hour and period → 24-hour hour. */
export function to24(h12: number, period: Period): number {
  return (h12 % 12) + (period === "PM" ? 12 : 0);
}

export const secondsOfDay = (t: TimeParts) => t.h * 3600 + t.m * 60 + t.s;

/** Whether `locale` (or the browser's) uses a 12-hour clock. */
export function hourCycleOf(locale?: string): HourCycle {
  try {
    const hc = new Intl.DateTimeFormat(locale, { hour: "numeric" }).resolvedOptions().hourCycle;
    return hc === "h11" || hc === "h12" ? 12 : 24;
  } catch {
    return 24;
  }
}

/** "9:30 PM" on a 12-hour clock, "21:30" on a 24-hour one. */
export function timeLabel(t: TimeParts, cycle: HourCycle, seconds = false): string {
  const tail = `${pad(t.m)}${seconds ? `:${pad(t.s)}` : ""}`;
  if (cycle === 24) return `${pad(t.h)}:${tail}`;
  const x = to12(t.h);
  return `${x.h}:${tail} ${x.period}`;
}

/** "early" before `min`, "late" after `max`, else null. Unparseable bounds are ignored. */
export function timeProblem(value: string, min?: string, max?: string): "early" | "late" | null {
  const t = parseTime(value);
  if (!t) return null;
  const lo = parseTime(min);
  const hi = parseTime(max);
  if (lo && secondsOfDay(t) < secondsOfDay(lo)) return "early";
  if (hi && secondsOfDay(t) > secondsOfDay(hi)) return "late";
  return null;
}

/** The step after `cur` going `dir`, snapped to multiples of `step`, wrapping inside [lo, hi]. Empty starts at lo (up) or hi (down). */
export function stepValue(cur: number | null, dir: 1 | -1, step: number, lo: number, hi: number): number {
  const top = lo + Math.floor((hi - lo) / step) * step;
  if (cur === null) return dir === 1 ? lo : top;
  const next = dir === 1 ? lo + Math.floor((cur - lo) / step) * step + step : lo + Math.ceil((cur - lo) / step) * step - step;
  if (next > hi) return lo;
  if (next < lo) return top;
  return next;
}

/* ── Draft: what the segments show, possibly incomplete ── */

interface Draft {
  /** The shown hour: 0–23, or 1–12 on a 12-hour clock. */
  h: number | null;
  m: number | null;
  s: number | null;
  p: Period | null;
}
const EMPTY: Draft = { h: null, m: null, s: null, p: null };

function draftOf(value: string, cycle: HourCycle): Draft {
  const t = parseTime(value);
  if (!t) return EMPTY;
  if (cycle === 24) return { h: t.h, m: t.m, s: t.s, p: null };
  const x = to12(t.h);
  return { h: x.h, m: t.m, s: t.s, p: x.period };
}

function partsOf(d: Draft, cycle: HourCycle): TimeParts | null {
  if (d.h === null || d.m === null) return null;
  if (cycle === 12 && d.p === null) return null;
  return { h: cycle === 12 ? to24(d.h, d.p ?? "AM") : d.h, m: d.m, s: d.s ?? 0 };
}

const KEY: Record<Exclude<TimeSegment, "period">, "h" | "m" | "s"> = { hour: "h", minute: "m", second: "s" };
const NAME: Record<TimeSegment, string> = { hour: "Hours", minute: "Minutes", second: "Seconds", period: "AM/PM" };

/** The browser's clock, read after hydration; the server and the hydrating render use 24 hours. */
const noSubscribe = () => () => {};
function useLocaleCycle(locale: string | undefined, forced: HourCycle | undefined): HourCycle {
  const browser = useSyncExternalStore(
    noSubscribe,
    () => hourCycleOf(),
    () => 24 as HourCycle,
  );
  if (forced) return forced;
  return locale ? hourCycleOf(locale) : browser;
}

/* ── Styles ── */

const frame = cn(
  "relative flex w-full min-w-0 items-center",
  SURFACE,
  "focus-within:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_22%,transparent)]",
  "has-[[aria-invalid=true]]:shadow-[0_0_0_1px_rgb(239_68_68/0.6),0_0_0_4px_rgb(239_68_68/0.12)]",
  "has-[[aria-invalid=true]]:focus-within:shadow-[0_0_0_1.5px_rgb(239_68_68/0.95),0_0_0_4px_rgb(239_68_68/0.3)]",
);

// Same heights, radius and type as Input and Date Picker (28 / 32 / 36px, taller on touch).
const SIZE = {
  sm: "h-7 rounded-[min(8px,calc(var(--radius,1rem)*99))] ps-2 pe-0.5 text-[12.5px] pointer-coarse:h-9",
  md: "h-8 rounded-[min(9px,calc(var(--radius,1rem)*99))] ps-2.5 pe-0.5 text-[13.5px] pointer-coarse:h-10",
  lg: "h-9 rounded-[min(10px,calc(var(--radius,1rem)*99))] ps-3 pe-1 text-sm pointer-coarse:h-11",
};
const BUTTON = { sm: "size-6 rounded-[min(7px,calc(var(--radius,1rem)*99))]", md: "size-7 rounded-[min(8px,calc(var(--radius,1rem)*99))]", lg: "size-7 rounded-[min(8px,calc(var(--radius,1rem)*99))]" };

const ClockIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4">
    <circle cx="8" cy="8" r="6.25" />
    <path d="M8 4.75V8l2.25 1.5" />
  </svg>
);

/* ── Column (popover) ── */

interface ColumnOption {
  value: number | Period;
  label: string;
  disabled?: boolean;
}

function Column({
  label,
  options,
  selected,
  onPick,
  onDone,
  idBase,
}: {
  label: string;
  options: ColumnOption[];
  selected: number | Period | null;
  onPick: (v: number | Period) => void;
  onDone: () => void;
  idBase: string;
}) {
  const list = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: "", timer: undefined as ReturnType<typeof setTimeout> | undefined });
  const selIndex = options.findIndex((o) => o.value === selected);
  const [cursor, setCursor] = useState(() => (selIndex >= 0 ? selIndex : Math.max(0, options.findIndex((o) => !o.disabled))));
  // The selection moves the cursor (a pick from the field, Now, a click).
  const [seenSel, setSeenSel] = useState(selIndex);
  if (seenSel !== selIndex) {
    setSeenSel(selIndex);
    if (selIndex >= 0) setCursor(selIndex);
  }
  const optId = (i: number) => `${idBase}-${i}`;

  // Centre the selected row when the column first shows.
  useLayoutEffect(() => {
    const l = list.current;
    const row = l?.querySelector<HTMLElement>(`[id="${CSS.escape(optId(cursor))}"]`);
    if (l && row) l.scrollTop = row.offsetTop - l.clientHeight / 2 + row.offsetHeight / 2;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the cursor row in view as it moves.
  useLayoutEffect(() => {
    const l = list.current;
    const row = l?.querySelector<HTMLElement>(`[id="${CSS.escape(optId(cursor))}"]`);
    if (!l || !row) return;
    if (row.offsetTop < l.scrollTop) l.scrollTop = row.offsetTop - 4;
    else if (row.offsetTop + row.offsetHeight > l.scrollTop + l.clientHeight) l.scrollTop = row.offsetTop + row.offsetHeight - l.clientHeight + 4;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cursor]);

  const go = (i: number) => {
    const o = options[i];
    if (!o) return;
    setCursor(i);
    if (!o.disabled) onPick(o.value);
  };
  /** The next enabled row from `from`, stopping at the ends. */
  const seek = (from: number, dir: 1 | -1) => {
    for (let i = from + dir; i >= 0 && i < options.length; i += dir) if (!options[i]?.disabled) return i;
    return -1;
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const cols = [...(e.currentTarget.closest("[data-columns]")?.querySelectorAll<HTMLElement>("[role=listbox]") ?? [])];
    const at = cols.indexOf(e.currentTarget);
    let to = -2;
    switch (e.key) {
      case "ArrowDown":
        to = seek(cursor, 1);
        break;
      case "ArrowUp":
        to = seek(cursor, -1);
        break;
      case "PageDown":
        to = seek(Math.min(options.length, cursor + 4), -1);
        if (to <= cursor) to = seek(cursor, 1);
        break;
      case "PageUp":
        to = seek(Math.max(-1, cursor - 4), 1);
        if (to >= cursor || to < 0) to = seek(cursor, -1);
        break;
      case "Home":
        to = seek(-1, 1);
        break;
      case "End":
        to = seek(options.length, -1);
        break;
      case "ArrowLeft":
      case "ArrowRight": {
        e.preventDefault();
        cols[at + (e.key === "ArrowLeft" ? -1 : 1)]?.focus();
        return;
      }
      case "Enter":
      case " ":
        e.preventDefault();
        if (e.key === " ") go(cursor);
        else onDone();
        return;
      default: {
        if (e.key.length !== 1 || e.metaKey || e.ctrlKey || e.altKey) return;
        // Type-ahead: "3" jumps to 3 (or 30), "p" to PM.
        const t = typed.current;
        clearTimeout(t.timer);
        t.text += e.key.toLowerCase();
        t.timer = setTimeout(() => (t.text = ""), 700);
        const want = t.text;
        let hit = options.findIndex((o) => !o.disabled && (o.label.toLowerCase() === want || String(Number(o.label)) === want));
        if (hit < 0) hit = options.findIndex((o) => !o.disabled && (o.label.toLowerCase().startsWith(want) || String(Number(o.label)).startsWith(want)));
        if (hit >= 0) to = hit;
        else return;
      }
    }
    e.preventDefault();
    if (to >= 0) go(to);
  };

  return (
    <div
      ref={list}
      role="listbox"
      aria-label={label}
      tabIndex={0}
      aria-activedescendant={optId(cursor)}
      onKeyDown={onKey}
      className="group/col relative h-[13.5rem] w-14 overflow-y-auto overscroll-contain rounded-[min(9px,calc(var(--radius,1rem)*99))] p-1 outline-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {options.map((o, i) => {
        const on = o.value === selected;
        return (
          <div
            key={String(o.value)}
            id={optId(i)}
            role="option"
            aria-selected={on}
            aria-disabled={o.disabled || undefined}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              list.current?.focus({ preventScroll: true });
              go(i);
            }}
            className={cn(
              "grid h-8 place-items-center rounded-[min(8px,calc(var(--radius,1rem)*99))] text-[13px] tabular-nums select-none",
              on ? "bg-primary font-medium text-primary-foreground" : "text-foreground",
              o.disabled ? "cursor-not-allowed text-muted-foreground line-through decoration-muted-foreground/60" : !on && "cursor-pointer hover:bg-muted",
              i === cursor && "group-focus-visible/col:outline-solid group-focus-visible/col:outline-2 group-focus-visible/col:-outline-offset-2 group-focus-visible/col:outline-ring",
            )}
          >
            {o.label}
          </div>
        );
      })}
    </div>
  );
}

/* ── TimePicker ── */

export interface TimePickerProps {
  /** "HH:mm" (or "HH:mm:ss" with `seconds`), 24-hour; "" when empty or incomplete. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** 12 or 24-hour clock. Default: from `locale`, else the browser's (24 until hydrated). */
  hourCycle?: HourCycle;
  /** BCP 47 locale, only used to pick the clock. */
  locale?: string;
  /** Adds a seconds segment and column; the value becomes "HH:mm:ss". */
  seconds?: boolean;
  /** Minutes the arrow keys and the minute column step by. Default 1. */
  minuteStep?: number;
  /** Seconds the arrow keys and the seconds column step by. Default 1. */
  secondStep?: number;
  /** Earliest time, "HH:mm" or "HH:mm:ss". Earlier ones are greyed in the columns and marked invalid when typed. */
  min?: string;
  /** Latest time, same format. */
  max?: string;
  /** The clock button and its popover of columns. Default true. */
  picker?: boolean;
  /** Now and Clear in the popover footer. Default true. */
  footer?: boolean;
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  readOnly?: boolean;
  invalid?: boolean;
  /** id of the hour segment, for a <label for> (and Field). */
  id?: string;
  /** Submits the value with a form through a hidden input. */
  name?: string;
  /** Leading glyph inside the field. */
  icon?: ReactNode;
  className?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false";
  "aria-required"?: boolean | "true" | "false";
}

export function TimePicker({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  hourCycle,
  locale,
  seconds = false,
  minuteStep = 1,
  secondStep = 1,
  min,
  max,
  picker = true,
  footer = true,
  size = "md",
  disabled = false,
  readOnly = false,
  invalid,
  id,
  name,
  icon,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  "aria-invalid": ariaInvalid,
  "aria-required": ariaRequired,
}: TimePickerProps) {
  const cycle = useLocaleCycle(locale, hourCycle);
  const mStep = Math.max(1, Math.min(30, Math.round(minuteStep)));
  const sStep = Math.max(1, Math.min(30, Math.round(secondStep)));
  const [own, setOwn] = useState(defaultValue);
  const value = valueProp ?? own;
  const [draft, setDraft] = useState<Draft>(() => draftOf(value, cycle));
  const [seen, setSeen] = useState({ value, cycle });
  if (seen.value !== value || seen.cycle !== cycle) {
    setSeen({ value, cycle });
    const cur = partsOf(draft, seen.cycle);
    if (seen.cycle !== cycle || (cur ? formatTime(cur, seconds) : "") !== value) setDraft(draftOf(value, cycle));
  }
  const [typing, setTyping] = useState<{ seg: TimeSegment; text: string } | null>(null);
  const [open, setOpen] = useState(false);
  const group = useRef<HTMLDivElement>(null);
  const base = useId();
  const firstId = id ?? `${base}-hour`;
  const problemId = `${base}-problem`;
  const refs = useRef<Partial<Record<TimeSegment, HTMLInputElement | null>>>({});
  const button = useRef<HTMLButtonElement>(null);

  const segments: TimeSegment[] = ["hour", "minute", ...(seconds ? (["second"] as const) : []), ...(cycle === 12 ? (["period"] as const) : [])];
  const limits = (seg: Exclude<TimeSegment, "period">) => (seg === "hour" ? (cycle === 12 ? { lo: 1, hi: 12 } : { lo: 0, hi: 23 }) : { lo: 0, hi: 59 });

  const problem = timeProblem(value, min, max);
  const lo = parseTime(min);
  const hi = parseTime(max);
  const bad = !!problem || !!invalid || ariaInvalid === true || ariaInvalid === "true";
  const problemText = problem === "early" && lo ? `Earliest ${timeLabel(lo, cycle, seconds)}` : problem === "late" && hi ? `Latest ${timeLabel(hi, cycle, seconds)}` : "";

  /* Name the group like the field: aria-label, else the <label for> text (Field). Written to the DOM: it is read, not rendered. */
  useLayoutEffect(() => {
    const g = group.current;
    if (!g || ariaLabel || labelledBy) return;
    g.setAttribute("aria-label", document.querySelector(`label[for="${CSS.escape(firstId)}"]`)?.textContent?.replace("*", "").trim() || "Time");
  }, [ariaLabel, labelledBy, firstId]);

  /* The focused segment's text stays fully selected, so the next key replaces it. */
  useLayoutEffect(() => {
    const el = document.activeElement;
    if (el instanceof HTMLInputElement && Object.values(refs.current).includes(el)) el.setSelectionRange(0, el.value.length);
  });

  const emit = (next: Draft) => {
    const p = partsOf(next, cycle);
    const v = p ? formatTime(p, seconds) : "";
    if (v === value) return;
    if (valueProp === undefined) setOwn(v);
    onValueChange?.(v);
  };

  /** Apply a change: a 12-hour clock assumes AM until told otherwise; seconds start at 00 once hours and minutes are in. */
  const patch = (p: Partial<Draft>) => {
    const next = { ...draft, ...p };
    if (cycle === 12 && next.h !== null && next.p === null) next.p = "AM";
    if (seconds && next.h !== null && next.m !== null && next.s === null) next.s = 0;
    setDraft(next);
    emit(next);
  };

  const setParts = (t: TimeParts | null) => {
    const next = t ? draftOf(formatTime(t, true), cycle) : EMPTY;
    setDraft(next);
    emit(next);
  };

  const focusSeg = (seg: TimeSegment | undefined) => {
    const el = seg ? refs.current[seg] : null;
    if (!el) return;
    el.focus();
    el.setSelectionRange(0, el.value.length);
  };
  const neighbour = (seg: TimeSegment, dir: 1 | -1) => segments[segments.indexOf(seg) + dir];

  const typeDigit = (seg: Exclude<TimeSegment, "period">, d: string) => {
    const { lo: low, hi: high } = limits(seg);
    const prev = typing?.seg === seg ? typing.text : "";
    let text = prev + d;
    if (Number(text) > high) text = d;
    const n = Number(text);
    if (text.length === 2 || n * 10 > high) {
      setTyping(null);
      const v = seg === "hour" && cycle === 12 && n === 0 ? 12 : Math.min(high, Math.max(low, n));
      patch({ [KEY[seg]]: v });
      focusSeg(neighbour(seg, 1));
    } else {
      setTyping({ seg, text });
      if (n >= low) patch({ [KEY[seg]]: n });
    }
  };

  const setPeriod = (p: Period | null) => patch({ p });

  const clearSeg = (seg: TimeSegment) => {
    setTyping(null);
    if (seg === "period") return patch({ p: null });
    patch({ [KEY[seg]]: null });
  };

  const onSegKey = (seg: TimeSegment, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.metaKey || e.ctrlKey) return; // copy, paste, select all, browser shortcuts
    const k = e.key;
    if (k === "ArrowLeft" || k === "ArrowRight") {
      e.preventDefault();
      setTyping(null);
      return focusSeg(neighbour(seg, k === "ArrowLeft" ? -1 : 1));
    }
    if (k === "ArrowDown" && e.altKey && picker) {
      e.preventDefault();
      return setOpen(true);
    }
    if (readOnly) return;
    if (k === "Backspace" || k === "Delete") {
      e.preventDefault();
      const empty = seg === "period" ? draft.p === null : draft[KEY[seg]] === null && typing?.seg !== seg;
      if (empty && k === "Backspace") return focusSeg(neighbour(seg, -1));
      return clearSeg(seg);
    }
    if (k === ":" || k === "." || k === "," || k === " " || k === "/") {
      e.preventDefault();
      setTyping(null);
      return focusSeg(neighbour(seg, 1));
    }
    if (seg === "period") {
      const c = k.toLowerCase();
      if (c === "a" || c === "p") {
        e.preventDefault();
        return setPeriod(c === "a" ? "AM" : "PM");
      }
      if (k === "ArrowUp" || k === "ArrowDown") {
        e.preventDefault();
        return setPeriod(draft.p === "AM" ? "PM" : draft.p === "PM" ? "AM" : k === "ArrowUp" ? "AM" : "PM");
      }
      if (k === "Home" || k === "End") {
        e.preventDefault();
        return setPeriod(k === "Home" ? "AM" : "PM");
      }
      if (k.length === 1) e.preventDefault();
      return;
    }
    if (/^\d$/.test(k)) {
      e.preventDefault();
      return typeDigit(seg, k);
    }
    const { lo: low, hi: high } = limits(seg);
    const step = seg === "minute" ? mStep : seg === "second" ? sStep : 1;
    const cur = draft[KEY[seg]];
    let next: number | null = null;
    if (k === "ArrowUp" || k === "ArrowDown") next = stepValue(cur, k === "ArrowUp" ? 1 : -1, step, low, high);
    else if ((k === "PageUp" || k === "PageDown") && seg !== "hour") {
      const big = Math.max(step, Math.ceil(10 / step) * step);
      next = stepValue(cur, k === "PageUp" ? 1 : -1, big, low, high);
    } else if (k === "Home") next = low;
    else if (k === "End") next = low + Math.floor((high - low) / step) * step;
    if (next !== null) {
      e.preventDefault();
      setTyping(null);
      return patch({ [KEY[seg]]: next });
    }
    if (k.length === 1 && !e.altKey) e.preventDefault(); // letters never land in a number segment
  };

  /** Mobile keyboards send "Unidentified" keys: read the character that was inserted instead. */
  const onSegInput = (seg: TimeSegment, text: string, data: string | null) => {
    if (readOnly) return;
    const ch = (data ?? text).slice(-1);
    if (!ch) return clearSeg(seg);
    if (seg === "period") {
      const c = ch.toLowerCase();
      if (c === "a" || c === "p") setPeriod(c === "a" ? "AM" : "PM");
      return;
    }
    if (/\d/.test(ch)) typeDigit(seg, ch);
    else if (/[:., ]/.test(ch)) focusSeg(neighbour(seg, 1));
  };

  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    if (readOnly) return;
    const t = parseLooseTime(e.clipboardData.getData("text"));
    e.preventDefault();
    if (t) setParts(t);
  };

  /* Column options. A row is greyed when every time it stands for falls outside min/max. */
  const outside = (from: number, to: number) => (lo ? to < secondsOfDay(lo) : false) || (hi ? from > secondsOfDay(hi) : false);
  const h24 = (shown: number, period: Period | null) => (cycle === 12 ? to24(shown, period ?? "AM") : shown);
  const hourOptions: ColumnOption[] = useMemo(() => {
    const list = cycle === 12 ? [12, ...Array.from({ length: 11 }, (_, i) => i + 1)] : Array.from({ length: 24 }, (_, i) => i);
    return list.map((h) => {
      const hh = h24(h, draft.p);
      return { value: h, label: pad(h), disabled: outside(hh * 3600, hh * 3600 + 3599) };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cycle, draft.p, min, max]);
  const stepped = (step: number, cur: number | null) => {
    const list = Array.from({ length: Math.ceil(60 / step) }, (_, i) => i * step);
    if (cur !== null && !list.includes(cur)) list.splice(list.findIndex((v) => v > cur) >>> 0, 0, cur);
    return list;
  };
  const minuteOptions: ColumnOption[] = stepped(mStep, draft.m).map((m) => {
    const hh = draft.h === null ? null : h24(draft.h, draft.p);
    return { value: m, label: pad(m), disabled: hh !== null && outside(hh * 3600 + m * 60, hh * 3600 + m * 60 + 59) };
  });
  const secondOptions: ColumnOption[] = stepped(sStep, draft.s).map((s) => {
    const hh = draft.h === null || draft.m === null ? null : h24(draft.h, draft.p) * 3600 + draft.m * 60;
    return { value: s, label: pad(s), disabled: hh !== null && outside(hh + s, hh + s) };
  });
  const periodOptions: ColumnOption[] = [
    { value: "AM", label: "AM", disabled: outside(0, 12 * 3600 - 1) },
    { value: "PM", label: "PM", disabled: outside(12 * 3600, 24 * 3600 - 1) },
  ];

  const pickColumn = (seg: TimeSegment, v: number | Period) => {
    setTyping(null);
    if (seg === "period") return setPeriod(v as Period);
    const p: Partial<Draft> = { [KEY[seg]]: v as number };
    // Picking an hour from the list fills the minutes with :00 so the time is usable straight away.
    if (seg === "hour" && draft.m === null) p.m = 0;
    patch(p);
  };

  const now = () => {
    const d = new Date();
    setTyping(null);
    setParts({ h: d.getHours(), m: Math.floor(d.getMinutes() / mStep) * mStep, s: seconds ? Math.floor(d.getSeconds() / sStep) * sStep : 0 });
  };

  const close = () => {
    setOpen(false);
    button.current?.focus();
  };

  const hasValue = draft.h !== null || draft.m !== null || draft.s !== null || draft.p !== null;

  const segText = (seg: TimeSegment) => {
    if (typing?.seg === seg) return typing.text.padStart(2, "0");
    if (seg === "period") return draft.p ?? "--";
    const v = draft[KEY[seg]];
    return v === null ? "--" : pad(v);
  };

  const valueText = (seg: TimeSegment) => {
    if (seg === "period") return draft.p ?? "Empty";
    const v = draft[KEY[seg]];
    return v === null ? "Empty" : pad(v);
  };

  // Clicking the frame (not a segment or the button) puts focus in the first empty segment.
  const onFrameDown = (e: MouseEvent<HTMLDivElement>) => {
    const t = e.target as HTMLElement;
    if (disabled || t.closest("input, button")) return;
    e.preventDefault();
    const firstEmpty = segments.find((s) => (s === "period" ? draft.p === null : draft[KEY[s]] === null));
    focusSeg(firstEmpty ?? segments[0]);
  };

  const describedByAll = [describedBy, problemText ? problemId : undefined].filter(Boolean).join(" ") || undefined;
  const pickerLabel = "Choose a time";

  return (
    <div
      ref={group}
      role="group"
      aria-label={labelledBy ? undefined : ariaLabel}
      aria-labelledby={labelledBy}
      aria-describedby={describedByAll}
      aria-disabled={disabled || undefined}
      onMouseDown={onFrameDown}
      className={cn(frame, SIZE[size], disabled ? "cursor-not-allowed opacity-50" : "cursor-text", className)}
    >
      {icon && (
        <span aria-hidden="true" className="me-1.5 ms-0.5 grid flex-none text-muted-foreground [&>svg]:size-4">
          {icon}
        </span>
      )}
      {/* Clock times read left to right in every script (14:30, never 30:14), so the segments, and the arrow keys that
          walk them, stay LTR on an RTL page; the icon, the problem text and the button follow the page. */}
      <span dir="ltr" className="flex items-center tabular-nums">
        {segments.map((seg, i) => (
          <span key={seg} className="flex items-center">
            {i > 0 && (
              <span aria-hidden="true" className={cn("select-none text-muted-foreground", seg === "period" ? "w-0.5" : "")}>
                {seg === "period" ? "" : ":"}
              </span>
            )}
            <input
              ref={(el) => void (refs.current[seg] = el)}
              id={seg === "hour" ? firstId : undefined}
              type="text"
              role="spinbutton"
              inputMode={seg === "period" ? "text" : "numeric"}
              enterKeyHint="next"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              translate="no"
              aria-label={NAME[seg]}
              aria-valuenow={seg === "period" ? undefined : (draft[KEY[seg]] ?? undefined)}
              aria-valuemin={seg === "period" ? undefined : limits(seg).lo}
              aria-valuemax={seg === "period" ? undefined : limits(seg).hi}
              aria-valuetext={valueText(seg)}
              aria-describedby={describedByAll}
              aria-invalid={bad || undefined}
              aria-required={seg === "hour" && (ariaRequired === true || ariaRequired === "true") ? true : undefined}
              disabled={disabled}
              readOnly={readOnly}
              value={segText(seg)}
              onChange={(e) => onSegInput(seg, e.target.value, (e.nativeEvent as InputEvent).data ?? null)}
              onKeyDown={(e) => onSegKey(seg, e)}
              onPaste={onPaste}
              onFocus={(e) => e.currentTarget.setSelectionRange(0, e.currentTarget.value.length)}
              onBlur={() => setTyping((t) => (t?.seg === seg ? null : t))}
              onMouseUp={(e) => e.currentTarget.setSelectionRange(0, e.currentTarget.value.length)}
              className={cn(
                "h-6 rounded-[5px] bg-transparent px-0.5 text-center outline-none caret-transparent selection:bg-transparent",
                "transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)",
                "focus:bg-[color-mix(in_srgb,var(--primary)_16%,transparent)] focus:text-foreground",
                "disabled:cursor-not-allowed",
                seg === "period" ? "w-[max(1.5rem,calc(2.6ch+4px))]" : "w-[max(1.5rem,calc(2ch+4px))]",
                segText(seg) === "--" && "text-muted-foreground",
              )}
            />
          </span>
        ))}
      </span>
      <span className="min-w-1 flex-1" />
      <span id={problemId} aria-live="polite" className="ms-2 min-w-0 truncate text-[12.5px] text-red-600 dark:text-red-400">
        {problemText}
      </span>
      {picker && (
        <Popover
          open={open}
          onOpenChange={setOpen}
          align="end"
          aria-label={pickerLabel}
          className="min-w-0 p-0"
          trigger={
            <button
              ref={button}
              type="button"
              disabled={disabled || readOnly}
              aria-label={pickerLabel}
              className={cn(
                "ms-1 grid flex-none cursor-pointer place-items-center text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground disabled:pointer-events-none",
                BUTTON[size],
                focusRing,
              )}
            >
              <ClockIcon />
            </button>
          }
        >
          {open && (
            <div className="flex flex-col">
              <div data-columns dir="ltr" className="flex justify-center gap-1 p-1.5">
                <Column idBase={`${base}-ch`} label="Hours" options={hourOptions} selected={draft.h} onPick={(v) => pickColumn("hour", v)} onDone={close} />
                <Column idBase={`${base}-cm`} label="Minutes" options={minuteOptions} selected={draft.m} onPick={(v) => pickColumn("minute", v)} onDone={close} />
                {seconds && <Column idBase={`${base}-cs`} label="Seconds" options={secondOptions} selected={draft.s} onPick={(v) => pickColumn("second", v)} onDone={close} />}
                {cycle === 12 && <Column idBase={`${base}-cp`} label="AM/PM" options={periodOptions} selected={draft.p} onPick={(v) => pickColumn("period", v)} onDone={close} />}
              </div>
              {footer && (
                <div className="flex items-center gap-1 border-t px-1.5 py-1.5">
                  <button
                    type="button"
                    onClick={now}
                    className={cn("h-7 cursor-pointer rounded-[min(8px,calc(var(--radius,1rem)*99))] px-2.5 text-[12.5px] text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground", focusRing)}
                  >
                    Now
                  </button>
                  <button
                    type="button"
                    disabled={!hasValue}
                    onClick={() => setParts(null)}
                    className={cn(
                      "h-7 cursor-pointer rounded-[min(8px,calc(var(--radius,1rem)*99))] px-2.5 text-[12.5px] text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground disabled:cursor-default disabled:opacity-45 disabled:hover:bg-transparent",
                      focusRing,
                    )}
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={close}
                    className={cn("ms-auto h-7 cursor-pointer rounded-[min(8px,calc(var(--radius,1rem)*99))] bg-foreground px-3 text-[12.5px] font-medium text-background transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) hover:opacity-90", focusRing)}
                  >
                    Done
                  </button>
                </div>
              )}
            </div>
          )}
        </Popover>
      )}
      {name && <input type="hidden" name={name} value={value} />}
    </div>
  );
}

export default TimePicker;
