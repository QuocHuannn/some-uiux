"use client";
/** @registry name="world-clock" type="ui" title="World Clock" description="Cities with their time now, day or night, how far ahead or behind you, and tomorrow or yesterday. Drag one line across all of them to see another hour, with the shared working hours marked. Right across clock changes, half-hour zones and the date line." */

/**
 * WorldClock: every city lies on the same 24 hours, the day on your own clock, so one line cuts all of them at the same
 * moment. It follows the clock until somebody drags it, and Now lets it go again. All of it is worked out from instants
 * through Intl: a day with 23 or 25 hours is simply shorter or longer.
 */

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { useFlip } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { deviceTimeZone, isValidTimeZone, listTimeZoneIds, offsetAt, splitZone, TimezonePicker, useMinute, usesTwelveHours, zonedFormat } from "@/components/ui/some-uiux/timezone-picker/timezone-picker";
import { aheadText, cityKey, cityTime, clockChange, dayAround, daySpans, isDay, midnights, MINUTE_MS, sameTime, sharedSpans, workSpans, type Span, type WorldCity } from "./world-clock-utils";

export * from "./world-clock-utils";

export const WORLD_CLOCK_MESSAGES = {
  now: "Now",
  today: "Today",
  tomorrow: "Tomorrow",
  yesterday: "Yesterday",
  /** Two dates away, which happens across the Pacific. */
  daysOn: "{n} days on",
  daysBack: "{n} days back",
  here: "You",
  ahead: "ahead",
  behind: "behind",
  same: "same time",
  hours: "{n} h",
  minutes: "{n} min",
  day: "Day",
  night: "Night",
  together: "Everyone at work {spans}",
  apart: "No hour when everyone is at work",
  change: "Clocks change",
  previous: "Day before",
  next: "Day after",
  line: "Time",
  add: "Add a city",
  remove: "Remove {city}",
  removed: "{city} removed",
  added: "{city} added",
  clock: "Clock",
  h24: "24 h",
  h12: "12 h",
};
export type WorldClockMessages = typeof WORLD_CLOCK_MESSAGES;

export interface WorldClockProps {
  /** The cities, in order. Give them with `onCitiesChange` to keep the list yourself. */
  cities?: readonly WorldCity[];
  defaultCities?: readonly WorldCity[];
  /** False takes Add and Remove away. Default true. */
  editable?: boolean;
  onCitiesChange?: (cities: WorldCity[]) => void;
  /** Your own zone. Default: the one of the device, read after mount. A city in the same zone stands for it. */
  home?: string;
  /** Working hours where a city does not name its own. Default ["09:00", "17:00"]. */
  workHours?: readonly [string, string];
  /** 0 is Sunday. Default Monday to Friday. */
  workDays?: readonly number[];
  /** Default: the habit of the locale. */
  hourCycle?: 12 | 24;
  onHourCycleChange?: (cycle: 12 | 24) => void;
  /** What the line snaps to, in minutes. Default 15. */
  step?: number;
  /** Called with the moment under the line, and null when it goes back to now. */
  onTimeChange?: (at: Date | null) => void;
  /** A fixed moment instead of the clock, for a preview. */
  now?: Date;
  /** Default "en-US". */
  locale?: string;
  /** Names the clock for screen readers. Default "World clock". */
  label?: string;
  messages?: Partial<WorldClockMessages>;
  className?: string;
}

const NOBODY: readonly WorldCity[] = [];
const OFFICE = ["09:00", "17:00"] as const;
const WEEK = [1, 2, 3, 4, 5] as const;
const NIGHT = "color-mix(in oklab, var(--foreground) 15%, var(--card))";
const DAY = "color-mix(in oklab, var(--color-amber-400) 20%, var(--card))";
const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

