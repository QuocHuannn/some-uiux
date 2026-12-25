"use client";
/** Revenue Globe: orders fly from the cities that place them to the home city on a dotted globe, beside a day timeline you can scrub or play back and the totals by region and city at that moment. */

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { AgentGlobe, type GlobeEvent, type GlobeRegion } from "@/components/ui/some-uiux/agent-globe/agent-globe";
import { AnimatedNumber } from "@/components/ui/some-uiux/animated-number";
import { cn, NONE, orSample } from "@/lib/some-uiux/utils";
import { SAMPLE_CITIES, SAMPLE_DAY, SAMPLE_HOME, SAMPLE_NOW, SAMPLE_REGIONS, type RevenueCity, type RevenueDay, type RevenueHome, type RevenueRegion } from "./revenue-globe-data";

export type { RevenueCity, RevenueDay, RevenueHome, RevenueRegion } from "./revenue-globe-data";
export { SAMPLE_CITIES, SAMPLE_DAY, SAMPLE_HOME, SAMPLE_NOW, SAMPLE_REGIONS, buildDay } from "./revenue-globe-data";

export interface RevenueGlobeProps {
  /** Where every order flies to. */
  home?: RevenueHome;
  regions?: RevenueRegion[];
  cities?: RevenueCity[];
  /** Orders and sales per city per bucket. */
  day?: RevenueDay;
  /** Seconds after the home city's midnight at first render. While `live`, the clock keeps running from here. Left out beside your own day, the whole day counts and nothing runs. */
  now?: number;
  /** Run the clock and fly new orders. Default true. */
  live?: boolean;
  /** Format a money amount. Default: US dollars, no cents. */
  formatMoney?: (n: number) => string;
  /** Colours for the regions, in order. Any canvas colour. */
  regionColors?: string[];
  title?: string;
  description?: string;
  /** Called when the shown moment changes by playback, scrubbing or going back to now. */
  onTimeChange?: (seconds: number) => void;
  className?: string;
}

type Mode = "live" | "play" | "hold";

const DAY = 86400;
const TICK = 250;
/** Playback speed: simulated seconds per real second (a quarter of an hour). */
const PLAY_RATE = 900;
const COLORS = ["rgb(99, 102, 241)", "rgb(14, 165, 233)", "rgb(217, 150, 30)", "rgb(16, 163, 127)"];
const HOUR_LABELS = ["Midnight", "6 AM", "Noon", "6 PM", "Midnight"];

const int = new Intl.NumberFormat("en-US");
const dollars = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
const pad = (n: number) => String(n).padStart(2, "0");
const clockText = (t: number, seconds = true) => {
  const s = Math.max(0, Math.min(DAY - 1, Math.floor(t)));
  const hm = `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}`;
  return seconds ? `${hm}:${pad(s % 60)}` : hm;
};

interface Prefix {
  orders: Record<string, Float64Array>;
  sales: Record<string, Float64Array>;
  bucket: number;
}

/** Prefix sums per city, so any moment's total is one lookup and one interpolation. */
function usePrefix(day: RevenueDay, cities: RevenueCity[]): Prefix {
  return useMemo(() => {
    const make = (rows: Record<string, number[]>) => {
      const out: Record<string, Float64Array> = {};
      for (const c of cities) {
        const src = rows[c.id] ?? [];
        const p = new Float64Array(src.length + 1);
        for (let i = 0; i < src.length; i++) p[i + 1] = p[i] + src[i];
        out[c.id] = p;
      }
      return out;
    };
    return { orders: make(day.orders), sales: make(day.sales), bucket: day.bucket };
  }, [day, cities]);
}

function at(p: Float64Array | undefined, t: number, bucket: number) {
  if (!p || p.length < 2) return 0;
  const x = Math.max(0, Math.min(p.length - 1, t / bucket));
  const i = Math.min(p.length - 2, Math.floor(x));
  return p[i] + (p[i + 1] - p[i]) * (x - i);
}

const totalAt = (prefix: Prefix, ids: string[], t: number) => {
  let orders = 0;
  let sales = 0;
  for (const id of ids) {
    orders += at(prefix.orders[id], t, prefix.bucket);
    sales += at(prefix.sales[id], t, prefix.bucket);
  }
  return { orders, sales };
};

