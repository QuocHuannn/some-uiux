"use client";
/** @registry name="daylight-range" type="ui" title="Daylight Range" description="Pick a start and an end time on the sky of a real place and date. Night, twilight and day are drawn from where the sun is, the handles ride its path, and it says how long the range is and how much of it is in daylight. Nights past midnight, days without a sunset and clock changes come out right." */
/* Adapted from clankclankclankclank/react-juice (MIT, Copyright (c) 2026 React Juice) src/components/juice/daybreak.tsx at 61a0bf1.
   Rewritten for some-uiux: the sky is worked out from the sun instead of a fixed gradient, fields to type the times, ranges
   past midnight, dragging the whole range, and lengths in real time on days when the clocks change. */

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { TimePicker } from "../time-picker/time-picker";
import { DAY, axisFor, clockAt, clockOf, instantOf, lengthText, lightWord, minutesOf, shownClock, skyAt, spanOf, type DaylightTimes } from "./daylight-range-utils";
import { daylightIn, isSunUp, sunAltitude, sunEvents, type SunPlace } from "./sun-times";

export type { DaylightTimes } from "./daylight-range-utils";

export interface DaylightDetails {
  /** Real minutes from start to end, also when the clocks change in between. */
  minutes: number;
  /** How many of them have the sun up. */
  daylight: number;
  /** The end is on the day after `date`. */
  nextDay: boolean;
}

export interface DaylightRangeProps {
  /** The day the range starts on, "2027-06-21". */
  date: string;
  place: SunPlace;
  /** IANA zone of the place; its clock is the one shown. */
  timeZone: string;
  /** Names the group, e.g. "Time on the water". */
  label: string;
  value?: DaylightTimes;
  defaultValue?: DaylightTimes;
  onValueChange?: (times: DaylightTimes, details: DaylightDetails) => void;
  /** Minutes the handles move by. Default 15. */
  step?: number;
  /** Shortest range the handles leave, in minutes. Default one step. */
  minLength?: number;
  hourCycle?: 12 | 24;
  startLabel?: string;
  endLabel?: string;
  /** Sends "HH:mm" as `<name>-start` and `<name>-end` with a form. */
  name?: string;
  disabled?: boolean;
  /** Locale of the weekday on a range past midnight. Default "en". */
  locale?: string;
  className?: string;
}

/** The scene, in px: how tall it is, where the ground starts, and how far up a degree of sun is. */
const TALL = 128;
const GROUND = 92;
const RISE = 0.96;
const heightOf = (altitude: number) => Math.round(Math.min(TALL - 12, Math.max(14, GROUND - altitude * RISE)) * 10) / 10;
/** Left (%), top (px) and size (px) of the stars. Fixed, so they stay put. */
const STARS = Array.from({ length: 44 }, (_, i) => ({ x: (i * 61.803 + 7) % 100, y: 6 + ((i * 37.7) % 74), r: i % 5 === 0 ? 2 : 1.25 }));

const Sunrise = ({ down = false }: { down?: boolean }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5 flex-none">
    <path d="M2 12.5h12M4.75 12.5a3.25 3.25 0 0 1 6.5 0M2.6 8.6l.8.6M13.4 8.6l-.8.6" />
    <path d={down ? "M8 2.5v4M6.4 5 8 6.5 9.6 5" : "M8 6.5v-4M6.4 4 8 2.5 9.6 4"} />
  </svg>
);