const Sun = () => (
  <svg {...S}>
    <circle cx="8" cy="8" r="2.75" />
    <path d="M8 1.75v1.5M8 12.75v1.5M1.75 8h1.5M12.75 8h1.5M3.6 3.6l1 1M11.4 11.4l1 1M12.4 3.6l-1 1M4.6 11.4l-1 1" />
  </svg>
);
const Moon = () => (
  <svg {...S}>
    <path d="M13.25 9.4A5.6 5.6 0 0 1 6.6 2.75a5.6 5.6 0 1 0 6.65 6.65Z" />
  </svg>
);
const Cross = () => (
  <svg {...S}>
    <path d="m4.5 4.5 7 7M11.5 4.5l-7 7" />
  </svg>
);
const Turn = ({ back }: { back?: boolean }) => (
  <svg {...S} className="rtl:-scale-x-100">
    <path d={back ? "M10 3.5 5.5 8l4.5 4.5" : "M6 3.5 10.5 8 6 12.5"} />
  </svg>
);
const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (all, k: string) => String(values[k] ?? all));

export function WorldClock({ cities: citiesProp, defaultCities = NOBODY, editable = true, onCitiesChange, home: homeProp, workHours = OFFICE, workDays = WEEK, hourCycle, onHourCycleChange, step = 15, onTimeChange, now: fixed, locale = "en-US", label = "World clock", messages, className }: WorldClockProps) {
  const t = { ...WORLD_CLOCK_MESSAGES, ...messages };
  const [own, setOwn] = useState<readonly WorldCity[] | null>(null);
  // A zone the browser does not know would throw on every read.
  const listed = citiesProp ?? own ?? defaultCities;
  const cities = useMemo(() => {
    const seen = new Set<string>();
    return listed.filter((c) => isValidTimeZone(c.timeZone) && !seen.has(cityKey(c)) && seen.add(cityKey(c)));
  }, [listed]);
  const [device, setDevice] = useState<string | null>(null);
  useEffect(() => {
    // Only the browser knows its zone.
    const adopt = () => setDevice(deviceTimeZone());
    adopt();
  }, []);
  const home = homeProp && isValidTimeZone(homeProp) ? homeProp : device;
  const minute = useMinute();
  const now = fixed ? fixed.getTime() : minute;
  const [ownCycle, setOwnCycle] = useState<12 | 24 | null>(null);
  const twelve = usesTwelveHours(locale, hourCycle ?? ownCycle ?? undefined);
  const [picked, setPicked] = useState<number | null>(null);
  const [said, setSaid] = useState("");
  const at = picked ?? now;
  const ready = at !== null && home !== null;

  /* ── Rows: you first ── */
  const rows = useMemo(() => {
    if (!home) return cities.map((city) => ({ city, mine: false }));
    const own = cities.find((c) => c.timeZone === home);
    return [{ city: own ?? { timeZone: home }, mine: true }, ...cities.filter((c) => c !== own).map((city) => ({ city, mine: false }))];
  }, [cities, home]);
  const nameOf = (c: WorldCity) => c.name ?? splitZone(c.timeZone).city;

  /* ── The day on the line ── */
  const dayStart = ready ? dayAround(at, home).start : 0;
  const range = useMemo<Span | null>(() => (dayStart && home ? dayAround(dayStart, home) : null), [dayStart, home]);
  const hoursKey = workHours.join();
  const daysKey = workDays.join();
  const tracks = useMemo(() => {
    if (!range) return null;
    const hours = hoursKey.split(",") as [string, string];
    const days = daysKey.split(",").filter(Boolean).map(Number);
    return rows.map(({ city }) => ({ light: daySpans(city, range), work: workSpans(city, range, hours, days), dates: midnights(city.timeZone, range), change: clockChange(city.timeZone, range) }));
  }, [rows, range, hoursKey, daysKey]);
  const shared = useMemo(() => (tracks && rows.length > 1 ? sharedSpans(tracks.map((x) => x.work)) : null), [tracks, rows]);
  const length = range ? range.end - range.start : 1;
  const share = (ms: number) => (range ? ((ms - range.start) / length) * 100 : 0);

  /* ── Words ── */
  const clock = (ms: number, zone: string) => zonedFormat(zone, { hour: twelve ? "numeric" : "2-digit", minute: "2-digit", hourCycle: twelve ? "h12" : "h23" }, locale).format(ms);
  const dateText = (ms: number, zone: string, long = false) => zonedFormat(zone, long ? { weekday: "long", day: "numeric", month: "long" } : { weekday: "short", day: "numeric", month: "short" }, locale).format(ms);
  const dayWord = (n: number) => (n === 1 ? t.tomorrow : n === -1 ? t.yesterday : n > 1 ? fill(t.daysOn, { n }) : n < -1 ? fill(t.daysBack, { n: -n }) : "");
  // The end of a day reads 24:00, not 00:00 of the day before.
  const spanText = (s: Span) => `${clock(s.start, home!)} – ${range && s.end === range.end && !twelve ? "24:00" : clock(s.end, home!)}`;
  const together = shared && (shared.length ? fill(t.together, { spans: shared.map(spanText).join(", ") }) : t.apart);

  /* ── Moving the line ── */
  const track = useRef<HTMLDivElement>(null);
  const handle = useRef<HTMLDivElement>(null);
  const grid = Math.max(1, step) * MINUTE_MS;
  const place = (ms: number | null) => {
    if (ms === picked) return;
    setPicked(ms);
    onTimeChange?.(ms === null ? null : new Date(ms));
  };
  /** Snaps to the clock at home, whose zone may be half an hour or 45 minutes off the full hour. */
  const snap = (ms: number, round = Math.round) => {
    const off = offsetAt(ms, home!) * MINUTE_MS;
    return round((ms + off) / grid) * grid - off;
  };
  const drag = (e: PointerEvent) => {
    const r = track.current?.getBoundingClientRect();
    if (!r || !range) return;
    const ms = range.start + Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * length;
    place(Math.min(range.end - grid, Math.max(range.start, snap(ms))));
  };
  const dragging = useRef<number | null>(null);
  const onDown = (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || !ready || !(e.target as Element).closest("[data-wc-track]")) return;
    dragging.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    // The page must not pick text while the line moves, and the keys should work on it afterwards.
    e.preventDefault();
    handle.current?.focus({ preventScroll: true });
    drag(e);
  };
  const onMove = (e: PointerEvent) => dragging.current === e.pointerId && drag(e);
  const onUp = (e: PointerEvent) => dragging.current === e.pointerId && (dragging.current = null);
  const onKey = (e: KeyboardEvent) => {
    if (!ready || !range || e.metaKey || e.ctrlKey || e.altKey) return;
    // From a time between two steps the first press goes to the next step.
    const by = (n: number) => place(snap(at, n > 0 ? Math.floor : Math.ceil) + n);
    const hour = 3_600_000;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") by(e.shiftKey ? hour : grid);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") by(e.shiftKey ? -hour : -grid);
    else if (e.key === "PageUp") by(hour);
    else if (e.key === "PageDown") by(-hour);
    else if (e.key === "Home") place(range.start);
    else if (e.key === "End") place(range.end - grid);
    else if (e.key === "Escape" && picked !== null) place(null);
    else return;
    e.preventDefault();
  };

  /* ── The list ── */
  const list = useRef<HTMLUListElement>(null);
  useFlip(list);
  const addBox = useRef<HTMLDivElement>(null);
  const change = (next: WorldCity[]) => {
    if (citiesProp === undefined) setOwn(next);
    onCitiesChange?.(next);
  };
  const refocus = useRef<number | null>(null);
  const remove = (city: WorldCity) => {
    refocus.current = rows.findIndex((r) => r.city === city);
    change(cities.filter((c) => c !== city));
    setSaid(fill(t.removed, { city: nameOf(city) }));
  };
  // Focus goes to the row that took its place, or to Add.
  useLayoutEffect(() => {
    const i = refocus.current;
    if (i === null) return;
    refocus.current = null;
    const buttons = list.current?.querySelectorAll<HTMLElement>("[data-wc-remove]") ?? [];
    (buttons[Math.min(i - 1, buttons.length - 1)] ?? addBox.current?.querySelector("button"))?.focus();
  }, [rows]);
  // Zones that are on the list already would only make a second row of the same.
  const taken = rows.map((r) => r.city.timeZone).join();
  const offered = useMemo(() => (device ? listTimeZoneIds().filter((z) => !taken.split(",").includes(z)) : []), [device, taken]);

  const spoken = ready ? `${clock(at, home)}, ${dateText(at, home, true)}. ${rows.slice(1, 7).map((r) => `${nameOf(r.city)} ${clock(at, r.city.timeZone)}${cityTime(at, r.city.timeZone, home).day ? ` ${dayWord(cityTime(at, r.city.timeZone, home).day)}` : ""}`).join(", ")}` : "";
  const ticks = range && home ? [0, 6, 12, 18].map((h) => sameWall(range.start, home, h)).filter((x) => x < range.end) : [];
  const change12 = (v: string) => {
    const cycle = v === "12" ? 12 : 24;
    if (hourCycle === undefined) setOwnCycle(cycle);
    onHourCycleChange?.(cycle);
  };

  return (
    <section data-slot="world-clock" aria-label={label} className={cn("@container w-full min-w-0 rounded-2xl border bg-card text-card-foreground shadow-xs", className)}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-2 border-b px-3 py-2.5 @2xl:gap-x-3 @2xl:px-4">
        <div className="flex items-center gap-0.5">
          <Button variant="ghost" size="md" icon={<Turn back />} aria-label={t.previous} disabled={!ready} onClick={() => ready && place(sameTime(at, home, -1))} />
          <p className="min-w-21 px-1 text-center text-[13.5px] font-medium whitespace-nowrap @2xl:min-w-44">
            {ready ? (
              <>
                <span className="@2xl:hidden">{dateText(at, home)}</span>
                <span className="hidden @2xl:inline">{dateText(at, home, true)}</span>
              </>
            ) : (
              "\u00a0"
            )}
          </p>
          <Button variant="ghost" size="md" icon={<Turn />} aria-label={t.next} disabled={!ready} onClick={() => ready && place(sameTime(at, home, 1))} />
        </div>
        <Button variant="secondary" size="sm" disabled={picked === null}
          onClick={() => {
            // This button switches itself off, and would drop the focus.
            handle.current?.focus({ preventScroll: true });
            place(null);
          }}
        >
          {t.now}
        </Button>
        <SegmentedControl
          size="sm"
          className="ms-auto"
          aria-label={t.clock}
          value={twelve ? "12" : "24"}
          onValueChange={change12}
          options={[
            { value: "24", label: t.h24 },
            { value: "12", label: t.h12 },
          ]}
        />
      </div>

      <div onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} className="relative px-3 @2xl:px-4">
        {/* The hours of your own day, with the handle of the line. */}
        <Lane
          track={
            <div ref={track} data-wc-track="" className="relative h-12 cursor-ew-resize touch-pan-y select-none">
              {ticks.map((x, i) => (
                <span key={x} aria-hidden="true" className={cn("absolute bottom-1.5 text-[11.5px] leading-none whitespace-nowrap text-muted-foreground tabular-nums", ready && Math.abs(share(x) + (i === 0 ? 3 : 0) - share(at)) < 5 && "opacity-0")} style={{ left: `${share(x)}%`, translate: i === 0 ? undefined : "-50% 0" }}>
                  {twelve ? zonedFormat(home!, { hour: "numeric", hourCycle: "h12" }, locale).format(x) : clock(x, home!)}
                </span>
              ))}
              {ready && (
                <div className="pointer-events-none absolute inset-y-0" style={{ left: `${share(at)}%` }}>
                  <div
                    ref={handle}
                    role="slider"
                    tabIndex={0}
                    aria-label={t.line}
                    aria-valuemin={0}
                    aria-valuemax={Math.round(length / MINUTE_MS)}
                    aria-valuenow={Math.round((at - range!.start) / MINUTE_MS)}
                    aria-valuetext={spoken}
                    onKeyDown={onKey}
                    className={cn("pointer-events-auto absolute top-1 left-0 grid h-6.5 cursor-ew-resize place-items-center rounded-full bg-foreground px-2.5 text-[12.5px] font-semibold whitespace-nowrap text-background tabular-nums", focusRing)}
                    // Leans inwards at both ends of the day, so it is never cut off.
                    style={{ translate: `${-lean(share(at))}% 0` }}
                  >
                    {clock(at, home)}
                  </div>
                  <span aria-hidden="true" className="absolute top-7 -bottom-px left-0 w-0.5 -translate-x-1/2 bg-foreground" />
                </div>
              )}
            </div>
          }
        />

        <ul ref={list} aria-label={label} className="relative">
          {rows.map(({ city, mine }, i) => {
            const time = ready ? cityTime(at, city.timeZone, home) : null;
            const look = tracks?.[i];
            const light = ready ? isDay(city, at) : true;
            const name = nameOf(city);
            return (
              <li key={mine ? "home" : cityKey(city)} data-su-flip={mine ? "home" : cityKey(city)} className="border-t first:border-t-0">
                <Lane
                  className="py-2.5 @2xl:py-0"
                  name={
                    <>
                      <p className="flex min-w-0 items-baseline gap-2">
                        <span dir="auto" className="min-w-0 truncate text-[14px] font-medium">
                          {name}
                        </span>
                        {mine && <span className="flex-none rounded-full bg-muted px-1.5 text-[11.5px] leading-4.5 font-medium text-muted-foreground">{t.here}</span>}
                        {/* The note takes what the name leaves. */}
                        {city.note && (
                          <span className="min-w-0 flex-1 truncate text-[12.5px] text-muted-foreground">
                            <bdi>{city.note}</bdi>
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 truncate text-[12.5px] text-muted-foreground tabular-nums">
                        {time ? (mine ? dateText(at!, city.timeZone, true) : aheadText(time.ahead, t)) : "\u00a0"}
                        {!!look?.change && <span className="text-amber-800 dark:text-amber-300"> · {t.change}</span>}
                      </p>
                    </>
                  }
                  time={
                    <>
                      <div className="min-w-0 text-end">
                        <p className="flex items-center justify-end gap-1.5">
                          <span role="img" aria-label={light ? t.day : t.night} className={cn("[&_svg]:size-4", !ready && "invisible", light ? "text-amber-700 dark:text-amber-300" : "text-muted-foreground")}>
                            {light ? <Sun /> : <Moon />}
                          </span>
                          <time className="text-[17px] leading-5 font-semibold tracking-[-0.01em] whitespace-nowrap tabular-nums" dateTime={ready ? new Date(at).toISOString() : undefined}>
                            {ready ? clock(at, city.timeZone) : "–"}
                          </time>
                        </p>
                        {!!time?.day && <p className="mt-0.5 text-[12px] leading-4 font-medium text-muted-foreground">{dayWord(time.day)}</p>}
                      </div>
                      {editable && (mine ? <span className="w-7 flex-none pointer-coarse:w-9" /> : <Button data-wc-remove="" variant="ghost" size="sm" icon={<Cross />} aria-label={fill(t.remove, { city: name })} onClick={() => remove(city)} />)}
                    </>
                  }
                  track={
                    <div data-wc-track="" aria-hidden="true" className="relative h-9 cursor-ew-resize touch-pan-y select-none @2xl:h-15">
                      <div className="absolute inset-0 overflow-hidden rounded-[8px] @2xl:inset-y-3" style={look ? { background: gradient(look.light, share) } : { background: "var(--muted)" }}>
                        {look?.work.map((s) => (
                          <span key={s.start} className="absolute bottom-0 h-1.5 rounded-t-[3px] bg-[color:var(--chart-1)]" style={{ left: `${share(s.start)}%`, width: `${share(s.end) - share(s.start)}%` }} />
                        ))}
                        {look?.dates.map((d) => (
                          <span key={d} className="absolute inset-y-0 border-l border-foreground/45 pt-1 pl-1.5 text-[11px] leading-none font-medium whitespace-nowrap text-foreground/80" style={share(d) > 82 ? { right: `${100 - share(d)}%`, borderLeft: 0, borderRight: "1px solid color-mix(in oklab, var(--foreground) 45%, transparent)", padding: "4px 6px 0 0" } : { left: `${share(d)}%` }}>
                            {share(d) > 82 ? dateText(d - 1, city.timeZone) : dateText(d, city.timeZone)}
                          </span>
                        ))}
                      </div>
                      {shared?.map((s) => (
                        <span key={s.start} className="absolute inset-y-0 border-x border-dashed border-[color:color-mix(in_oklab,var(--chart-1)_70%,transparent)] bg-[color:color-mix(in_oklab,var(--chart-1)_12%,transparent)]" style={{ left: `${share(s.start)}%`, width: `${share(s.end) - share(s.start)}%` }} />
                      ))}
                      {ready && <span className="absolute -top-px bottom-0 w-0.5 -translate-x-1/2 bg-foreground" style={{ left: `${share(at)}%` }} />}
                    </div>
                  }
                />
              </li>
            );
          })}
        </ul>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 border-t px-3 py-2.5 @2xl:px-4">
        <p className="flex min-w-0 items-center gap-2 text-[13px] text-muted-foreground tabular-nums">
          {together && (
            <>
              <span aria-hidden="true" className={cn("h-3 w-3 flex-none rounded-[3px] border border-dashed", shared?.length ? "border-[color:var(--chart-1)] bg-[color:color-mix(in_oklab,var(--chart-1)_16%,transparent)]" : "border-muted-foreground/50")} />
              {together}
            </>
          )}
        </p>
        {editable && (
          <div ref={addBox} className="w-full @md:w-56">
            <TimezonePicker
              aria-label={t.add}
              placeholder={t.add}
              timeZones={offered}
              showDeviceZone={false}
              at={at ?? undefined}
              hourCycle={twelve ? 12 : 24}
              locale={locale}
              value=""
              onValueChange={(zone) => {
                change([...cities, { timeZone: zone }]);
                setSaid(fill(t.added, { city: splitZone(zone).city }));
              }}
            />
          </div>
        )}
      </div>
      <p role="status" className="sr-only">
        {said}
      </p>
    </section>
  );
}

