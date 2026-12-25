"use client";

/**
 * DateReel: a moment picked on turning drums, the way a phone sets an alarm. Each column is a reel of entries laid on
 * a cylinder (an entry's height follows sin(θ) and its squash cos(θ)), turned by dragging, flicking, the
 * wheel, a tap on an entry or the keyboard, and it always comes to rest on an entry inside the lens. A line above
 * says the moment in plain words while the reels turn; a preset chip sends all of them to its moment, and a confirm
 * button (when onConfirm is given) shows its own pending, done and failed states. Reels repaint recycled nodes from one spring each,
 * so React renders only when the centred entry changes.
 */

import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type Ref } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { createSpring, type SpringHandle } from "@/lib/some-uiux/motion";
import { releaseVelocity, rubberBand } from "@/lib/some-uiux/motion-utils";
import { Button } from "@/components/ui/some-uiux/button";

export type DateReelMode = "datetime" | "date" | "time";

export interface DateReelPreset {
  label: string;
  /** A fixed moment, or one worked out from `today` (start of the reference day). */
  value: Date | ((referenceDay: Date) => Date);
}

export interface DateReelLabels {
  /** Reel names, spoken by screen readers. */
  hour?: string;
  minute?: string;
  period?: string;
  day?: string;
  month?: string;
  date?: string;
  year?: string;
  /** Joins the day and the time in the read-back line: "Tomorrow at 7:30 AM". */
  at?: string;
  presets?: string;
  confirm?: string;
  pending?: string;
  done?: string;
  failed?: string;
}

export interface DateReelProps {
  /** Which reels show: day + hour + minute (+ AM/PM), month + date + year, or the time alone. */
  mode?: DateReelMode;
  value?: Date;
  /** Starting moment when uncontrolled. Give a constant Date here: server and browser must draw identical reels. */
  defaultValue?: Date;
  /** Fires once every reel is still and the moment differs from the last one reported. */
  onChange?: (value: Date) => void;
  /** Start of the reference day, for Today, Tomorrow and "in 5 days". Defaults to the day of the first value. */
  today?: Date;
  /** First selectable day. Defaults to a week before today (120 years in date mode). */
  minDate?: Date;
  /** Last selectable day. Defaults to 180 days after today (5 years in date mode). */
  maxDate?: Date;
  minuteStep?: 1 | 5 | 10 | 15 | 30;
  /** 12 shows an AM/PM reel. Defaults to the locale's clock. */
  hourCycle?: 12 | 24;
  locale?: string;
  /** Quick picks under the reels; the one matching the value shows pressed. */
  presets?: DateReelPreset[];
  /** Small heading above the read-back line. */
  title?: string;
  /** Shows a confirm button; a returned promise drives its pending state, then done or failed. */
  onConfirm?: (value: Date) => void | Promise<void>;
  labels?: DateReelLabels;
  /** Accessible name of the picker. */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

type ReelId = "hour" | "minute" | "period" | "day" | "month" | "date" | "year";

interface ReelSpec {
  id: ReelId;
  name: string;
  count: number;
  wrap: boolean;
  /** What the reel shows for entry i. */
  label: (i: number) => string;
  /** What a screen reader hears for entry i. */
  text: (i: number) => string;
  /** Entries that exist on the reel but are not a real date (the 31st of a 30-day month). */
  invalid?: (i: number) => boolean;
  page: number;
  /** Width of the reel. */
  className: string;
  /** How entries sit in it. */
  align: "justify-start" | "justify-center" | "justify-end";
}

interface ReelHandle {
  spinTo(index: number, instant?: boolean): void;
  /** Where the reel will rest, as an entry index. */
  readonly target: number;
  /** The entry in the lens right now. */
  readonly centred: number;
  readonly busy: boolean;
  focus(): void;
  repaint(): void;
}

const DEFAULTS: Required<DateReelLabels> = {
  day: "Day",
  month: "Month",
  date: "Date",
  year: "Year",
  hour: "Hour",
  minute: "Minute",
  period: "AM or PM",
  at: "at",
  presets: "Quick picks",
  confirm: "Confirm",
  pending: "Saving",
  done: "Saved",
  failed: "Try again",
};

const DAY_MS = 86_400_000;
/* Entries are drawn from data-label through ::before: they are a picture of the reel (aria-hidden, faded by design),
   and the spinbutton's aria-valuetext carries the value, so no faded text node is left for contrast checks to read. */
/** Entries painted each side of the centre: an angle of a third of a radian per entry reaches 90 degrees at 4.7. */
const HALF = 5;
const STEP = 1 / 3;
const FALLBACK = new Date(2027, 0, 4, 9, 0);

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const dayIndex = (d: Date) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY_MS);
const mod = (n: number, m: number) => ((n % m) + m) % m;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const daysIn = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
const pad = (n: number) => String(n).padStart(2, "0");
const upperFirst = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1);

