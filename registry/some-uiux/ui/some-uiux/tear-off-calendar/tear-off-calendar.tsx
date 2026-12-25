"use client";
/** @registry name="tear-off-calendar" type="ui" title="Tear-off Calendar" description="A paper block calendar on the wall. Pull the leaf down or press the button: it rips off the glue, swings and falls, and tomorrow is underneath. Put a leaf back, write a line of your own on any day, and show the Vietnamese lunar date." */

/**
 * TearOffCalendar: one leaf a day. A leaf pulled at its right half opens from the right and hangs on its left corner;
 * past the glue it is loose in the hand, and let go it falls with the speed it had. A torn leaf is drawn on a layer of
 * its own, fixed to the window, so it never makes the page longer. The date only changes when a leaf is really off.
 */
/* Adapted from RinNguyens/senui (MIT, Copyright (c) 2026 Nguyễn Văn Rin) components/tear-off-calendar.tsx at 91eea5d.
   Rewritten for some-uiux: a leaf you pull, with weight; theme colours, any language, lines of your own, leaves that go
   back, an end to the block, and keyboard and reduced-motion paths. */

import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { cn, dateText } from "@/lib/some-uiux/utils";
import { EASE, MOTION, prefersReducedMotion, SPRING, stepSpring } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { canChi, lunarDate } from "./lunar";
import { dayNumber, daysLeft, fallOn, hangingPose, noon, SCRAP, shiftDay, TEAR_AT, todayIn, TORN, weekdayOf, type Fall, type Pose } from "./tear-off-calendar-utils";

export * from "./lunar";
export * from "./tear-off-calendar-utils";

export const TEAR_OFF_MESSAGES = {
  tear: "Tear off",
  back: "Put a leaf back",
  today: "Today",
  /** Above the number on a leaf older than today. */
  behind: "{n} days behind",
  behindOne: "Yesterday’s leaf",
  lunar: "Lunar",
  leap: "leap",
  day: "Day",
  month: "Month",
  year: "Year",
  end: "The last leaf is off",
  waiting: "Finding today’s leaf",
};
export type TearOffMessages = typeof TEAR_OFF_MESSAGES;

export interface DayNote {
  /** The line at the foot of the leaf. */
  text?: ReactNode;
  /** Prints the number in red, like a Sunday. */
  holiday?: boolean;
}

export interface TearOffCalendarProps {
  /** The leaf on top, "2027-02-14". Give it with `onDateChange` to keep it yourself. */
  date?: string;
  /** The leaf to start with. Default today, read after mount. */
  defaultDate?: string;
  onDateChange?: (date: string) => void;
  /** A line per day: a list by date, or a function that works one out (a countdown, say). */
  notes?: Readonly<Record<string, ReactNode | DayNote>> | ((date: string) => ReactNode | DayNote);
  /** The first and the last leaf of the block. */
  min?: string;
  max?: string;
  /** What the cardboard says once the last leaf is off. */
  end?: ReactNode;
  /** Weekdays printed in red. 0 is Sunday. Default [0]. */
  redDays?: readonly number[];
  /** Adds the Vietnamese lunar date and the names of the day, month and year. */
  lunar?: boolean;
  /** Whose today it is. Default the device's zone. */
  timeZone?: string;
  /** Default "en-US". */
  locale?: string;
  /** Width of a leaf in px; it gets narrower with its parent. Default 260. */
  width?: number;
  messages?: Partial<TearOffMessages>;
  className?: string;
}

const RED_DAYS = [0] as const;
const fill = (text: string, n: number) => text.replace("{n}", String(n));
const isNote = (v: unknown): v is DayNote => typeof v === "object" && v !== null && !Array.isArray(v) && ("text" in v || "holiday" in v) && !("$$typeof" in v);
const css = (p: Pose, scale = 1) => `translate(${p.x}px, ${p.y}px) rotate(${p.turn}deg)${scale === 1 ? "" : ` scale(${scale})`}`;

/** Today, looked at again when midnight has passed or the tab comes back. Null until mounted. */
function useToday(timeZone?: string): string | null {
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => {
    const read = () => setToday(todayIn(timeZone));
    read();
    const t = setInterval(() => document.visibilityState === "visible" && read(), 30_000);
    document.addEventListener("visibilitychange", read);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", read);
    };
  }, [timeZone]);
  return today;
}