/** The instant when the clock at home reads `hour` on the day that starts at `start`. */
function sameWall(start: number, home: string, hour: number): number {
  // Takes off what the clocks have jumped since midnight.
  const guess = start + hour * 3_600_000;
  const shift = clockChange(home, { start, end: guess });
  return guess - shift * MINUTE_MS;
}

/** Name, the day, time. Under 672px the day goes below the other two. */
function Lane({ name, track, time, className }: { name?: ReactNode; track: ReactNode; time?: ReactNode; className?: string }) {
  return (
    <div className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 @2xl:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_9.5rem] @2xl:gap-x-4", className)}>
      <div className={cn("min-w-0", !name && "hidden @2xl:block")}>{name}</div>
      <div className="col-span-2 row-start-2 min-w-0 @2xl:col-span-1 @2xl:col-start-2 @2xl:row-start-1">{track}</div>
      <div className={cn("flex items-center justify-end gap-1", !time && "hidden @2xl:flex")}>{time}</div>
    </div>
  );
}

/** How much of the handle, in percent, lies left of the line. */
const lean = (share: number) => (share < 7 ? (share / 7) * 50 : share > 93 ? 50 + ((share - 93) / 7) * 50 : 50);

/** Light and dark with a short dawn and dusk between them. */
function gradient(light: readonly Span[], share: (ms: number) => number): string {
  const soft = 1.6;
  const stops: string[] = [];
  for (const s of light) {
    const [a, b] = [share(s.start), share(s.end)];
    if (a > 0) stops.push(`${NIGHT} ${a - soft}%`, `${DAY} ${a + soft}%`);
    if (b < 100) stops.push(`${DAY} ${b - soft}%`, `${NIGHT} ${b + soft}%`);
    else if (a <= 0) return DAY;
  }
  return stops.length ? `linear-gradient(90deg in oklab, ${stops.join(", ")})` : NIGHT;
}

export default WorldClock;
