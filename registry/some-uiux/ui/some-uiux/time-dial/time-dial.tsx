"use client";

/**
 * TimeDial: one moment across a few cities on a 24-hour dial (midnight at the bottom, noon at the top). The home city
 * turns the knob on the outer track; every other city rides its own inner track at its own local time, and a shaded
 * arc on each track marks working hours, so a dot inside its arc is a city at work. Drag the dial round (past
 * midnight it carries into the next day), tap a spot to send the knob there, or use the keys. Rows below give each
 * city's local time and day; Best time jumps to the next moment with the most cities at work.
 */

import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { createSpring, Odometer, type SpringHandle } from "@/lib/some-uiux/motion";
import { releaseVelocity } from "@/lib/some-uiux/motion-utils";
import { Button } from "@/components/ui/some-uiux/button";

export interface TimeDialCity {
  id: string;
  name: string;
  /** Two or three letters drawn beside the city's dot. */
  code: string;
  /** Minutes from UTC (DST-correct for the day you plan), e.g. 420 for UTC+7. */
  utcOffset: number;
}

export interface TimeDialLabels {
  home?: string;
  ahead?: (hours: string) => string;
  behind?: (hours: string) => string;
  sameTime?: string;
  nextDay?: string;
  previousDay?: string;
  /** The footer and the spoken summary: who is in working hours (names in list order). */
  atWork?: (names: string[]) => string;
  working?: string;
  off?: string;
  bestTime?: string;
  reset?: string;
  instructions?: string;
}

export interface TimeDialProps {
  /** Between two and five cities; home is the first unless homeId picks another. */
  cities: TimeDialCity[];
  /** The moment in UTC minutes from midnight of the reference day; below 0 or past 1439 reaches the days around it. */
  value?: number;
  defaultValue?: number;
  /** Called with the new moment once the dial settles on a step after a drag, tap, key or button. */
  onValueChange?: (value: number) => void;
  homeId?: string;
  defaultHomeId?: string;
  onHomeChange?: (id: string) => void;
  /** Minutes between resting points. */
  step?: 5 | 10 | 15 | 30;
  /** The working day in each city's own clock, as [start, end] minutes after 00:00. */
  workingHours?: [start: number, end: number];
  /** The UTC weekday that minute 0 falls on (Sunday 0 through Saturday 6). */
  weekday?: number;
  /** 12 adds AM and PM; 24 counts hours from 00 to 23. Follows the locale when unset. */
  hourCycle?: 12 | 24;
  locale?: string;
  labels?: TimeDialLabels;
  /** Accessible name of the dial. */
  label?: string;
  className?: string;
}

const DEFAULT_LABELS: Required<TimeDialLabels> = {
  home: "home city",
  ahead: (h) => `${h} later`,
  behind: (h) => `${h} earlier`,
  sameTime: "Same time",
  nextDay: "Next day",
  previousDay: "Day before",
  atWork: (names) => (names.length ? `Working now: ${new Intl.ListFormat("en", { type: "conjunction" }).format(names)}` : "Nobody is in working hours"),
  working: "working",
  off: "off",
  bestTime: "Best time",
  reset: "Reset",
  instructions: "Turn the dial or use the arrow keys. Page Up and Page Down move an hour, Home and End go to the start and end of the home city's day.",
};

const DAY = 1440;
const SIZE = 280;
const C = SIZE / 2;
const RIM = 128;
const HOME_R = 108;
const TRACK_GAP = 15;
const mod = (n: number, m: number) => ((n % m) + m) % m;

/** Point on the dial for local minutes `m` at radius `r`: midnight at the bottom, noon at the top, clockwise. */
function at(m: number, r: number) {
  const a = ((mod(m, DAY) / DAY) * 360 + 180) * (Math.PI / 180);
  // Rounded so the server and the browser print the same coordinates.
  return { x: Math.round((C + r * Math.sin(a)) * 100) / 100, y: Math.round((C - r * Math.cos(a)) * 100) / 100 };
}

/** SVG arc along radius r from local minutes a to b, going clockwise. */
function arc(a: number, b: number, r: number) {
  const span = mod(b - a, DAY) || DAY;
  const p = at(a, r);
  const q = at(a + span, r);
  return `M ${p.x.toFixed(2)} ${p.y.toFixed(2)} A ${r} ${r} 0 ${span > DAY / 2 ? 1 : 0} 1 ${q.x.toFixed(2)} ${q.y.toFixed(2)}`;
}