function localeCycle(locale: string): 12 | 24 {
  try {
    const h = new Intl.DateTimeFormat(locale, { hour: "numeric" }).resolvedOptions().hourCycle;
    return h === "h11" || h === "h12" ? 12 : 24;
  } catch {
    return 12;
  }
}

/** 7:30 PM on a 12-hour clock; 07:30 on a 24-hour one, whatever the locale would pad. */
function timeFormat(locale: string, cycle: 12 | 24) {
  return new Intl.DateTimeFormat(locale, cycle === 12 ? { hour: "numeric", minute: "2-digit", hour12: true } : { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
}

/** The read-back line: "Tomorrow at 7:30 AM", "In 9 days", "Sat, May 8 at 18:00", or the time alone. */
function readBack(at: Date, today: Date, mode: DateReelMode, locale: string, cycle: 12 | 24, joiner: string): { headline: string; full: string } {
  const time = timeFormat(locale, cycle).format(at);
  const diff = dayIndex(at) - dayIndex(today);
  const near = Math.abs(diff) <= 13;
  const day = near ? upperFirst(new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(diff, "day")) : new Intl.DateTimeFormat(locale, { weekday: "short", month: "short", day: "numeric", year: at.getFullYear() === today.getFullYear() ? undefined : "numeric" }).format(at);
  const full = new Intl.DateTimeFormat(locale, { weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(at);
  if (mode === "time") return { headline: time, full: "" };
  if (mode === "date") {
    const date = new Intl.DateTimeFormat(locale, { month: "long", day: "numeric", year: "numeric" }).format(at);
    const weekday = new Intl.DateTimeFormat(locale, { weekday: "long" }).format(at);
    return { headline: date, full: near ? `${weekday}, ${day.toLocaleLowerCase(locale)}` : weekday };
  }
  return { headline: `${day} ${joiner} ${time}`, full };
}

/* ── One reel ───────────────────────────────────────────────────────────────────────────────────────────────────── */

interface ReelProps {
  spec: ReelSpec;
  initial: number;
  /** Index currently centred, for aria (rendered by the parent). */
  shown: number;
  ref: Ref<ReelHandle>;
  onCentered: (index: number) => void;
  onRest: () => void;
  onTurn: () => void;
  onMove: (dir: -1 | 1) => void;
}

/** Placement of a node `off` rows from the centre, as a fraction of a row for y. */
function place(off: number) {
  const a = off * STEP;
  const visible = Math.abs(a) < Math.PI / 2;
  const c = Math.cos(a);
  return { visible, y: Math.sin(a) / STEP, scale: Math.max(0, c), opacity: visible ? Math.pow(Math.max(0, c), 2.2) : 0 };
}

function slotStyle(off: number, invalid: boolean): CSSProperties {
  const p = place(off);
  return {
    transform: `translateY(calc(${p.y.toFixed(4)} * var(--su-reel-row))) scaleY(${p.scale.toFixed(4)})`,
    opacity: p.visible ? Number((p.opacity * (invalid ? 0.35 : 1)).toFixed(3)) : 0,
  };
}

function Reel({ spec, initial, shown, ref, onCentered, onRest, onTurn, onMove }: ReelProps) {
  const el = useRef<HTMLDivElement>(null);
  const slots = useRef<(HTMLSpanElement | null)[]>([]);
  const spring = useRef<SpringHandle | null>(null);
  const pos = useRef(initial);
  const centred = useRef(initial);
  const drag = useRef<{ id: number; y: number; from: number; moved: boolean; samples: { x: number; t: number }[] } | null>(null);
  const wheel = useRef({ acc: 0, timer: 0 });
  const typed = useRef({ text: "", timer: 0 });
  const live = useRef({ spec, onCentered, onRest, onTurn });
  useLayoutEffect(() => {
    live.current = { spec, onCentered, onRest, onTurn };
  });

  const normal = useCallback((i: number) => {
    const s = live.current.spec;
    return s.wrap ? mod(i, s.count) : clamp(i, 0, s.count - 1);
  }, []);

  const paint = useCallback(
    (p: number) => {
      const s = live.current.spec;
      pos.current = p;
      const centre = Math.round(p);
      for (let k = -HALF; k <= HALF; k++) {
        const node = slots.current[k + HALF];
        if (!node) continue;
        const i = centre + k;
        const inRange = s.wrap || (i >= 0 && i < s.count);
        const real = s.wrap ? mod(i, s.count) : i;
        if (!inRange) {
          node.style.opacity = "0";
          continue;
        }
        const text = s.label(real);
        if (node.dataset.label !== text) node.dataset.label = text;
        const st = slotStyle(i - p, s.invalid?.(real) ?? false);
        node.style.transform = String(st.transform);
        node.style.opacity = String(st.opacity);
        if (k === 0) node.setAttribute("data-centre", "");
        else node.removeAttribute("data-centre");
      }
      const now = normal(centre);
      if (now !== centred.current) {
        centred.current = now;
        live.current.onCentered(now);
      }
    },
    [normal],
  );

  useLayoutEffect(() => {
    const sp = createSpring(initial, {
      config: { stiffness: 210, damping: 29, rest: 0.002 },
      onUpdate: paint,
      onRest: () => live.current.onRest(),
    });
    spring.current = sp;
    sp.jump(initial);
    return () => sp.stop();
    // The spring is made once per mount; the parent remounts the reel when its entries change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const settleTo = useCallback(
    (raw: number, velocity?: number) => {
      const s = live.current.spec;
      const sp = spring.current;
      if (!sp) return;
      const target = s.wrap ? raw : clamp(raw, 0, s.count - 1);
      sp.set(target, velocity === undefined ? undefined : { velocity });
    },
    [],
  );

  useImperativeHandle(
    ref,
    () => ({
      spinTo(index, instant) {
        const s = live.current.spec;
        const sp = spring.current;
        if (!sp) return;
        let to = index;
        if (s.wrap) {
          const base = Math.round(sp.running ? sp.target : pos.current);
          let d = mod(index - base, s.count);
          if (d > s.count / 2) d -= s.count;
          to = base + d;
        }
        if (instant) {
          sp.jump(to);
          live.current.onRest();
        } else settleTo(to);
      },
      get target() {
        const sp = spring.current;
        return normal(Math.round(sp ? (sp.running ? sp.target : pos.current) : pos.current));
      },
      get centred() {
        return centred.current;
      },
      get busy() {
        return Boolean(spring.current?.running || drag.current || wheel.current.timer);
      },
      focus() {
        el.current?.focus();
      },
      repaint() {
        paint(pos.current);
      },
    }),
    [normal, paint, settleTo],
  );

  /** One step of n entries from where the reel is heading, so pressing twice quickly moves two entries. */
  const stepBy = (n: number) => {
    const sp = spring.current;
    if (!sp) return;
    live.current.onTurn();
    const base = Math.round(sp.running ? sp.target : pos.current);
    settleTo(base + n);
  };

  const jumpTo = (index: number) => {
    live.current.onTurn();
    const s = live.current.spec;
    const sp = spring.current;
    if (!sp) return;
    if (!s.wrap) return settleTo(index);
    const base = Math.round(sp.running ? sp.target : pos.current);
    let d = mod(index - base, s.count);
    if (d > s.count / 2) d -= s.count;
    settleTo(base + d);
  };

  // Wheel and trackpad: a non-passive listener on the reel only, so the page keeps scrolling everywhere else.
  useEffect(() => {
    const node = el.current;
    if (!node) return;
    const w = wheel.current;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const sp = spring.current;
      if (!sp || drag.current) return;
      w.acc += e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      const n = Math.trunc(w.acc / 28);
      if (n !== 0) {
        w.acc -= n * 28;
        live.current.onTurn();
        const s = live.current.spec;
        const base = Math.round(sp.running ? sp.target : pos.current);
        const to = s.wrap ? base + n : clamp(base + n, 0, s.count - 1);
        sp.set(to);
      }
      window.clearTimeout(w.timer);
      w.timer = window.setTimeout(() => {
        w.timer = 0;
        w.acc = 0;
        if (!spring.current?.running) live.current.onRest();
      }, 160);
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      node.removeEventListener("wheel", onWheel);
      window.clearTimeout(w.timer);
      w.timer = 0;
    };
  }, []);

  useEffect(() => {
    const t = typed.current;
    return () => window.clearTimeout(t.timer);
  }, []);

  const rowPx = () => {
    const node = el.current;
    if (!node) return 36;
    return parseFloat(getComputedStyle(node).getPropertyValue("--su-reel-row")) || 36;
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || drag.current) return;
    spring.current?.stop();
    live.current.onTurn();
    drag.current = { id: e.pointerId, y: e.clientY, from: pos.current, moved: false, samples: [{ x: pos.current, t: e.timeStamp }] };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.abs(dy) < 4) return;
    d.moved = true;
    const row = rowPx();
    const s = live.current.spec;
    let p = d.from - dy / row;
    if (!s.wrap) {
      if (p < 0) p = -rubberBand(-p * row, row * 1.4) / row;
      else if (p > s.count - 1) p = s.count - 1 + rubberBand((p - s.count + 1) * row, row * 1.4) / row;
    }
    paint(p);
    d.samples.push({ x: p, t: e.timeStamp });
    if (d.samples.length > 12) d.samples.shift();
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    const sp = spring.current;
    if (!sp) return;
    if (!d.moved) {
      // A tap: turn the tapped entry into the lens. The pointer is captured, so the entry comes from the tap's height
      // on the cylinder (y = sin(angle) / STEP rows) rather than from the event target.
      const box = e.currentTarget.getBoundingClientRect();
      const rows = (e.clientY - (box.top + box.height / 2)) / rowPx();
      const off = Math.asin(clamp(rows * STEP, -1, 1)) / STEP;
      sp.jump(pos.current);
      settleTo(Math.round(pos.current + off));
      return;
    }
    // Entries per second at release; the throw lands on the entry its speed carries it to, then the spring takes over.
    const v = releaseVelocity(d.samples, e.timeStamp) * 1000;
    const land = Math.round(pos.current + clamp(v, -40, 40) * 0.22);
    sp.jump(pos.current);
    settleTo(land, v);
  };
  const onPointerCancel = (e: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.id !== e.pointerId) return;
    drag.current = null;
    spring.current?.jump(pos.current);
    settleTo(Math.round(pos.current));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const s = live.current.spec;
    const k = e.key;
    // Spinbutton keys: Up and Page Up go to the next (later) entry, which rolls up into the lens from below.
    if (k === "ArrowUp") stepBy(1);
    else if (k === "ArrowDown") stepBy(-1);
    else if (k === "PageUp") stepBy(s.page);
    else if (k === "PageDown") stepBy(-s.page);
    else if (k === "Home") jumpTo(0);
    else if (k === "End") jumpTo(s.count - 1);
    else if (k === "ArrowLeft") onMove(-1);
    else if (k === "ArrowRight") onMove(1);
    else if (k.length === 1 && /[\p{L}\p{N}]/u.test(k) && !e.metaKey && !e.ctrlKey && !e.altKey) {
      // Type to jump: "4" finds 4 o'clock, "45" the 45th minute, "p" PM, "ju" June.
      const t = typed.current;
      window.clearTimeout(t.timer);
      t.text += k.toLocaleLowerCase();
      t.timer = window.setTimeout(() => (t.text = ""), 800);
      const from = centred.current;
      const norm = (x: string) => x.toLocaleLowerCase().replace(/^0+(?=\d)/, "");
      const want = norm(t.text);
      for (let n = 0; n < s.count; n++) {
        const i = mod(from + n, s.count);
        if (norm(s.label(i)).startsWith(want)) {
          jumpTo(i);
          break;
        }
      }
    } else return;
    e.preventDefault();
  };

  return (
    <div
      ref={el}
      role="spinbutton"
      tabIndex={0}
      aria-label={spec.name}
      aria-valuenow={shown}
      aria-valuemin={spec.wrap ? undefined : 0}
      aria-valuemax={spec.wrap ? undefined : spec.count - 1}
      aria-valuetext={spec.text(shown)}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      className={cn("group/reel relative h-full cursor-grab touch-pan-x select-none rounded-lg active:cursor-grabbing", focusRing, spec.className)}
    >
      {Array.from({ length: HALF * 2 + 1 }, (_, n) => {
        const i = initial + n - HALF;
        const inRange = spec.wrap || (i >= 0 && i < spec.count);
        const real = spec.wrap ? mod(i, spec.count) : i;
        return (
          <span
            key={n}
            ref={(node) => {
              slots.current[n] = node;
            }}
            aria-hidden="true"
            data-centre={n === HALF ? "" : undefined}
            data-label={inRange ? spec.label(real) : ""}
            style={inRange ? slotStyle(i - initial, spec.invalid?.(real) ?? false) : { opacity: 0 }}
            className={cn(
              "absolute inset-x-0 top-1/2 -mt-[calc(var(--su-reel-row)/2)] flex h-(--su-reel-row) items-center whitespace-nowrap before:content-[attr(data-label)] tabular-nums text-muted-foreground will-change-transform data-centre:text-foreground group-focus-visible/reel:data-centre:text-primary",
              spec.align,
            )}
          />
        );
      })}
    </div>
  );
}

/* ── Picker ─────────────────────────────────────────────────────────────────────────────────────────────────────── */

type ConfirmState = "idle" | "pending" | "done" | "failed";

export function DateReel({
  mode = "datetime",
  value,
  defaultValue,
  onChange,
  today: todayProp,
  minDate,
  maxDate,
  minuteStep = 15,
  hourCycle,
  locale = "en-US",
  presets,
  title,
  onConfirm,
  labels: labelsProp,
  label = "Date and time",
  className,
  style,
}: DateReelProps) {
  const labels = { ...DEFAULTS, ...labelsProp };
  const cycle = hourCycle ?? localeCycle(locale);
  const [inner, setInner] = useState<Date>(() => value ?? defaultValue ?? (todayProp ? new Date(todayProp.getFullYear(), todayProp.getMonth(), todayProp.getDate(), 9) : FALLBACK));
  const current = value ?? inner;
  const [first] = useState(current);
  const today = useMemo(() => startOfDay(todayProp ?? first), [todayProp, first]);
  const lo = useMemo(() => startOfDay(minDate ?? new Date(today.getFullYear() - (mode === "date" ? 120 : 0), today.getMonth(), today.getDate() - (mode === "date" ? 0 : 7))), [minDate, today, mode]);
  const hi = useMemo(() => startOfDay(maxDate ?? new Date(today.getFullYear() + (mode === "date" ? 5 : 0), today.getMonth(), today.getDate() + (mode === "date" ? 0 : 180))), [maxDate, today, mode]);
  const step = minuteStep;

  // The moment the reels are composing: the centred entries while turning, the value at rest.
  const [draft, setDraft] = useState<Date>(current);
  const reels = useRef<Map<ReelId, ReelHandle>>(new Map());
  const userTurn = useRef(false);
  const lastCommitted = useRef(current.getTime());
  const [announce, setAnnounce] = useState("");
  const [confirm, setConfirm] = useState<ConfirmState>("idle");
  const timers = useRef<number[]>([]);
  /** Reels a preset has yet to start; the value commits only once all of them have. */
  const staggered = useRef(0);

  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((t) => window.clearTimeout(t));
  }, []);

  const specs = useMemo<ReelSpec[]>(() => {
    const dayFmt = new Intl.DateTimeFormat(locale, { weekday: "short", month: "short", day: "numeric" });
    const longFmt = new Intl.DateTimeFormat(locale, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
    const rel = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
    const monthFmt = new Intl.DateTimeFormat(locale, { month: "long" });
    const periodFmt = new Intl.DateTimeFormat(locale, { hour: "numeric", hour12: true });
    const periodWord = (pm: boolean) => periodFmt.formatToParts(new Date(2027, 0, 1, pm ? 15 : 9)).find((p) => p.type === "dayPeriod")?.value ?? (pm ? "PM" : "AM");
    const days = dayIndex(hi) - dayIndex(lo) + 1;
    const dayAt = (i: number) => new Date(lo.getFullYear(), lo.getMonth(), lo.getDate() + i);
    const todayWord = upperFirst(rel.format(0, "day"));
    const hour: ReelSpec = {
      id: "hour",
      name: labels.hour,
      count: cycle === 12 ? 12 : 24,
      wrap: true,
      label: (i) => (cycle === 12 ? String(i === 0 ? 12 : i) : pad(i)),
      text: (i) => (cycle === 12 ? String(i === 0 ? 12 : i) : pad(i)),
      page: cycle === 12 ? 3 : 6,
      className: "w-[2.5em]",
      align: "justify-end",
    };
    const minute: ReelSpec = {
      id: "minute",
      name: labels.minute,
      count: 60 / step,
      wrap: true,
      label: (i) => pad(i * step),
      text: (i) => pad(i * step),
      page: Math.max(1, Math.round(15 / step)),
      className: "w-[2.5em]",
      align: "justify-center",
    };
    const period: ReelSpec = { id: "period", name: labels.period, count: 2, wrap: false, label: (i) => periodWord(i === 1), text: (i) => periodWord(i === 1), page: 1, className: "w-[2.75em]", align: "justify-start" };
    const time = cycle === 12 ? [hour, minute, period] : [hour, minute];
    if (mode === "time") return time;
    if (mode === "datetime") {
      return [
        {
          id: "day",
          name: labels.day,
          count: days,
          wrap: false,
          label: (i) => (dayIndex(dayAt(i)) === dayIndex(today) ? todayWord : dayFmt.format(dayAt(i))),
          text: (i) => longFmt.format(dayAt(i)),
          page: 7,
          className: "w-[7.25em]",
          align: "justify-end",
        },
        ...time,
      ];
    }
    const draftYear = draft.getFullYear();
    const draftMonth = draft.getMonth();
    return [
      { id: "month", name: labels.month, count: 12, wrap: true, label: (i) => monthFmt.format(new Date(2027, i, 1)), text: (i) => monthFmt.format(new Date(2027, i, 1)), page: 3, className: "w-[6.25em]", align: "justify-end" },
      { id: "date", name: labels.date, count: 31, wrap: true, label: (i) => String(i + 1), text: (i) => String(i + 1), invalid: (i) => i + 1 > daysIn(draftYear, draftMonth), page: 7, className: "w-[2em]", align: "justify-center" },
      { id: "year", name: labels.year, count: hi.getFullYear() - lo.getFullYear() + 1, wrap: false, label: (i) => String(lo.getFullYear() + i), text: (i) => String(lo.getFullYear() + i), page: 10, className: "w-[3em]", align: "justify-start" },
    ];
    // draft month/year only matter to the date reel's dimming; read through refs below would hide that dependency.
  }, [mode, locale, cycle, step, lo, hi, today, labels.day, labels.month, labels.date, labels.year, labels.hour, labels.minute, labels.period, draft]);

  /** The reel index for each reel at a moment. */
  const indicesOf = useCallback(
    (d: Date): Record<ReelId, number> => {
      const h = d.getHours();
      return {
        day: clamp(dayIndex(d) - dayIndex(lo), 0, dayIndex(hi) - dayIndex(lo)),
        hour: cycle === 12 ? h % 12 : h,
        minute: Math.floor(d.getMinutes() / step) % (60 / step),
        period: h >= 12 ? 1 : 0,
        month: d.getMonth(),
        date: d.getDate() - 1,
        year: clamp(d.getFullYear() - lo.getFullYear(), 0, hi.getFullYear() - lo.getFullYear()),
      };
    },
    [lo, hi, cycle, step],
  );

  /** The moment the given reel indices make, on top of `base` for the parts no reel shows. */
  const compose = useCallback(
    (ix: Partial<Record<ReelId, number>>, base: Date): Date => {
      let y = base.getFullYear();
      let mo = base.getMonth();
      let da = base.getDate();
      let h = base.getHours();
      let mi = base.getMinutes();
      if (ix.day !== undefined) {
        const d = new Date(lo.getFullYear(), lo.getMonth(), lo.getDate() + ix.day);
        y = d.getFullYear();
        mo = d.getMonth();
        da = d.getDate();
      }
      if (ix.month !== undefined) mo = ix.month;
      if (ix.year !== undefined) y = lo.getFullYear() + ix.year;
      if (ix.date !== undefined) da = Math.min(ix.date + 1, daysIn(y, mo));
      if (ix.hour !== undefined) h = cycle === 12 ? (ix.hour % 12) + ((ix.period ?? (base.getHours() >= 12 ? 1 : 0)) === 1 ? 12 : 0) : ix.hour;
      if (ix.minute !== undefined) mi = ix.minute * step;
      return new Date(y, mo, da, h, mi);
    },
    [lo, cycle, step],
  );

  const targets = useCallback(() => {
    const out: Partial<Record<ReelId, number>> = {};
    reels.current.forEach((r, id) => (out[id] = r.target));
    return out;
  }, []);

  const fullText = useCallback(
    (d: Date) => {
      const t = timeFormat(locale, cycle).format(d);
      const day = new Intl.DateTimeFormat(locale, { weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(d);
      return mode === "time" ? t : mode === "date" ? day : `${day} ${labels.at} ${t}`;
    },
    [locale, cycle, mode, labels.at],
  );

  /** Spin every reel to a moment, a little apart, or at once. */
  const spinAll = useCallback(
    (d: Date, { stagger = 0, instant = false } = {}) => {
      const ix = indicesOf(d);
      timers.current.forEach((t) => window.clearTimeout(t));
      timers.current = [];
      staggered.current = 0;
      let n = 0;
      reels.current.forEach((r, id) => {
        if (stagger && n > 0 && !instant) {
          staggered.current++;
          timers.current.push(
            window.setTimeout(() => {
              staggered.current--;
              r.spinTo(ix[id]);
            }, n * stagger),
          );
        } else r.spinTo(ix[id], instant);
        n++;
      });
    },
    [indicesOf],
  );

  const commit = useCallback(() => {
    if (staggered.current > 0) return;
    for (const r of reels.current.values()) if (r.busy) return;
    const ix = targets();
    const base = value ?? inner;
    // A day the month does not have turns back to the month's last day.
    if (mode === "date" && ix.date !== undefined && ix.month !== undefined && ix.year !== undefined) {
      const last = daysIn(lo.getFullYear() + ix.year, ix.month);
      if (ix.date + 1 > last) {
        reels.current.get("date")?.spinTo(last - 1);
        return;
      }
    }
    let next = compose(ix, base);
    const loMs = mode === "time" ? -Infinity : lo.getTime();
    const hiMs = mode === "time" ? Infinity : hi.getTime() + DAY_MS - 1;
    if (next.getTime() < loMs || next.getTime() > hiMs) {
      next = new Date(clamp(next.getTime(), loMs, hiMs));
      spinAll(next);
      return;
    }
    setDraft(next);
    if (next.getTime() === lastCommitted.current) return;
    lastCommitted.current = next.getTime();
    if (value === undefined) setInner(next);
    onChange?.(next);
    if (userTurn.current) setAnnounce(fullText(next));
    userTurn.current = false;
    setConfirm((c) => (c === "done" || c === "failed" ? "idle" : c));
  }, [targets, value, inner, mode, compose, lo, hi, spinAll, onChange, fullText]);

  const onCentered = useCallback(() => {
    setDraft(compose(targetsCentred(reels.current), value ?? inner));
  }, [compose, value, inner]);

  // A controlled value set from outside spins the reels to it the short way round.
  const valueMs = value?.getTime();
  useEffect(() => {
    if (valueMs === undefined || valueMs === lastCommitted.current) return;
    lastCommitted.current = valueMs;
    userTurn.current = false;
    spinAll(new Date(valueMs));
  }, [valueMs, spinAll]);

  // The date reel's dimming follows the month and year in the lens.
  useLayoutEffect(() => {
    reels.current.get("date")?.repaint();
  }, [specs]);

  const pickPreset = (p: DateReelPreset) => {
    const at = typeof p.value === "function" ? p.value(today) : p.value;
    const t = new Date(clamp(at.getTime(), mode === "time" ? -Infinity : lo.getTime(), mode === "time" ? Infinity : hi.getTime() + DAY_MS - 1));
    userTurn.current = true;
    spinAll(t, { stagger: 70 });
  };

  const presetMatches = (p: DateReelPreset) => {
    const at = typeof p.value === "function" ? p.value(today) : p.value;
    return compose(indicesOf(at), current).getTime() === current.getTime();
  };

  const runConfirm = async () => {
    if (!onConfirm || confirm === "pending") return;
    const at = current;
    setConfirm("pending");
    try {
      await onConfirm(at);
      // The reels can have moved on meanwhile: what they show now is not what was confirmed.
      setConfirm(lastCommitted.current === at.getTime() ? "done" : "idle");
      setAnnounce(`${labels.done}: ${fullText(at)}`);
    } catch {
      setConfirm("failed");
      setAnnounce(labels.failed);
    }
  };

  const shownIx = indicesOf(draft);
  const { headline, full } = readBack(draft, today, mode, locale, cycle, labels.at);
  const reelKey = `${mode}|${lo.getTime()}|${hi.getTime()}|${cycle}|${step}|${locale}`;
  const confirmText = confirm === "pending" ? labels.pending : confirm === "done" ? labels.done : confirm === "failed" ? labels.failed : labels.confirm;

  return (
    <section
      role="group"
      aria-label={label}
      style={style}
      className={cn("@container w-full max-w-md rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-sm sm:p-5", className)}
    >
      <div className="min-h-14">
        {title && <p className="text-xs font-medium text-muted-foreground">{title}</p>}
        <p aria-hidden="true" className="mt-0.5 truncate text-xl font-semibold tracking-tight tabular-nums">
          {headline}
        </p>
        {full && (
          <p aria-hidden="true" className="mt-0.5 truncate text-sm text-muted-foreground">
            {full}
          </p>
        )}
      </div>

      <div
        className="relative mt-3 h-[calc(var(--su-reel-row)*7)] text-[15px] [--su-reel-row:34px] [mask-image:linear-gradient(to_bottom,transparent,black_22%,black_78%,transparent)] @[24rem]:text-lg @[24rem]:[--su-reel-row:38px]"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/2 h-(--su-reel-row) -translate-y-1/2 rounded-lg border border-border bg-muted/70" />
        <div key={reelKey} className="relative flex h-full justify-center gap-2 px-2 @[24rem]:gap-4">
          {specs.map((spec, n) => (
            <Reel
              key={spec.id}
              spec={spec}
              initial={indicesOf(current)[spec.id]}
              shown={shownIx[spec.id]}
              ref={(h) => {
                if (h) reels.current.set(spec.id, h);
                else reels.current.delete(spec.id);
              }}
              onCentered={onCentered}
              onRest={commit}
              onTurn={() => {
                userTurn.current = true;
                timers.current.forEach((t) => window.clearTimeout(t));
                timers.current = [];
                staggered.current = 0;
              }}
              onMove={(dir) => {
                const next = specs[n + dir];
                if (next) reels.current.get(next.id)?.focus();
              }}
            />
          ))}
        </div>
      </div>

      {((presets && presets.length > 0) || onConfirm) && (
        <div className="mt-3 flex flex-col gap-3 border-t border-border pt-3 @[26rem]:flex-row @[26rem]:items-center">
          {presets && presets.length > 0 && (
            <div role="group" aria-label={labels.presets} className="flex flex-1 flex-wrap gap-1.5">
              {presets.map((p) => {
                const on = presetMatches(p);
                return (
                  <button
                    key={p.label}
                    type="button"
                    aria-pressed={on}
                    onClick={() => pickPreset(p)}
                    className={cn(
                      "h-8 rounded-full border px-3 text-sm transition-colors duration-150 motion-reduce:transition-none",
                      on ? "border-primary/40 bg-primary/10 font-medium text-foreground" : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground",
                      focusRing,
                    )}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          )}
          {onConfirm && (
            <Button
              onClick={runConfirm}
              loading={confirm === "pending"}
              variant={confirm === "failed" ? "destructive" : "primary"}
              className="h-11 w-full @[26rem]:h-9 @[26rem]:w-auto @[26rem]:shrink-0"
            >
              <span className="grid">
                {[labels.confirm, labels.pending, labels.done, labels.failed].map((t) => (
                  <span key={t} aria-hidden={t !== confirmText} className={cn("col-start-1 row-start-1 text-center", t !== confirmText && "invisible")}>
                    {t}
                  </span>
                ))}
              </span>
            </Button>
          )}
        </div>
      )}
      <p role="status" aria-live="polite" className="sr-only">
        {announce}
      </p>
    </section>
  );
}

/** Indices centred in each reel right now (while turning), for the read-back line. */
function targetsCentred(map: Map<ReelId, ReelHandle>): Partial<Record<ReelId, number>> {
  const out: Partial<Record<ReelId, number>> = {};
  map.forEach((r, id) => (out[id] = r.centred));
  return out;
}