const ring = "focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const hairline = "[border-color:color-mix(in_srgb,var(--foreground)_7%,transparent)]";

const NO_DAY: RevenueDay = { bucket: 3600, orders: {}, sales: {} };

export function RevenueGlobe(props: RevenueGlobeProps) {
  // The sample shop shows when no data is given. With some of it given, the missing rest is left out.
  const data = orSample(props, { home: SAMPLE_HOME, regions: SAMPLE_REGIONS, cities: SAMPLE_CITIES, day: SAMPLE_DAY, now: SAMPLE_NOW });
  return <RevenueGlobeView key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function RevenueGlobeView({ data, sample }: { data: RevenueGlobeProps; sample: boolean }) {
  const {
    home,
    regions = NONE,
    cities = NONE,
    day = NO_DAY,
    now,
    live: liveProp = true,
    formatMoney = dollars,
    regionColors = COLORS,
    title = "Orders by city",
    description = sample ? "Each order flies to the studio in Singapore. Turn the globe, pick a city, or play the day back." : `Turn the globe${data.cities ? ", pick a city" : ""}${data.day ? ", or play the day back" : ""}.`,
    onTimeChange,
    className,
  } = data;
  const prefix = usePrefix(day, cities);
  // Without a time of day the whole day counts and the clock stands still.
  const timed = now !== undefined;
  const live = liveProp && timed;
  const start = Math.max(0, Math.min(DAY - 1, now ?? DAY - 1));
  // The clock: `nowT` is the real present, `t` the moment on screen. Both live in a ref that every control writes first.
  const clock = useRef({ t: start, nowT: start, mode: (live ? "live" : "hold") as Mode });
  const [view, setView] = useState({ t: start, nowT: start, mode: (live ? "live" : "hold") as Mode });
  // A time of day that comes after mount sets the clock as it would have at the start.
  const [wasTimed, setWasTimed] = useState(timed);
  if (wasTimed !== timed) {
    setWasTimed(timed);
    setView({ t: start, nowT: start, mode: live ? "live" : "hold" });
  }
  useLayoutEffect(() => {
    clock.current = { t: start, nowT: start, mode: live ? "live" : "hold" };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when a time of day comes or goes
  }, [timed]);
  const [regionId, setRegionId] = useState<string | null>(null);
  const [cityId, setCityId] = useState<string | null>(null);
  const [events, setEvents] = useState<GlobeEvent[]>([]);
  const [message, setMessage] = useState("");
  const sectionRef = useRef<HTMLElement>(null);
  const playRef = useRef<HTMLButtonElement>(null);
  const seq = useRef(0);
  const carry = useRef<Record<string, number>>({});
  const onTime = useRef(onTimeChange);
  useEffect(() => {
    onTime.current = onTimeChange;
  }, [onTimeChange]);

  const colorOf = useMemo(() => new Map(regions.map((r, i) => [r.id, regionColors[i % regionColors.length] ?? COLORS[0]])), [regions, regionColors]);
  const cityById = useMemo(() => new Map(cities.map((c) => [c.id, c])), [cities]);
  const allIds = useMemo(() => cities.map((c) => c.id), [cities]);

  const commit = useCallback((announce?: string) => {
    const c = clock.current;
    setView({ t: c.t, nowT: c.nowT, mode: c.mode });
    onTime.current?.(c.t);
    if (announce) setMessage(announce);
  }, []);

  /** Turns the orders placed between two moments into arcs: whole orders per city, the busiest first, a few per tick. */
  const fly = useCallback(
    (from: number, to: number, max: number) => {
      const span = to - from;
      if (span <= 0 || span > 3600) {
        carry.current = {};
        return;
      }
      const due: { id: string; c: number }[] = [];
      for (const city of cities) {
        const got = at(prefix.orders[city.id], to, prefix.bucket) - at(prefix.orders[city.id], from, prefix.bucket);
        const c = (carry.current[city.id] ?? 0) + got;
        carry.current[city.id] = c;
        if (c >= 1) due.push({ id: city.id, c });
      }
      if (!due.length) return;
      due.sort((a, b) => b.c - a.c);
      const fresh: GlobeEvent[] = due.slice(0, max).map(({ id }) => {
        carry.current[id] = Math.min(1.5, (carry.current[id] ?? 1) - 1);
        seq.current += 1;
        return { id: `o${seq.current}`, from: id, to: home?.id ?? id, color: colorOf.get(cityById.get(id)?.region ?? "") };
      });
      if (home) setEvents((list) => [...list, ...fresh].slice(-24));
    },
    [cities, prefix, home, colorOf, cityById],
  );

  // One ticking clock, only while the block is on screen and the tab is visible.
  const [active, setActive] = useState(false);
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    let seen = false;
    const sync = () => setActive(seen && !document.hidden);
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      sync();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", sync);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  // Turning `live` off holds the present; turning it on again picks the clock back up if the view was at the present.
  useEffect(() => {
    const c = clock.current;
    if (!live && c.mode === "live") c.mode = "hold";
    else if (live && c.mode === "hold" && c.t >= c.nowT) c.mode = "live";
    else return;
    commit();
  }, [live, commit]);

  const running = active && (live || view.mode === "play");
  useEffect(() => {
    if (!running) return;
    let acc = 0;
    let last = performance.now();
    const id = window.setInterval(() => {
      const c = clock.current;
      const t0 = performance.now();
      // A late tick (a throttled tab) counts at most two ticks, so time never jumps.
      const dt = Math.min(TICK * 2, t0 - last);
      last = t0;
      let changed = false;
      if (live) {
        acc += dt;
        while (acc >= 1000) {
          acc -= 1000;
          if (c.nowT < DAY - 1) {
            c.nowT += 1;
            changed = true;
          }
        }
      }
      const before = c.t;
      let note: string | undefined;
      if (c.mode === "live" && c.t !== c.nowT) {
        c.t = c.nowT;
        fly(before, c.t, 3);
      } else if (c.mode === "play") {
        c.t = Math.min(c.nowT, c.t + (PLAY_RATE * dt) / 1000);
        if (c.t >= c.nowT) {
          c.t = c.nowT;
          c.mode = live ? "live" : "hold";
          note = live ? "Caught up to now." : `End of the day so far, ${clockText(c.t, false)}.`;
        }
        fly(before, c.t, 4);
        changed = true;
      }
      if (changed || c.t !== before) commit(note);
    }, TICK);
    return () => window.clearInterval(id);
  }, [running, live, fly, commit]);

  const scrubTo = (t: number) => {
    const c = clock.current;
    c.t = Math.max(0, Math.min(c.nowT, Math.round(t)));
    c.mode = live && c.t >= c.nowT ? "live" : "hold";
    carry.current = {};
    commit();
  };

  const togglePlay = () => {
    const c = clock.current;
    if (c.mode === "play") {
      c.mode = "hold";
      commit(`Paused at ${clockText(c.t, false)}.`);
      return;
    }
    const fromStart = c.t >= c.nowT - 1;
    if (fromStart) c.t = 0;
    c.mode = "play";
    carry.current = {};
    commit(fromStart ? "Playing the day back from midnight." : `Playing from ${clockText(c.t, false)}.`);
  };

  const backToNow = () => {
    const c = clock.current;
    if (c.mode !== "play" && c.t >= c.nowT) return;
    c.t = c.nowT;
    c.mode = live ? "live" : "hold";
    carry.current = {};
    commit(`Back to now, ${clockText(c.t, false)}.`);
  };

  // What is on screen.
  const { t, nowT, mode } = view;
  const playing = mode === "play";
  const isLive = !playing && t >= nowT;
  const city = cityId ? cityById.get(cityId) : undefined;
  const region = regionId ? regions.find((r) => r.id === regionId) : undefined;
  const scopeIds = city ? [city.id] : region ? cities.filter((c) => c.region === region.id).map((c) => c.id) : allIds;
  const totals = totalAt(prefix, scopeIds, t);
  const average = totals.orders >= 1 ? totals.sales / totals.orders : 0;
  const scopeName = city ? city.name : region ? region.name : "All cities";
  const timeLine = !playing && t >= nowT ? (timed ? "so far today" : "the whole day") : `up to ${clockText(t, false)}`;

  const regionRows = regions.map((r) => {
    const ids = cities.filter((c) => c.region === r.id).map((c) => c.id);
    return { r, ...totalAt(prefix, ids, t) };
  });
  const allSales = regionRows.reduce((a, r) => a + r.sales, 0) || 1;
  const topShare = Math.max(...regionRows.map((r) => r.sales / allSales), 0.0001);

  // The city list keeps the order of the first render (busiest by then), so rows never jump while time moves.
  const ranked = useMemo(() => [...cities].sort((a, b) => at(prefix.sales[b.id], start, prefix.bucket) - at(prefix.sales[a.id], start, prefix.bucket)), [cities, prefix, start]);
  const cityRows = ranked.filter((c) => !regionId || c.region === regionId).slice(0, 6);

  // Hourly bars for the scope, up to the present.
  const hours = useMemo(() => {
    const out: number[] = [];
    for (let h = 0; h < 24; h++) {
      const a = h * 3600;
      const b = Math.min((h + 1) * 3600, nowT);
      out.push(b <= a ? 0 : totalAt(prefix, scopeIds, b).orders - totalAt(prefix, scopeIds, a).orders);
    }
    return out;
    // scopeIds is rebuilt each render; its content only changes with the scope.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefix, nowT, cityId, regionId]);
  const fullHours = useMemo(() => {
    let max = 0;
    for (let h = 0; h < 24; h++) max = Math.max(max, totalAt(prefix, scopeIds, (h + 1) * 3600).orders - totalAt(prefix, scopeIds, h * 3600).orders);
    return max || 1;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefix, cityId, regionId]);

  const globeRegions = useMemo<GlobeRegion[]>(() => [...(home ? [{ id: home.id, name: home.name, lat: home.lat, lon: home.lon }] : []), ...cities.map((c) => ({ id: c.id, name: c.name, lat: c.lat, lon: c.lon }))], [home, cities]);

  const centre = home ?? cities[0];
  const ranks = !!data.day && cities.length > 0;

  const say = (scope: string, ids: string[]) => {
    if (!data.day) return `${scope}.`;
    const x = totalAt(prefix, ids, clock.current.t);
    const c = clock.current;
    return `${scope}: ${formatMoney(x.sales)} from ${int.format(Math.round(x.orders))} orders ${c.mode !== "play" && c.t >= c.nowT ? (timed ? "so far today" : "over the whole day") : `up to ${clockText(c.t, false)}`}.`;
  };
  const pickCity = (id: string | null) => {
    const next = id === home?.id ? null : id;
    setCityId(next);
    const c = next ? cityById.get(next) : undefined;
    if (c && regionId && c.region !== regionId) setRegionId(null);
    setMessage(c ? say(c.name, [c.id]) : "Showing all cities.");
  };
  const pickRegion = (id: string) => {
    const next = regionId === id ? null : id;
    setRegionId(next);
    if (cityId && next && cityById.get(cityId)?.region !== next) setCityId(null);
    const r = regions.find((x) => x.id === next);
    setMessage(r ? say(r.name, cities.filter((c) => c.region === r.id).map((c) => c.id)) : "Showing all regions.");
  };

  const onKeyDown = (e: ReactKeyboardEvent<HTMLElement>) => {
    if (e.key !== "Escape" || e.defaultPrevented) return;
    if (cityId) pickCity(null);
    else if (regionId) {
      // The city list goes back to every region, so a focused row may leave: hand focus to the region's own button.
      const inList = (document.activeElement as HTMLElement | null)?.closest("[data-su-city-list]");
      const id = regionId;
      setRegionId(null);
      setMessage("Showing all regions.");
      if (inList) requestAnimationFrame(() => sectionRef.current?.querySelector<HTMLElement>(`[data-su-region="${CSS.escape(id)}"]`)?.focus());
    } else return;
    e.preventDefault();
  };

  // The timeline slider.
  const trackRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const fromPointer = (e: ReactPointerEvent) => {
    const box = trackRef.current?.getBoundingClientRect();
    if (!box || !box.width) return;
    scrubTo(((e.clientX - box.left) / box.width) * DAY);
  };
  const onSliderKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const c = clock.current;
    const big = e.shiftKey ? 3600 : 300;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") scrubTo(c.t + big);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") scrubTo(c.t - big);
    else if (e.key === "PageUp") scrubTo(c.t + 3600);
    else if (e.key === "PageDown") scrubTo(c.t - 3600);
    else if (e.key === "Home") scrubTo(0);
    else if (e.key === "End") scrubTo(c.nowT);
    else return;
    e.preventDefault();
  };

  return (
    <section ref={sectionRef} aria-label={title} onKeyDown={onKeyDown} className={cn("@container w-full", className)}>
      <div className="overflow-hidden rounded-2xl border border-border bg-card [border-color:color-mix(in_srgb,var(--foreground)_8%,transparent)] dark:[background:color-mix(in_srgb,var(--card)_82%,#000)]">
        <div className={cn("flex flex-wrap items-start justify-between gap-x-4 gap-y-2 border-b px-4 py-3.5 sm:px-5", hairline)}>
          <div className="min-w-0 max-w-[52ch]">
            <h3 className="text-[15px] font-semibold tracking-tight">{title}</h3>
            <p className="mt-0.5 text-[12.5px] text-muted-foreground">{description}</p>
          </div>
          {data.day && (timed || !isLive) && <div className="flex items-baseline gap-1.5 text-[12.5px]">
            <span className="text-muted-foreground">{isLive ? "Now" : playing ? "Playing back" : "Paused at"}</span>
            <span className="font-medium tabular-nums">{clockText(t)}</span>
            {home && <span className="text-muted-foreground">{home.zone}</span>}
          </div>}
        </div>
        <p className="sr-only" aria-live="polite">
          {message}
        </p>
        <div className="grid grid-cols-1 @[820px]:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <div className={cn("flex min-w-0 flex-col items-center gap-3 border-b px-3 pb-4 pt-3 @[820px]:border-b-0 @[820px]:border-r sm:px-5", hairline)}>
            <AgentGlobe
              regions={globeRegions}
              events={events}
              selected={cityId}
              onSelect={pickCity}
              initialView={{ lat: Math.max(-40, Math.min(40, (centre?.lat ?? 10) + 12)), lon: (centre?.lon ?? 28) - 8 }}
              spin={5}
              label={`Orders globe${home ? `, ${home.name} at the centre of the arcs` : ""}. Drag or use the arrow keys to turn it; click a city to select it, Escape clears.`}
              className="max-w-[520px]"
            />
            <div aria-hidden="true" className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-[11.5px] text-muted-foreground">
              {regions.map((r) => (
                <span key={r.id} className="inline-flex items-center gap-1.5">
                  <span className="h-[2px] w-3 rounded-full" style={{ background: colorOf.get(r.id) }} />
                  {r.name}
                </span>
              ))}
            </div>
            {data.day && <div className="w-full">
              <div className="flex items-center gap-3">
                <button
                  ref={playRef}
                  type="button"
                  onClick={togglePlay}
                  aria-label={playing ? "Pause" : isLive ? "Play the day from midnight" : "Play from here"}
                  className={cn(
                    "grid size-9 flex-none place-items-center rounded-full border bg-background text-foreground transition-[background-color,transform] duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted active:scale-[0.96] motion-reduce:active:scale-100",
                    hairline,
                    ring,
                  )}
                >
                  {playing ? (
                    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="currentColor">
                      <rect x="3.5" y="2.5" width="3" height="11" rx="1" />
                      <rect x="9.5" y="2.5" width="3" height="11" rx="1" />
                    </svg>
                  ) : (
                    <svg aria-hidden="true" viewBox="0 0 16 16" className="ml-0.5 size-3.5" fill="currentColor">
                      <path d="M4.5 2.9v10.2a.8.8 0 0 0 1.2.7l8.2-5.1a.8.8 0 0 0 0-1.4L5.7 2.2a.8.8 0 0 0-1.2.7Z" />
                    </svg>
                  )}
                </button>
                <div
                  ref={trackRef}
                  role="slider"
                  tabIndex={0}
                  aria-label="Time of day"
                  aria-valuemin={0}
                  aria-valuemax={Math.floor(nowT)}
                  aria-valuenow={Math.floor(t)}
                  aria-valuetext={`${clockText(t, false)}${home ? ` ${home.zone}` : ""}${isLive && timed ? ", now" : ""}`}
                  onKeyDown={onSliderKey}
                  onPointerDown={(e) => {
                    if (e.button !== 0) return;
                    e.currentTarget.setPointerCapture(e.pointerId);
                    dragging.current = true;
                    fromPointer(e);
                  }}
                  onPointerMove={(e) => dragging.current && fromPointer(e)}
                  onPointerUp={() => (dragging.current = false)}
                  onPointerCancel={() => (dragging.current = false)}
                  className={cn("relative h-12 min-w-0 flex-1 cursor-ew-resize touch-none select-none rounded-md", ring)}
                >
                  <div aria-hidden="true" className="absolute inset-x-0 bottom-0 top-2 flex items-end gap-[2px]">
                    {hours.map((v, h) => {
                      const past = h * 3600 < t;
                      return (
                        <span
                          key={h}
                          className={cn("block flex-1 origin-bottom rounded-[2px] transition-[background-color,transform] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", past ? "bg-[color-mix(in_srgb,var(--foreground)_42%,transparent)]" : "bg-[color-mix(in_srgb,var(--foreground)_14%,transparent)]")}
                          style={{ height: "100%", transform: `scaleY(${(v > 0 ? Math.max(0.04, v / fullHours) : 0.02).toFixed(4)})` }}
                        />
                      );
                    })}
                  </div>
                  <div aria-hidden="true" className="pointer-events-none absolute inset-y-0" style={{ left: `${((t / DAY) * 100).toFixed(3)}%` }}>
                    <span className="absolute inset-y-0 -ml-px w-[2px] rounded-full bg-foreground" />
                    <span className="absolute -top-0.5 -ml-[5px] size-[10px] rounded-full border-2 border-card bg-foreground" />
                  </div>
                </div>
              </div>
              <div className="mt-1.5 flex items-center gap-3">
                <div className="w-9 flex-none" />
                <div aria-hidden="true" className="flex min-w-0 flex-1 justify-between text-[11px] text-muted-foreground">
                  {HOUR_LABELS.map((l, i) => (
                    <span key={i} className={cn(i > 0 && i < 4 && "@max-[400px]:hidden")}>
                      {l}
                    </span>
                  ))}
                </div>
              </div>
              <div className="mt-2 flex justify-end">
                <button
                  type="button"
                  onClick={backToNow}
                  aria-disabled={isLive}
                  className={cn(
                    "inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-medium transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)",
                    isLive ? "cursor-default text-muted-foreground" : "bg-muted text-foreground hover:bg-[color-mix(in_srgb,var(--foreground)_10%,transparent)]",
                    ring,
                  )}
                >
                  <span aria-hidden="true" className={cn("size-1.5 rounded-full", isLive ? "bg-emerald-500" : "bg-[color-mix(in_srgb,var(--foreground)_35%,transparent)]")} />
                  {timed ? (isLive ? "Showing now" : "Back to now") : isLive ? "Showing the whole day" : "Show the whole day"}
                </button>
              </div>
            </div>}
          </div>
          <div className="flex min-w-0 flex-col gap-5 p-4 sm:p-5">
            <div>
              <p className="mb-2 text-[12px] text-muted-foreground">
                {scopeName}{data.day && `, ${timeLine}`}
              </p>
              <dl className={cn("grid grid-cols-3 divide-x rounded-xl border [&>div]:border-[inherit]", hairline)}>
                {[
                  { k: "sales", label: "Sales", v: totals.sales, f: formatMoney },
                  { k: "orders", label: "Orders", v: totals.orders, f: (n: number) => int.format(Math.round(n)) },
                  { k: "avg", label: "Avg. order", v: average, f: formatMoney },
                ].map((m) => (
                  <div key={m.k} className="min-w-0 px-3 py-2.5 @max-[440px]:px-2.5">
                    <dt className="text-[11.5px] text-muted-foreground">{m.label}</dt>
                    <dd className="mt-0.5 truncate text-[18px] font-semibold leading-tight tracking-tight tabular-nums @max-[440px]:text-[15px]">
                      {data.day ? <AnimatedNumber value={Math.round(m.v)} format={m.f} /> : <span className="text-muted-foreground">-</span>}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
            {regions.length > 0 && <div>
              <h4 className="mb-1.5 flex justify-between text-[12px] font-medium text-muted-foreground">
                <span>By region</span>
                {ranks && <span className="font-normal">Share of sales</span>}
              </h4>
              <ul className="-mx-1.5 grid gap-0.5">
                {regionRows.map(({ r, sales }) => {
                  const share = sales / allSales;
                  const on = regionId === r.id;
                  return (
                    <li key={r.id}>
                      <button
                        type="button"
                        data-su-region={r.id}
                        aria-pressed={on}
                        aria-label={ranks ? `${r.name}: ${formatMoney(sales)}, ${Math.round(share * 100)}% of sales` : r.name}
                        onClick={() => pickRegion(r.id)}
                        className={cn(
                          "grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 rounded-lg px-1.5 py-1.5 text-left text-[13px] transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)]",
                          on && "bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)]",
                          ring,
                        )}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <span aria-hidden="true" className="size-2 flex-none rounded-full" style={{ background: colorOf.get(r.id) }} />
                          <span className="truncate font-medium">{r.name}</span>
                          {ranks && <span className="flex-none text-[11.5px] tabular-nums text-muted-foreground">{Math.round(share * 100)}%</span>}
                        </span>
                        {ranks && <span className="text-[12.5px] tabular-nums">{formatMoney(sales)}</span>}
                        {ranks && <span aria-hidden="true" className="col-span-2 mt-1.5 block h-[3px] overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--foreground)_8%,transparent)]">
                          <span className="block h-full origin-left rounded-full transition-transform duration-(--su-dur-slow) ease-(--su-ease-inout) motion-reduce:transition-none" style={{ transform: `scaleX(${(share / topShare).toFixed(4)})`, background: colorOf.get(r.id) }} />
                        </span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>}
            {cities.length > 0 && <div>
              <h4 className="mb-1.5 flex justify-between text-[12px] font-medium text-muted-foreground">
                <span>{data.day ? "Busiest cities" : "Cities"}{region ? `, ${region.name}` : ""}</span>
                {data.day && <span className="font-normal">Sales and orders</span>}
              </h4>
              <ul data-su-city-list="" className="-mx-1.5 grid gap-0.5">
                {cityRows.map((c) => {
                  const x = totalAt(prefix, [c.id], t);
                  const on = cityId === c.id;
                  return (
                    <li key={c.id}>
                      <button
                        type="button"
                        aria-pressed={on}
                        aria-label={`${c.name}, ${c.country}${data.day ? `: ${formatMoney(x.sales)} from ${int.format(Math.round(x.orders))} orders` : ""}`}
                        onClick={() => pickCity(on ? null : c.id)}
                        className={cn(
                          "grid w-full grid-cols-[minmax(0,1fr)_auto_4.5rem] items-center gap-x-3 rounded-lg px-1.5 py-1.5 text-left text-[13px] transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)]",
                          on && "bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)]",
                          ring,
                        )}
                      >
                        <span className="flex min-w-0 items-baseline gap-1.5">
                          <span className="truncate font-medium">{c.name}</span>
                          <span className="flex-none text-[11px] text-muted-foreground">{c.country}</span>
                        </span>
                        {data.day && <span className="text-[12.5px] tabular-nums">{formatMoney(x.sales)}</span>}
                        {data.day && <span className="text-right text-[12px] tabular-nums text-muted-foreground">{int.format(Math.round(x.orders))}</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>}
          </div>
        </div>
      </div>
    </section>
  );
}

export default RevenueGlobe;