function localeCycle(locale: string): 12 | 24 {
  try {
    const h = new Intl.DateTimeFormat(locale, { hour: "numeric" }).resolvedOptions().hourCycle;
    return h === "h11" || h === "h12" ? 12 : 24;
  } catch {
    return 12;
  }
}

function clock(m: number, cycle: 12 | 24) {
  const t = mod(Math.round(m), DAY);
  const h = Math.floor(t / 60);
  const mm = String(t % 60).padStart(2, "0");
  if (cycle === 24) return { time: `${String(h).padStart(2, "0")}:${mm}`, period: "" };
  return { time: `${h % 12 === 0 ? 12 : h % 12}:${mm}`, period: h < 12 ? "AM" : "PM" };
}

const inHours = (local: number, [s, e]: [number, number]) => {
  const t = mod(local, DAY);
  return s <= e ? t >= s && t < e : t >= s || t < e;
};

const utcLabel = (offset: number) => {
  const sign = offset < 0 ? "−" : "+";
  const a = Math.abs(offset);
  return `UTC${offset === 0 ? "" : sign + Math.floor(a / 60) + (a % 60 ? `:${String(a % 60).padStart(2, "0")}` : "")}`;
};

const hoursLabel = (mins: number) => {
  const h = Math.abs(mins) / 60;
  return `${Number.isInteger(h) ? h : String(Math.round(h * 100) / 100)} ${h === 1 ? "hour" : "hours"}`;
};

function weekdayOf(locale: string, weekday: number, dayShift: number) {
  return new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2027, 1, 7 + mod(weekday + dayShift, 7))));
}

interface SummaryContext {
  home: TimeDialCity | undefined;
  cities: TimeDialCity[];
  cycle: 12 | 24;
  workingHours: [number, number];
  weekday: number;
  locale: string;
  labels: Required<TimeDialLabels>;
}

/** What the slider says: "10:30 AM in Hanoi, Thursday. Working now: Hanoi and Auckland." */
function summaryFor(utc: number, { home, cities, cycle, workingHours, weekday, locale, labels }: SummaryContext) {
  if (!home) return "";
  const working = cities.filter((c) => inHours(utc + c.utcOffset, workingHours)).map((c) => c.name);
  const t = clock(utc + home.utcOffset, cycle);
  return `${t.time}${t.period ? ` ${t.period}` : ""} in ${home.name}, ${weekdayOf(locale, weekday, Math.floor((utc + home.utcOffset) / DAY))}. ${labels.atWork(working)}.`;
}

function Glyph({ day, className, size }: { day: boolean; className?: string; size?: number }) {
  return day ? (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19.5 14.8A8 8 0 0 1 9.2 4.5a8 8 0 1 0 10.3 10.3Z" />
    </svg>
  );
}