interface Loose {
  n: number;
  date: string;
  from: Fall;
  hold: { x: number; y: number };
  lean: 1 | -1;
  box: { left: number; top: number; width: number; height: number };
  /** Waits its turn, when several come off at once. */
  wait: number;
}

export function TearOffCalendar({ date: dateProp, defaultDate, onDateChange, notes, min, max, end, redDays = RED_DAYS, lunar = false, timeZone, locale = "en-US", width = 260, messages, className }: TearOffCalendarProps) {
  const t = { ...TEAR_OFF_MESSAGES, ...messages };
  const today = useToday(timeZone);
  const [own, setOwn] = useState<string | null>(defaultDate ?? null);
  // The leaf found on arrival stays up when midnight passes.
  if (own === null && today) setOwn(today);
  const clampDay = (d: string) => (min && d < min ? min : max && d > shiftDay(max, 1) ? shiftDay(max, 1) : d);
  const raw = dateProp ?? own ?? today;
  const date = raw === null ? null : clampDay(raw);
  const over = !!date && !!max && date > max;
  const leaf = useRef<HTMLDivElement>(null);
  const [loose, setLoose] = useState<Loose[]>([]);
  const serial = useRef(0);
  const [said, setSaid] = useState("");

  const go = (to: string) => {
    if (dateProp === undefined) setOwn(to);
    onDateChange?.(to);
    setSaid(max && to > max ? (typeof end === "string" ? end : t.end) : full(to, locale));
  };

  /* ── Off it comes ── */
  const drop = (from: Fall, hold: { x: number; y: number }, wait = 0, day = date) => {
    const el = leaf.current;
    if (!el || !day) return;
    // The place it hangs at, not where the hand has pulled it to.
    const was = el.style.transform;
    el.style.transform = "none";
    const r = el.getBoundingClientRect();
    el.style.transform = was;
    const n = ++serial.current;
    const lean: 1 | -1 = from.turn > 0.5 || (from.turn > -0.5 && n % 2) ? 1 : -1;
    setLoose((all) => [...all.slice(-5), { n, date: day, from, hold, lean, wait, box: { left: r.left, top: r.top, width: el.offsetWidth, height: el.offsetHeight } }]);
  };
  const tear = () => {
    if (!date || over || hand.current) return;
    if (!prefersReducedMotion() && leaf.current) {
      // As a hand would, from a lower corner, once left and once right.
      const side = serial.current % 2 ? -1 : 1;
      const hold = { x: (side * leaf.current.offsetWidth) / 3, y: leaf.current.offsetHeight * 0.8 };
      drop({ ...hangingPose(TEAR_AT, hold, leaf.current.offsetWidth), vx: side * -60, vy: 120, spin: side * 40, t: 0 }, hold);
    }
    go(shiftDay(date, 1));
  };
  const back = () => {
    if (!date || (min && date <= min)) return;
    setReturned((n) => n + 1);
    go(shiftDay(date, -1));
  };
  const [returned, setReturned] = useState(0);
  // A block for one week of March has no leaf for a day in December.
  const hasToday = !!today && (!min || today >= min) && (!max || today <= max);
  const toToday = () => {
    if (!today || !date || !hasToday) return;
    const to = today;
    if (to < date) setReturned((n) => n + 1);
    else if (!prefersReducedMotion() && leaf.current) {
      // Every leaf in between would take all day: the first few come off one after the other.
      const n = Math.min(4, dayNumber(to) - dayNumber(date));
      const w = leaf.current.offsetWidth;
      for (let i = n - 1; i >= 0; i--) {
        const side = i % 2 ? -1 : 1;
        const hold = { x: (side * w) / 3, y: leaf.current.offsetHeight * 0.8 };
        drop({ ...hangingPose(TEAR_AT, hold, w), vx: side * -60, vy: 160, spin: side * 40, t: 0 }, hold, i * 110, shiftDay(date, i));
      }
    }
    go(to);
  };
  // A leaf that goes back comes up from below and settles on the glue.
  useLayoutEffect(() => {
    if (!returned || prefersReducedMotion()) return;
    const run = leaf.current?.animate([{ transform: "translateY(38%) rotate(4deg)", opacity: 0 }, { opacity: 1, offset: 0.5 }, { transform: "none", opacity: 1 }], { duration: MOTION.travel, easing: EASE.out });
    return () => run?.cancel();
  }, [returned]);

  /* ── By hand ── */
  const hand = useRef<{ id: number; x0: number; y0: number; x: number; y: number; hold: { x: number; y: number }; free: boolean; pose: Pose; v: { x: number; y: number }; swing: { x: number; v: number }; last: number; raf: number; still: boolean; /** A finger has begun to pull, so the page must not scroll. */ pulled: boolean; /** As far right as the sheet goes before it would widen the page. */ room: number } | null>(null);
  /** The leaf on its way back to the block. */
  const homing = useRef(0);
  const [held, setHeld] = useState<"no" | "glued" | "free">("no");
  const paint = (p: Pose, hold: { x: number; y: number }) => {
    const el = leaf.current;
    if (!el) return;
    el.style.transformOrigin = `calc(50% + ${hold.x}px) ${hold.y}px`;
    el.style.transform = css(p);
  };
  const rest = () => {
    const el = leaf.current;
    if (!el) return;
    el.style.transform = "";
    el.style.transformOrigin = "";
  };
  const onDown = (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || hand.current || !date || over || (e.target as Element).closest("a, button")) return;
    const el = leaf.current!;
    cancelAnimationFrame(homing.current);
    const r = el.getBoundingClientRect();
    const scale = r.width / el.offsetWidth || 1;
    const hold = { x: (e.clientX - r.left - r.width / 2) / scale, y: Math.max(24, (e.clientY - r.top) / scale) };
    e.currentTarget.setPointerCapture(e.pointerId);
    hand.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, hold, free: false, pose: { x: 0, y: 0, turn: 0 }, v: { x: 0, y: 0 }, swing: { x: 0, v: 0 }, last: e.timeStamp, raf: 0, still: prefersReducedMotion(), pulled: false, room: Math.max(0, document.documentElement.clientWidth - r.right - 20) };
  };
  /** The loose sheet hangs from the hand and trails behind it. */
  const swingOn = (now: number) => {
    const h = hand.current;
    if (!h?.free) return;
    const dt = Math.min(48, Math.max(0, now - h.last));
    h.last = now;
    // The hand has stopped if no move has come for a while.
    const calm = Math.exp(-dt / 90);
    h.v = { x: h.v.x * calm, y: h.v.y * calm };
    h.swing = stepSpring(h.swing, Math.max(-24, Math.min(24, h.v.x * -14)), dt, { stiffness: 90, damping: 9 });
    const follow = 1 - Math.exp(-dt / 28);
    h.pose = { x: h.pose.x + (Math.min(h.room, h.x - h.x0) - h.pose.x) * follow, y: h.pose.y + (h.y - h.y0 - h.pose.y) * follow, turn: h.swing.x };
    paint(h.pose, h.hold);
    h.raf = requestAnimationFrame(swingOn);
  };
  const moved = useRef<{ x: number; y: number; t: number }[]>([]);
  const onMove = (e: PointerEvent) => {
    const h = hand.current;
    if (!h || h.id !== e.pointerId) return;
    h.x = e.clientX;
    h.y = e.clientY;
    moved.current = [...moved.current.filter((s) => e.timeStamp - s.t < 90), { x: e.clientX, y: e.clientY, t: e.timeStamp }];
    const first = moved.current[0]!;
    const span = e.timeStamp - first.t;
    if (span > 8) h.v = { x: (e.clientX - first.x) / span, y: (e.clientY - first.y) / span };
    const pull = Math.max(0, h.y - h.y0) + Math.abs(h.x - h.x0) * 0.25;
    if (h.free) return;
    if (pull < 3) return;
    if (held === "no") setHeld("glued");
    if (h.still) return;
    if (pull >= TEAR_AT) {
      h.free = true;
      h.swing = { x: h.pose.turn, v: 0 };
      h.last = e.timeStamp;
      setHeld("free");
      h.raf = requestAnimationFrame(swingOn);
      return;
    }
    h.pose = hangingPose(pull, h.hold, leaf.current!.offsetWidth);
    paint(h.pose, h.hold);
  };
  const onEnd = (e: PointerEvent, cancelled = false) => {
    const h = hand.current;
    if (!h || h.id !== e.pointerId) return;
    cancelAnimationFrame(h.raf);
    hand.current = null;
    setHeld("no");
    const recent = moved.current.filter((s) => e.timeStamp - s.t < 90);
    moved.current = [];
    const [a, b] = [recent[0], recent[recent.length - 1]];
    const v = a && b && b.t > a.t ? { x: (b.x - a.x) / (b.t - a.t), y: (b.y - a.y) / (b.t - a.t) } : { x: 0, y: 0 };
    const pull = h.y - h.y0;
    // Pulled off, or a short sharp tug.
    if (!cancelled && (h.free || (h.still && pull >= TEAR_AT) || (pull > 24 && v.y > 0.7))) {
      if (!h.still) {
        rest();
        const cap = (n: number) => Math.max(-1400, Math.min(1400, n * 1000));
        drop({ ...h.pose, vx: cap(v.x), vy: Math.max(cap(v.y), -500), spin: h.swing.v, t: 0 }, h.hold);
      }
      go(shiftDay(date!, 1));
      return;
    }
    // Not far enough: it swings back onto the block.
    let s = { x: 1, v: 0 };
    const from = h.pose;
    let last = e.timeStamp;
    const home = (now: number) => {
      s = stepSpring(s, 0, now - last, SPRING.glide);
      last = now;
      if (Math.abs(s.x) < 0.004 && Math.abs(s.v) < 0.2) return rest();
      paint({ x: from.x * s.x, y: from.y * s.x, turn: from.turn * s.x }, h.hold);
      homing.current = requestAnimationFrame(home);
    };
    if (h.still || !from.turn) rest();
    else homing.current = requestAnimationFrame(home);
  };

  // Another day is another leaf: whatever was going on with the old one ends, also when the page changes the date.
  useLayoutEffect(
    () => () => {
      cancelAnimationFrame(homing.current);
      if (!hand.current) return;
      cancelAnimationFrame(hand.current.raf);
      hand.current = null;
      setHeld("no");
    },
    [date],
  );
  // A finger that goes down pulls the leaf; one that goes up scrolls the page.
  useEffect(() => {
    const el = leaf.current;
    const keep = (e: TouchEvent) => {
      const h = hand.current;
      const f = e.touches[0];
      if (!h || !f || !e.cancelable) return;
      h.pulled ||= f.clientY > h.y0 || Math.abs(f.clientX - h.x0) > h.y0 - f.clientY;
      if (h.pulled) e.preventDefault();
    };
    el?.addEventListener("touchmove", keep, { passive: false });
    return () => el?.removeEventListener("touchmove", keep);
  }, [date, over]);

  /* ── The buttons ── */
  const buttons = useRef<HTMLDivElement>(null);
  const tearButton = useRef<HTMLButtonElement>(null);
  // Each of them can switch itself off, and would drop the focus.
  useLayoutEffect(() => {
    const at = document.activeElement;
    if (!(at instanceof HTMLButtonElement) || !at.disabled || !buttons.current?.contains(at)) return;
    (tearButton.current?.disabled ? buttons.current.querySelector<HTMLElement>("button:not(:disabled)") : tearButton.current)?.focus();
  });

  /* ── What is printed ── */
  const noteOf = (d: string): DayNote => {
    const n = typeof notes === "function" ? notes(d) : notes?.[d];
    return isNote(n) ? n : { text: n as ReactNode };
  };
  const face = (d: string) => <Leaf date={d} note={noteOf(d)} red={redDays.includes(weekdayOf(d))} lunar={lunar} locale={locale} t={t} today={today} />;
  // The block gets thinner through the year.
  const thick = date && !over ? 1 + Math.round((4 * daysLeft(date)) / 366) : 0;
  const next = date && !over ? shiftDay(date, 1) : null;
  const paper = "absolute inset-0 overflow-hidden rounded-b-[3px] bg-card text-card-foreground";

  return (
    <section data-slot="tear-off-calendar" aria-label={today && date && !over ? full(date, locale) : undefined} className={cn("w-full min-w-0", className)} style={{ maxWidth: width }}>
      <div className="relative pt-7 @container">
        {/* The nail and the string it hangs on. */}
        <svg viewBox="0 0 120 28" aria-hidden="true" className="absolute top-0 left-1/2 h-7 w-30 -translate-x-1/2 text-muted-foreground" fill="none" stroke="currentColor" strokeWidth="1.25">
          <path d="M60 5 28 27M60 5l32 22" />
          <circle cx="60" cy="4.5" r="3" className="fill-foreground" stroke="none" />
        </svg>
        <div aria-hidden="true" className="relative z-10 flex h-7 items-center justify-around rounded-[4px] bg-[color:var(--su-accent,var(--primary))] px-[20%] shadow-sm -mx-1">
          {[0, 1].map((i) => (
            <span key={i} className="size-2.5 rounded-full bg-background shadow-[inset_0_1px_2px_rgb(0_0_0/0.35)]" />
          ))}
        </div>
        <div className="relative shadow-[0_22px_26px_-20px_rgb(0_0_0/0.45)]" style={{ aspectRatio: lunar ? "0.7" : "0.78" }}>
          {/* The leaves underneath, seen at the foot. */}
          {Array.from({ length: thick }, (_, i) => (
            <span key={i} aria-hidden="true" className="absolute inset-x-0 top-0 rounded-b-[3px] border bg-card shadow-[0_1px_1px_rgb(0_0_0/0.05)]" style={{ bottom: -(thick - i) * 2 }} />
          ))}
          {/* Cardboard, or tomorrow. */}
          <div aria-hidden={over ? undefined : true} inert={!over} className={cn(paper, "border", over && "grid place-items-center bg-muted p-6")}>
            {over ? <p className="text-center text-[15px] leading-relaxed font-medium text-balance">{end ?? t.end}</p> : next && max && next > max ? <span className="absolute inset-0 bg-muted" /> : next && face(next)}
          </div>
          {date && !over ? (
            <div
              key={date}
              ref={leaf}
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={(e) => onEnd(e)}
              onPointerCancel={(e) => onEnd(e, true)}
              className={cn(paper, "touch-pan-y border shadow-[0_1px_2px_rgb(0_0_0/0.05)] select-none", held === "no" ? "cursor-grab" : "cursor-grabbing", held !== "no" && "z-20 shadow-lg")}
              style={held === "free" ? { clipPath: TORN } : undefined}
            >
              {face(date)}
            </div>
          ) : (
            !date && (
              <div aria-busy="true" className={cn(paper, "border")}>
                <span className="sr-only">{t.waiting}</span>
              </div>
            )
          )}
          {/* What earlier leaves left on the glue. */}
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-10 h-1.5 bg-[color-mix(in_oklab,var(--foreground)_10%,var(--card))]" style={{ clipPath: SCRAP }} />
        </div>
      </div>

      <div ref={buttons} className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <Button variant="ghost" icon={<BackGlyph />} aria-label={t.back} title={t.back} disabled={!date || (!!min && date <= min)} onClick={back} />
        <Button ref={tearButton} variant="secondary" disabled={!date || over} onClick={tear}>
          {t.tear}
        </Button>
        <Button variant="ghost" disabled={!hasToday || !date || today === date} onClick={toToday}>
          {t.today}
        </Button>
      </div>
      <p role="status" className="sr-only">
        {said}
      </p>
      {loose.map((l) => (
        <Falling key={l.n} {...l} onDone={() => setLoose((all) => all.filter((x) => x.n !== l.n))}>
          <div className={cn(paper, "border shadow-lg")}>{face(l.date)}</div>
        </Falling>
      ))}
    </section>
  );
}