export function DaylightRange({
  date,
  place,
  timeZone,
  label,
  value,
  defaultValue = { start: "09:00", end: "17:00" },
  onValueChange,
  step = 15,
  minLength,
  hourCycle = 24,
  startLabel = "Start",
  endLabel = "End",
  name,
  disabled = false,
  locale = "en",
  className,
}: DaylightRangeProps) {
  const id = useId();
  const [own, setOwn] = useState<DaylightTimes>(defaultValue);
  const times = value ?? own;
  const span = spanOf(times);
  const snap = Math.max(1, Math.round(step));
  const least = Math.min(DAY, Math.max(snap, minLength ?? snap));
  // Which 24 hours are drawn. It stays while the range fits, so nothing jumps under the hand.
  const [axis, setAxis] = useState(() => axisFor(span));
  const [start, end] = span;
  const from = start >= axis && end <= axis + DAY ? axis : axisFor(span);
  if (from !== axis) setAxis(from);

  const { lat, lon } = place;
  const sky = useMemo(() => {
    const spot = { lat, lon };
    const points = Array.from({ length: 97 }, (_, i) => {
      const altitude = sunAltitude(instantOf(date, from + i * 15, timeZone), spot);
      return { x: Math.round((i / 96) * 10000) / 100, altitude, ...skyAt(altitude) };
    });
    const [a, b] = [instantOf(date, from, timeZone), instantOf(date, from + DAY, timeZone)];
    return {
      top: `linear-gradient(90deg, ${points.map((p) => `${p.top} ${p.x}%`).join(", ")})`,
      low: `linear-gradient(90deg, ${points.map((p) => `${p.low} ${p.x}%`).join(", ")})`,
      path: points.map((p, i) => `${i ? "L" : "M"}${p.x * 10} ${heightOf(p.altitude)}`).join(""),
      stars: STARS.filter((s) => points[Math.round((s.x / 100) * 96)]!.altitude < -8),
      events: sunEvents(a, b, spot),
      upAll: isSunUp(a, spot),
    };
  }, [date, lat, lon, timeZone, from]);

  const detailsOf = (a: number, b: number): DaylightDetails => {
    const [s, e] = [instantOf(date, a, timeZone), instantOf(date, b, timeZone)];
    return { minutes: Math.round((e.getTime() - s.getTime()) / 60000), daylight: Math.round(daylightIn(s, e, place) / 60000), nextDay: b > DAY };
  };
  const details = detailsOf(start, end);
  const shift = details.minutes - (end - start);

  const emit = (a: number, b: number) => {
    if (a === start && b === end) return;
    const next = { start: clockOf(a), end: clockOf(b) };
    if (value === undefined) setOwn(next);
    onValueChange?.(next, detailsOf(a, b));
  };
  const round = (m: number) => Math.round(m / snap) * snap;
  // The start stays on `date`: a start after midnight would be a range of the next day.
  const latest = Math.min(end - least, DAY - snap);
  const moveStart = (m: number) => emit(Math.max(from, Math.min(latest, round(m))), end);
  const moveEnd = (m: number) => emit(start, Math.min(from + DAY, Math.max(start + least, round(m))));

  /* Dragging: a handle, the whole range, or the sky outside it, which brings the nearer handle. */
  const track = useRef<HTMLDivElement>(null);
  const handles = useRef<(HTMLButtonElement | null)[]>([]);
  const drag = useRef<{ id: number; what: "start" | "end" | "both"; off: number } | null>(null);
  const [held, setHeld] = useState(false);
  const minuteAt = (e: PointerEvent) => {
    const r = track.current!.getBoundingClientRect();
    return from + ((e.clientX - r.left) / r.width) * DAY;
  };
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || e.button !== 0 || drag.current) return;
    const m = minuteAt(e);
    const grip = (e.target as HTMLElement).closest<HTMLElement>("[data-grip]")?.dataset.grip as "start" | "end" | undefined;
    const what = grip ?? (m > start && m < end ? "both" : Math.abs(m - start) <= Math.abs(m - end) ? "start" : "end");
    // A handle is held where it was taken; the sky brings it under the finger.
    drag.current = { id: e.pointerId, what, off: what === "both" ? m - start : grip ? m - (what === "start" ? start : end) : 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
    setHeld(true);
    if (what !== "both") {
      handles.current[what === "start" ? 0 : 1]?.focus({ preventScroll: true });
      if (!grip) (what === "start" ? moveStart : moveEnd)(m);
    }
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const m = minuteAt(e) - d.off;
    if (d.what === "start") return moveStart(m);
    if (d.what === "end") return moveEnd(m);
    const a = Math.max(from, Math.min(from + DAY - (end - start), DAY - snap, round(m)));
    emit(a, a + end - start);
  };
  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.id !== e.pointerId) return;
    drag.current = null;
    setHeld(false);
  };
  const onKey = (which: "start" | "end") => (e: KeyboardEvent) => {
    const now = which === "start" ? start : end;
    const move = which === "start" ? moveStart : moveEnd;
    const by = e.shiftKey ? 60 : snap;
    const to: Record<string, number> = { ArrowRight: now + by, ArrowUp: now + by, ArrowLeft: now - by, ArrowDown: now - by, PageUp: now + 60, PageDown: now - 60, Home: from, End: from + DAY };
    if (disabled || !(e.key in to)) return;
    e.preventDefault();
    move(to[e.key]!);
  };

  // A time left half typed goes back to the one on the sky when focus leaves the fields.
  const half = useRef(false);
  const left = useRef(0);
  useEffect(() => () => cancelAnimationFrame(left.current), []);
  const [turn, setTurn] = useState(0);
  const type = (which: "start" | "end") => (clock: string) => {
    half.current = !clock;
    if (!clock) return;
    const next = { ...times, [which]: clock };
    const [a, b] = spanOf(next);
    if (value === undefined) setOwn(next);
    onValueChange?.(next, detailsOf(a, b));
  };

  const pct = (m: number) => `${Math.round(((m - from) / DAY) * 100000) / 1000}%`;
  const altitudeAt = (m: number) => sunAltitude(instantOf(date, m, timeZone), place);
  const grips = [
    { key: "start" as const, m: start, name: startLabel, lo: from, hi: latest },
    { key: "end" as const, m: end, name: endLabel, lo: start + least, hi: from + DAY },
  ];
  const night = from > 0;
  const [y = 2000, mo = 1, d = 1] = date.split("-").map(Number);
  const nextDay = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" }).format(Date.UTC(y, mo - 1, d + 1));
  const rounded = Math.ceil(from / 360) * 360;
  const marks = Array.from({ length: 5 }, (_, i) => rounded + i * 360).filter((m) => m <= from + DAY);
  const markText = (m: number) => (night && m === DAY ? nextDay : hourCycle === 24 ? clockOf(m).slice(0, 2) : shownClock(m, 12).replace(":00", ""));

  return (
    <div role="group" aria-label={label} data-slot="daylight-range" aria-disabled={disabled || undefined} className={cn("w-full min-w-0", disabled && "opacity-60", className)}>
      {/* Time runs left to right in every script. */}
      <div dir="ltr" className="px-3">
        <div
          ref={track}
          // The press would take focus off the handle it has just been given.
          onMouseDown={(e) => e.preventDefault()}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onLostPointerCapture={onUp}
          style={{ height: TALL }}
          className={cn("relative touch-pan-y select-none forced-color-adjust-none", disabled ? "cursor-not-allowed" : held ? "cursor-grabbing" : "cursor-pointer")}
        >
          <div aria-hidden="true" className="absolute inset-x-[-12px] inset-y-0 overflow-hidden rounded-xl" style={{ background: skyAt(-18).top }}>
            <div className="absolute inset-x-3 inset-y-0">
              {/* The edges of the picture go on past the first and the last minute. */}
              <span className="absolute inset-y-0 -left-3 w-3.5" style={{ background: `linear-gradient(${skyAt(altitudeAt(from)).top}, ${skyAt(altitudeAt(from)).low})` }} />
              <span className="absolute inset-y-0 -right-3 w-3.5" style={{ background: `linear-gradient(${skyAt(altitudeAt(from + DAY)).top}, ${skyAt(altitudeAt(from + DAY)).low})` }} />
              <span className="absolute inset-0" style={{ background: sky.top }} />
              <span className="absolute inset-0 [mask-image:linear-gradient(transparent,black)]" style={{ background: sky.low }} />
              {sky.stars.map((s) => (
                <span key={`${s.x}`} className="absolute rounded-full bg-white/70" style={{ left: `${s.x.toFixed(2)}%`, top: s.y, width: s.r, height: s.r }} />
              ))}
              <svg viewBox={`0 0 1000 ${TALL}`} preserveAspectRatio="none" className="absolute inset-0 size-full">
                <path d={sky.path} fill="none" stroke="white" strokeOpacity=".7" strokeWidth="1.25" strokeDasharray="1.5 4" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              </svg>
            </div>
            {/* The ground, which hides the sun when it is down. */}
            <svg viewBox="0 0 1000 40" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: TALL - GROUND + 6 }}>
              <path d="M0 8C90 3 160 2 250 6s190 5 300 1 170-6 260-2 130 5 190 2V40H0Z" fill="#101a2e" fillOpacity=".62" />
            </svg>
            <div className="absolute inset-x-3 inset-y-0">
              {Array.from({ length: 25 }, (_, i) => (
                <span key={i} className={cn("absolute bottom-0 w-px -translate-x-1/2 bg-white", (from / 60 + i) % 6 === 0 ? "h-2.5 opacity-80" : "h-1.5 opacity-45")} style={{ left: `${(i / 24) * 100}%` }} />
              ))}
              {/* What is left out goes quiet. */}
              <span className="absolute inset-y-0 -left-3 bg-background/65" style={{ width: `calc(${pct(start)} + 12px)` }} />
              <span className="absolute inset-y-0 -right-3 bg-background/65" style={{ left: pct(end) }} />
            </div>
          </div>

          <span aria-hidden="true" className={cn("absolute inset-y-0", !disabled && (held ? "cursor-grabbing" : "cursor-grab"))} style={{ left: pct(start), right: `calc(100% - ${pct(end)})` }} />
          {grips.map((g) => {
            const altitude = altitudeAt(g.m);
            const up = altitude >= -0.833;
            return (
              <button
                key={g.key}
                ref={(el) => void (handles.current[g.key === "start" ? 0 : 1] = el)}
                type="button"
                role="slider"
                data-grip={g.key}
                aria-label={g.name}
                aria-disabled={disabled || undefined}
                aria-valuemin={g.lo}
                aria-valuemax={g.hi}
                aria-valuenow={g.m}
                aria-valuetext={`${shownClock(g.m, hourCycle)}${g.m > DAY ? " the next day" : ""}, ${lightWord(altitude)}`}
                onKeyDown={onKey(g.key)}
                style={{ left: pct(g.m) }}
                // Each handle is taken from its own side, so both can be reached when they stand together.
                className={cn("group/grip absolute inset-y-0 w-8 outline-none pointer-coarse:w-11", g.key === "start" ? "-translate-x-[calc(100%-6px)]" : "-translate-x-1.5", disabled ? "cursor-not-allowed" : "cursor-ew-resize")}
              >
                <span className={cn("absolute inset-y-0 w-[3px] rounded-full bg-white shadow-[0_0_0_1px_rgb(16_26_46/0.35)]", g.key === "start" ? "right-[4.5px]" : "left-[4.5px]")} />
                <span
                  style={{ top: heightOf(altitude) }}
                  className={cn(
                    "absolute grid size-[22px] -translate-y-1/2 place-items-center rounded-full border-2 border-white shadow-[0_1px_4px_rgb(0_0_0/0.4)] transition-[background-color,scale] duration-(--su-dur) motion-reduce:transition-none",
                    g.key === "start" ? "right-[-5px]" : "left-[-5px]",
                    up ? "bg-[#ffc53d]" : "bg-[#3b4a7d]",
                    held && "group-focus/grip:scale-110",
                    "group-focus-visible/grip:outline-solid group-focus-visible/grip:outline-3 group-focus-visible/grip:outline-offset-2 group-focus-visible/grip:outline-ring",
                  )}
                />
              </button>
            );
          })}
        </div>
        <div aria-hidden="true" className="relative mt-1.5 h-4 text-[11.5px] leading-4 text-muted-foreground tabular-nums">
          {marks.map((m) => (
            <span key={m} className={cn("absolute whitespace-nowrap", m === from ? "-translate-x-1" : m === from + DAY ? "-translate-x-[calc(100%-4px)]" : "-translate-x-1/2")} style={{ left: pct(m) } as CSSProperties}>
              {markText(m)}
            </span>
          ))}
        </div>
      </div>

      <div
        className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(min(100%,8.75rem),1fr))] gap-3"
        // The list of times opens outside this element but inside this tree: focus that goes there has not left.
        onFocus={() => cancelAnimationFrame(left.current)}
        onBlur={() => {
          cancelAnimationFrame(left.current);
          left.current = requestAnimationFrame(() => {
            if (!half.current) return;
            half.current = false;
            setTurn((t) => t + 1);
          });
        }}
      >
        {grips.map((g) => (
          <div key={g.key} className="min-w-0">
            <label htmlFor={`${id}-${g.key}`} className="mb-1.5 block text-[13px] font-medium">
              {g.name}
              {g.key === "end" && end > DAY && <span className="font-normal text-muted-foreground">, {nextDay}</span>}
            </label>
            <TimePicker key={turn} id={`${id}-${g.key}`} aria-label={g.name} value={clockOf(g.m)} onValueChange={type(g.key)} hourCycle={hourCycle} minuteStep={Math.min(30, snap)} footer={false} disabled={disabled} />
          </div>
        ))}
      </div>

      <p className="mt-3 text-[13.5px] leading-relaxed tabular-nums">
        <span className="font-medium">{lengthText(details.minutes)}</span>
        <span className="text-muted-foreground">
          {!details.minutes ? "" : details.daylight >= details.minutes ? ", all of it in daylight" : details.daylight ? `, ${lengthText(details.daylight)} of it in daylight` : ", none of it in daylight"}
        </span>
      </p>
      <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12.5px] text-muted-foreground tabular-nums">
        {sky.events.map((e) => (
          <span key={e.at.getTime()} className="inline-flex items-center gap-1.5">
            <Sunrise down={e.kind === "set"} />
            {e.kind === "rise" ? "Sunrise" : "Sunset"} {shownClock(minutesOf(clockAt(e.at, timeZone)), hourCycle)}
          </span>
        ))}
        {!sky.events.length && <span>{sky.upAll ? "The sun does not set." : "The sun does not come up."}</span>}
        {shift !== 0 && <span>The clocks go {shift < 0 ? "forward" : "back"} in between, so it is {lengthText(Math.abs(shift))} {shift < 0 ? "shorter" : "longer"} than it looks.</span>}
      </p>
      {name && (
        <>
          <input type="hidden" name={`${name}-start`} value={times.start} disabled={disabled} />
          <input type="hidden" name={`${name}-end`} value={times.end} disabled={disabled} />
        </>
      )}
    </div>
  );
}

export default DaylightRange;