export function TimeDial({
  cities,
  value,
  defaultValue = 0,
  onValueChange,
  homeId,
  defaultHomeId,
  onHomeChange,
  step = 15,
  workingHours = [540, 1050],
  weekday = 2,
  hourCycle,
  locale = "en-US",
  labels: labelsProp,
  label = "Time",
  className,
}: TimeDialProps) {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const cycle = hourCycle ?? localeCycle(locale);
  const [innerHome, setInnerHome] = useState(defaultHomeId ?? "");
  const home = cities.find((c) => c.id === (homeId ?? innerHome)) ?? cities[0];
  const others = cities.filter((c) => c !== home);

  const [committed, setCommitted] = useState(value ?? defaultValue);
  const target = value ?? committed;
  /** The knob's position in UTC minutes, continuous while it moves. */
  const [shown, setShown] = useState(target);
  const [first] = useState({ value: value ?? defaultValue, home: defaultHomeId ?? homeId });
  const firstHome = first.home ?? cities[0]?.id ?? "";
  const [announce, setAnnounce] = useState("");
  const helpId = useId();
  const dialRef = useRef<HTMLDivElement>(null);
  const spring = useRef<SpringHandle | null>(null);
  const lastSent = useRef(target);
  const drag = useRef<{ id: number; angle: number; from: number; moved: boolean; samples: { x: number; t: number }[] } | null>(null);
  const userMove = useRef(false);
  const ctx: SummaryContext = { home, cities, cycle, workingHours, weekday, locale, labels };
  const live = useRef({ onValueChange, value, ctx });
  useEffect(() => {
    live.current = { onValueChange, value, ctx };
  });

  const weekdayName = (dayShift: number) => weekdayOf(locale, weekday, dayShift);

  const settle = useCallback(
    (utc: number) => {
      const v = Math.round(utc);
      if (v === lastSent.current) return;
      lastSent.current = v;
      if (live.current.value === undefined) setCommitted(v);
      live.current.onValueChange?.(v);
      if (userMove.current) setAnnounce(summaryFor(v, live.current.ctx));
      userMove.current = false;
    },
    [],
  );

  useEffect(() => {
    const sp = createSpring(target, { config: { stiffness: 190, damping: 26, rest: 0.05 }, onUpdate: setShown, onRest: settle });
    spring.current = sp;
    return () => sp.stop();
    // One spring per mount; it reads the latest callbacks through `settle`'s refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A value set from outside turns the knob there.
  useEffect(() => {
    if (value === undefined || value === lastSent.current) return;
    lastSent.current = value;
    spring.current?.set(value);
  }, [value]);

  const go = (utc: number, velocity?: number) => {
    userMove.current = true;
    spring.current?.set(utc, velocity === undefined ? undefined : { velocity });
  };
  const homeOffset = home?.utcOffset ?? 0;
  // Steps fall on the home city's clock, so a home at UTC+5:45 still rests on :00, :15, :30 and :45 local.
  const snap = (m: number) => Math.round((m + homeOffset) / step) * step - homeOffset;
  const heading = () => {
    const sp = spring.current;
    return sp ? (sp.running ? sp.target : sp.value) : target;
  };

  const homeLocal = shown + homeOffset;

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const base = snap(heading());
    const startOfDay = base + homeOffset - mod(base + homeOffset, DAY) - homeOffset;
    let next: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") next = base + step;
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = base - step;
    else if (e.key === "PageUp") next = base + 60;
    else if (e.key === "PageDown") next = base - 60;
    else if (e.key === "Home") next = startOfDay;
    else if (e.key === "End") next = startOfDay + DAY - step;
    if (next === null) return;
    e.preventDefault();
    go(next);
  };

  const angleOf = (e: { clientX: number; clientY: number }) => {
    const box = dialRef.current?.getBoundingClientRect();
    if (!box) return 0;
    const x = e.clientX - (box.left + box.width / 2);
    const y = e.clientY - (box.top + box.height / 2);
    return Math.atan2(x, -y);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || drag.current) return;
    const sp = spring.current;
    sp?.stop();
    const from = sp?.value ?? target;
    drag.current = { id: e.pointerId, angle: angleOf(e), from, moved: false, samples: [{ x: from, t: e.timeStamp }] };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const a = angleOf(e);
    let da = a - d.angle;
    if (da > Math.PI) da -= 2 * Math.PI;
    if (da < -Math.PI) da += 2 * Math.PI;
    if (!d.moved && Math.abs(da) < 0.04) return;
    d.moved = true;
    d.angle = a;
    const raw = d.from + (da / (2 * Math.PI)) * DAY;
    // Soft detents: the knob leans toward the nearest step while it follows the hand.
    const near = snap(raw);
    const leaned = raw + (near - raw) * 0.3;
    d.from = raw;
    setShown(leaned);
    spring.current?.jump(leaned);
    d.samples.push({ x: raw, t: e.timeStamp });
    if (d.samples.length > 12) d.samples.shift();
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.moved) {
      // A tap sends the knob to that spot on the face, the short way round.
      const tapped = ((angleOf(e) / (2 * Math.PI)) * DAY + DAY / 2) % DAY;
      const now = heading() + homeOffset;
      let delta = mod(tapped - now, DAY);
      if (delta > DAY / 2) delta -= DAY;
      go(snap(heading() + delta));
      return;
    }
    const v = releaseVelocity(d.samples, e.timeStamp) * 1000;
    go(snap(d.from + Math.max(-240, Math.min(240, v * 0.18))), v);
  };
  const onPointerCancel = (e: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.id !== e.pointerId) return;
    const d = drag.current;
    drag.current = null;
    go(snap(d.from));
  };

  const pickHome = (id: string) => {
    if (homeId === undefined) setInnerHome(id);
    onHomeChange?.(id);
  };

  // Best time: within the next day, the first step with the most cities at work.
  const best = useMemo(() => {
    const from = snap(target);
    let top = -1;
    let when = from;
    for (let m = from; m < from + DAY; m += step) {
      const n = cities.filter((c) => inHours(m + c.utcOffset, workingHours)).length;
      if (n > top) {
        top = n;
        when = m;
      }
    }
    return { when, count: top };
    // snap only depends on step and the home offset
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, cities, workingHours, step, homeOffset]);
  const workingNow = cities.filter((c) => inHours(snap(target) + c.utcOffset, workingHours)).map((c) => c.name);
  const atBest = workingNow.length >= best.count;
  const atStart = snap(target) === first.value && (home?.id ?? "") === firstHome;

  // A button that turns disabled under the keyboard hands focus to the dial.
  const bestRef = useRef<HTMLButtonElement>(null);
  const resetRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const active = document.activeElement;
    if ((active === bestRef.current && atBest) || (active === resetRef.current && atStart)) dialRef.current?.focus();
  }, [atBest, atStart]);

  const readout = clock(homeLocal, cycle);
  const readoutStep = clock(snap(shown) + homeOffset, cycle);
  const tracks = others.map((c, i) => ({ city: c, r: HOME_R - TRACK_GAP * (i + 1) - 4 }));

  return (
    <section aria-label={label} className={cn("@container w-full max-w-[44rem] rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-sm sm:p-5", className)}>
      <div className="grid items-center gap-5 @[38rem]:grid-cols-[minmax(0,17rem)_minmax(0,1fr)]">
        <div
          ref={dialRef}
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={DAY - 1}
          aria-valuenow={mod(snap(target) + homeOffset, DAY)}
          aria-valuetext={summaryFor(snap(target), ctx)}
          aria-describedby={helpId}
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
          className={cn("relative mx-auto aspect-square w-[min(100%,17rem)] cursor-grab touch-none select-none rounded-full active:cursor-grabbing", focusRing)}
        >
          <svg viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true" className="size-full overflow-visible">
            <circle cx={C} cy={C} r={RIM + 8} className="fill-background stroke-border" strokeWidth="1" />
            {Array.from({ length: 24 }, (_, h) => {
              const major = h % 6 === 0;
              const p = at(h * 60, RIM + 6);
              const q = at(h * 60, RIM + (major ? 0 : 2));
              return <line key={h} x1={p.x} y1={p.y} x2={q.x} y2={q.y} className={major ? "stroke-foreground/60" : "stroke-muted-foreground/40"} strokeWidth={major ? 1.5 : 1} strokeLinecap="round" />;
            })}
            {[0, 6, 12, 18].map((h) => {
              const p = at(h * 60, RIM - 17);
              const t = clock(h * 60, cycle);
              return (
                <text key={h} x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central" className="fill-muted-foreground text-[9px] font-medium tabular-nums">
                  {cycle === 12 ? (h === 12 ? "noon" : h === 0 ? "midnight" : `${t.time.split(":")[0]} ${t.period.toLowerCase()}`) : t.time}
                </text>
              );
            })}
            <circle cx={C} cy={C} r={HOME_R} fill="none" className="stroke-border" strokeWidth="1" />
            <path d={arc(workingHours[0], workingHours[1], HOME_R)} fill="none" className="stroke-emerald-500/25 dark:stroke-emerald-400/25" strokeWidth="10" strokeLinecap="round" />
            {tracks.map(({ city, r }) => {
              const local = shown + city.utcOffset;
              const on = inHours(snap(shown) + city.utcOffset, workingHours);
              const p = at(local, r);
              // The code sits just inside the dot, far enough out to its side when the dot is on the left or right.
              const side = Math.abs(Math.sin(((mod(local, DAY) / DAY) * 360 + 180) * (Math.PI / 180)));
              const lp = at(local, r - 9 - 9 * side);
              return (
                <g key={city.id}>
                  <circle cx={C} cy={C} r={r} fill="none" className="stroke-border" strokeWidth="1" strokeDasharray="2 3" />
                  <path d={arc(workingHours[0], workingHours[1], r)} fill="none" className="stroke-emerald-500/20 dark:stroke-emerald-400/20" strokeWidth="6" strokeLinecap="round" />
                  <circle cx={p.x} cy={p.y} r="4.5" className={cn("stroke-2", on ? "fill-emerald-600 stroke-emerald-600 dark:fill-emerald-400 dark:stroke-emerald-400" : "fill-card stroke-muted-foreground")} />
                  <text x={lp.x} y={lp.y} textAnchor="middle" dominantBaseline="central" className="fill-muted-foreground stroke-card text-[8px] font-semibold [paint-order:stroke]" strokeWidth="3">
                    {city.code}
                  </text>
                </g>
              );
            })}
            {(() => {
              const k = at(homeLocal, HOME_R);
              const dayTime = mod(homeLocal, DAY) >= 360 && mod(homeLocal, DAY) < 1080;
              return (
                <g transform={`translate(${k.x.toFixed(2)} ${k.y.toFixed(2)})`}>
                  <circle r="13" className="fill-foreground" />
                  <g transform="translate(-7 -7)" className="text-background">
                    <Glyph day={dayTime} size={14} />
                  </g>
                </g>
              );
            })()}
          </svg>
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-content-center text-center">
            <span className="truncate text-[11px] font-medium text-muted-foreground">{home?.name}</span>
            <span className="flex items-baseline justify-center gap-0.5 text-[1.75rem] leading-tight font-semibold tracking-tight">
              <Odometer value={Math.round(snap(shown) + homeOffset)} format={() => readoutStep.time} />
              {readout.period && <span className="text-[11px] font-medium text-muted-foreground">{readoutStep.period}</span>}
            </span>
            <span className="text-[11px] text-muted-foreground">{weekdayName(Math.floor((snap(shown) + homeOffset) / DAY))}</span>
          </div>
        </div>

        <div className="min-w-0">
          <ul className="grid gap-1">
            {cities.map((c) => {
              const local = snap(shown) + c.utcOffset;
              const t = clock(local, cycle);
              const dayShift = Math.floor(local / DAY) - Math.floor((snap(shown) + homeOffset) / DAY);
              const diff = c.utcOffset - homeOffset;
              const isHome = c.id === home?.id;
              const on = inHours(local, workingHours);
              const dayTime = mod(local, DAY) >= 360 && mod(local, DAY) < 1080;
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    aria-pressed={isHome}
                    onClick={() => pickHome(c.id)}
                    className={cn("flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors duration-150 motion-reduce:transition-none", isHome ? "border-border bg-muted/60" : "border-transparent hover:bg-muted/40", focusRing)}
                  >
                    <Glyph day={dayTime} className={cn("size-4 shrink-0", on ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground")} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{c.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {isHome ? `${utcLabel(c.utcOffset)} · ${labels.home}` : `${utcLabel(c.utcOffset)} · ${diff === 0 ? labels.sameTime : diff > 0 ? labels.ahead(hoursLabel(diff)) : labels.behind(hoursLabel(diff))}`}
                      </span>
                    </span>
                    {dayShift !== 0 && <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">{dayShift > 0 ? labels.nextDay : labels.previousDay}</span>}
                    <span className="w-[4.75rem] shrink-0 text-right">
                      <span className="text-base font-semibold tabular-nums">{t.time}</span>
                      {t.period && <span className="ml-0.5 text-[11px] font-medium text-muted-foreground">{t.period}</span>}
                      <span className={cn("block text-[11px]", on ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground")}>{on ? labels.working : labels.off}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
        <p className="mr-auto text-sm text-muted-foreground tabular-nums">{labels.atWork(workingNow)}</p>
        <div className="flex gap-2">
        <Button ref={bestRef} variant="secondary" size="sm" disabled={atBest} onClick={() => go(best.when)}>
          {labels.bestTime}
        </Button>
        <Button
          ref={resetRef}
          variant="ghost"
          size="sm"
          disabled={atStart}
          onClick={() => {
            pickHome(firstHome);
            go(first.value);
          }}
        >
          {labels.reset}
        </Button>
        </div>
      </div>
      <p id={helpId} className="sr-only">
        {labels.instructions}
      </p>
      <p role="status" aria-live="polite" className="sr-only">
        {announce}
      </p>
    </section>
  );
}