const full = (date: string, locale: string) => dateText(new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }), noon(date));

const BackGlyph = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5.5 3 2.75 5.75 5.5 8.5M3 5.75h6.25a3.75 3.75 0 0 1 0 7.5H6" />
  </svg>
);

/** A sheet in the air. Drawn against the window, so it can leave its card and never makes the page scroll. */
function Falling({ from, hold, lean, box, wait, onDone, children }: Loose & { onDone: () => void; children: ReactNode }) {
  const el = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  const start = useRef({ from, lean, box, wait });
  useLayoutEffect(() => {
    const node = el.current;
    if (!node) return;
    const s = start.current;
    // Inside something that is itself moved, "fixed" counts from there: take that off.
    node.style.transform = "none";
    const zero = node.getBoundingClientRect();
    const off = { x: s.box.left - zero.left, y: s.box.top - zero.top };
    let state = s.from;
    let last = 0;
    let raf = 0;
    const draw = () => {
      node.style.transform = `translate(${off.x}px, ${off.y}px) ${css(state)}`;
    };
    draw();
    node.style.visibility = "visible";
    const LIFE = 1.5;
    const tick = (now: number) => {
      last ||= now + s.wait;
      // Real time, also when frames are slow: a sheet never hangs in the air on a busy machine.
      state = fallOn(state, Math.min(LIFE * 1000, Math.max(0, now - last)), s.lean);
      last = Math.max(last, now);
      node.style.opacity = String(Math.min(1, Math.max(0, (LIFE - state.t) / 0.45)));
      draw();
      if (state.t >= LIFE || s.box.top + state.y > window.innerHeight + 200) return done.current();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div ref={el} aria-hidden="true" inert className="pointer-events-none fixed top-0 left-0 z-40 will-change-transform @container" style={{ width: box.width, height: box.height, transformOrigin: `calc(50% + ${hold.x}px) ${hold.y}px`, visibility: "hidden", clipPath: TORN }}>
      {children}
    </div>
  );
}

/** What is printed on one leaf. Sizes follow the width of the block. */
function Leaf({ date, note, red, lunar, locale, t, today }: { date: string; note: DayNote; red: boolean; lunar: boolean; locale: string; t: TearOffMessages; today: string | null }) {
  const f = (o: Intl.DateTimeFormatOptions) => dateText(new Intl.DateTimeFormat(locale, { ...o, timeZone: "UTC" }), noon(date));
  const ink = red || note.holiday ? "text-red-600 dark:text-red-400" : "";
  const late = today && date < today ? dayNumber(today) - dayNumber(date) : 0;
  const l = lunar ? lunarDate(date) : null;
  const names = l && canChi(l);
  return (
    <div className="flex h-full flex-col px-[7cqw] pt-[6cqw] pb-[5cqw]">
      <div className="flex items-baseline justify-between gap-2 text-[max(12px,5.4cqw)] leading-tight font-medium">
        <span className="first-letter:uppercase">{f({ month: "long" })}</span>
        <span className="text-muted-foreground tabular-nums">{f({ year: "numeric" })}</span>
      </div>
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center">
        <span className={cn("text-[52cqw] leading-[0.86] font-bold tracking-[-0.05em] tabular-nums", ink)}>{Number(date.slice(8))}</span>
        <span className={cn("mt-[4cqw] text-[max(13px,6.6cqw)] leading-tight font-semibold first-letter:uppercase", ink)}>{f({ weekday: "long" })}</span>
        {late > 0 && <span className="mt-1 text-[12px] text-muted-foreground">{late === 1 ? t.behindOne : fill(t.behind, late)}</span>}
      </div>
      {note.text !== undefined && note.text !== null && note.text !== false && note.text !== "" && <div className="line-clamp-3 text-center text-[max(12px,5cqw)] leading-snug text-balance text-foreground/80">{note.text}</div>}
      {l && names && (
        <div className="mt-[4cqw] grid grid-cols-[auto_1fr] items-center gap-[5cqw] border-t pt-[4cqw]">
          <div className="text-center">
            <span className="block text-[max(20px,10cqw)] leading-none font-semibold tabular-nums">{l.day}</span>
            <span className="mt-1 block text-[12px] leading-tight text-muted-foreground">
              {t.lunar} {l.month}
              {l.leap && ` ${t.leap}`}
            </span>
          </div>
          <p className="text-[12px] leading-[1.45] text-muted-foreground">
            {t.day} {names.day}
            <br />
            {t.month} {names.month}
            <br />
            {t.year} {names.year}
          </p>
        </div>
      )}
    </div>
  );
}

export default TearOffCalendar;
