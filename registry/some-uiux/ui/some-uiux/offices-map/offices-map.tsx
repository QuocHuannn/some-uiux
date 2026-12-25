"use client";
/**
 * Offices Map: a team's offices on a dotted world, lit where it is daytime now and dim where it is night. Every office
 * is a marker with its city and local time; offices inside working hours pulse. Arcs fly between open offices whenever
 * the map is on screen, a pointed or focused office fans faint routes to the others, and one card follows the chosen
 * office on a spring with its local time, hours, offset from the viewer, team and address. Narrower than 620px, labels
 * drop out and city buttons above a card in the flow take over.
 *
 * The clock is read through useSyncExternalStore with a blank server snapshot, so the server and the first client
 * render match and everything time-based fills in right after hydration, then turns over on the minute.
 */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { createSpring, type SpringHandle } from "@/lib/some-uiux/motion";
import { landDots, mapGeometry, type MapGeometry } from "@/lib/some-uiux/world-land";
import { useInView, usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { Avatar, AvatarGroup } from "../avatar";
import { hoursNote, isOpen, localClock, offsetNote, sampleOffices, subsolar, sunHeight, type LocalClock, type Office } from "./offices-map-data";

export type { Office, OfficePerson } from "./offices-map-data";
export { sampleOffices } from "./offices-map-data";

export interface OfficesMapProps {
  offices?: Office[];
  /** Section heading. */
  title?: string;
  /** A line under the heading. */
  description?: string;
  /** The open card's office id when you own the state; null means none. Omit it to let the block keep it. */
  activeOfficeId?: string | null;
  /** The office open on first render when uncontrolled. Default the first office. */
  defaultActiveOfficeId?: string | null;
  /** Reports the new id, or null, whenever the card moves to another office or closes. */
  onActiveOfficeChange?: (id: string | null) => void;
  /** [from, to) on each office's own clock; Saturday and Sunday stay closed. Default [9, 18]. */
  workingHours?: [number, number];
  /** Arcs fly between open offices whenever the map is on screen. Default true. */
  autoplay?: boolean;
  className?: string;
}

/** The crop leaves out the far south, where nobody has an office. */
const CROP: [number, number, number, number] = [-168, -50, 180, 78];
const COLUMNS = 118;
const WIDE = 620;
const CARD_W = 248;
/** Room kept under the map (from 620px) so the card can hang below an office near the bottom. */
const BELOW = 64;
const LEVELS = [0.22, 0.32, 0.44, 0.56, 0.7];

let land: { geo: MapGeometry; dots: { x: number; y: number; lat: number; lon: number }[] } | null = null;
/** The dot grid with each dot's position on Earth, built once per page. */
function getLand() {
  if (!land) {
    const geo = mapGeometry("equal-earth", CROP);
    const dots = landDots(geo, COLUMNS).flatMap(([x, y]) => {
      const p = geo.invert(x, y);
      return p ? [{ x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, lat: p[0], lon: p[1] }] : [];
    });
    land = { geo, dots };
  }
  return land;
}

const subscribeMinute = (cb: () => void) => {
  let t: ReturnType<typeof setTimeout>;
  const arm = () => {
    t = setTimeout(
      () => {
        cb();
        arm();
      },
      60_000 - (Date.now() % 60_000) + 50,
    );
  };
  arm();
  return () => clearTimeout(t);
};
const minuteNow = () => Math.floor(Date.now() / 60_000);
const noMinute = () => null;

const SunIcon = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
    <circle cx="8" cy="8" r="2.75" />
    <path d="M8 1.75v1.5M8 12.75v1.5M1.75 8h1.5M12.75 8h1.5M3.6 3.6l1.05 1.05M11.35 11.35l1.05 1.05M3.6 12.4l1.05-1.05M11.35 4.65l1.05-1.05" />
  </svg>
);
const MoonIcon = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round">
    <path d="M12.9 9.9A5.25 5.25 0 0 1 6.1 3.1a5.25 5.25 0 1 0 6.8 6.8Z" />
  </svg>
);

interface Flight {
  key: number;
  from: string;
  to: string;
}

/** A curve between two map points that bows north by a share of the distance. */
function arcPath(a: [number, number], b: [number, number]) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const cx = (a[0] + b[0]) / 2;
  const cy = Math.min(a[1], b[1]) - d * 0.24;
  return `M${a[0].toFixed(1)} ${a[1].toFixed(1)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
}

/**
 * Shows a team's offices on a dotted world with live local times, open state, day and night, flying arcs and a card
 * that travels to the chosen office. For pages that introduce a team working across time zones.
 */
export function OfficesMap(props: OfficesMapProps) {
  // Data that comes after the sample starts afresh.
  return <OfficesMapView key={props.offices ? "data" : "sample"} {...props} />;
}

function OfficesMapView({
  offices = sampleOffices,
  title = "Where to find us",
  description = offices === sampleOffices ? "Six studios on local hours. Pick one to see who works there and when they are in." : "Pick one to see who works there and when they are in.",
  activeOfficeId,
  defaultActiveOfficeId,
  onActiveOfficeChange,
  workingHours = [9, 18],
  autoplay = true,
  className,
}: OfficesMapProps) {
  const uid = useId();
  const { geo, dots } = getLand();
  const minute = useSyncExternalStore(subscribeMinute, minuteNow, noMinute);
  const reduced = useReducedMotion();
  const visible = usePageVisible();

  const root = useRef<HTMLElement>(null);
  const mapBox = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const live = useRef<HTMLParagraphElement>(null);
  const markerEls = useRef(new Map<string, HTMLButtonElement>());
  const inView = useInView(mapBox, "0px");
  const [box, setBox] = useState({ w: 0, h: 0 });

  // West to east: the arrow-key order and the order of the city buttons.
  const ordered = useMemo(() => [...offices].sort((a, b) => a.lon - b.lon), [offices]);
  const point = useMemo(() => new Map(offices.map((o) => [o.id, geo.project(o.lat, o.lon)])), [offices, geo]);

  // Undefined until somebody opens or closes one: then the first is open, also when the offices come after mount.
  const [innerActive, setInnerActive] = useState(defaultActiveOfficeId);
  const requested = activeOfficeId !== undefined ? activeOfficeId : innerActive !== undefined ? innerActive : (ordered[0]?.id ?? null);
  const active = offices.find((o) => o.id === requested) ?? null;
  const setActive = (id: string | null) => {
    if (id === requested) return;
    if (activeOfficeId === undefined) setInnerActive(id);
    onActiveOfficeChange?.(id);
  };
  const [tabId, setTabId] = useState<string | null>(null);
  const tabStop = offices.some((o) => o.id === tabId) ? tabId : (active?.id ?? ordered[0]?.id ?? null);

  /* ── Clock-derived values (blank until hydrated) ── */
  const ms = minute === null ? null : minute * 60_000;
  const clocks = useMemo(() => (ms === null ? null : new Map<string, LocalClock>(offices.map((o) => [o.id, localClock(ms, o.timeZone)]))), [ms, offices]);
  const openIds = useMemo(() => (clocks ? offices.filter((o) => isOpen(clocks.get(o.id)!, workingHours)).map((o) => o.id) : []), [clocks, offices, workingHours]);
  const viewerOffset = ms === null ? 0 : -new Date(ms).getTimezoneOffset();
  const sun = useMemo(() => (ms === null ? null : subsolar(ms)), [ms]);
  const shade = useMemo(() => {
    const paths = LEVELS.map(() => [] as string[]);
    for (const d of dots) {
      // Before the clock is known every dot takes the middle level.
      let level = 2;
      if (sun) {
        const h = sunHeight(d.lat, d.lon, sun);
        level = h > 0.2 ? 4 : h > 0.05 ? 3 : h > -0.05 ? 2 : h > -0.2 ? 1 : 0;
      }
      paths[level]!.push(`M${d.x} ${d.y}h0`);
    }
    return paths.map((p) => p.join(""));
  }, [dots, sun]);
  const openText = clocks === null ? "" : openIds.length === 0 ? "Every studio is closed right now" : openIds.length === offices.length ? "Every studio is open right now" : `Open now: ${offices.filter((o) => openIds.includes(o.id)).map((o) => o.city).join(", ")}`;

  // The live region speaks only when the open set changes after the first reading, never on load.
  const spoken = useRef<string | null>(null);
  useEffect(() => {
    if (!openText) return;
    if (spoken.current !== null && spoken.current !== openText && live.current) live.current.textContent = openText;
    spoken.current = openText;
  }, [openText]);

  /* ── Size and the card spring ── */
  useLayoutEffect(() => {
    const el = mapBox.current;
    if (!el) return;
    const measure = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);
  const springs = useRef<{ x: SpringHandle; y: SpringHandle } | null>(null);
  const placed = useRef(false);
  useLayoutEffect(() => {
    const write = () => {
      const s = springs.current;
      if (s && card.current) card.current.style.transform = `translate3d(${s.x.value.toFixed(1)}px, ${s.y.value.toFixed(1)}px, 0)`;
    };
    springs.current = { x: createSpring(0, { config: { stiffness: 170, damping: 22 }, onUpdate: write }), y: createSpring(0, { config: { stiffness: 170, damping: 22 }, onUpdate: write }) };
    const s = springs.current;
    return () => {
      s.x.stop();
      s.y.stop();
    };
  }, []);
  useLayoutEffect(() => {
    const s = springs.current;
    const el = card.current;
    const m = mapBox.current;
    if (!s || !el || !m) return;
    // Read the size here rather than from state, so the first paint after hydration is already in place.
    const w = m.clientWidth;
    const h = m.clientHeight;
    if (!active || w < WIDE) {
      placed.current = false;
      s.x.stop();
      s.y.stop();
      el.style.transform = "";
      return;
    }
    const p = point.get(active.id)!;
    const mx = (p[0] / geo.width) * w;
    const my = (p[1] / geo.height) * h;
    const ch = el.offsetHeight;
    // The card may use the gap above the map and the room reserved under it, never the heading.
    const clampX = (v: number) => Math.max(0, Math.min(w - CARD_W, v));
    const clampY = (v: number) => Math.max(-16, Math.min(h + BELOW - ch, v));
    // Below or above (whichever side has more room) first, then beside. Each spot scores the offices it would hide
    // (its own office counts heavily); the lowest wins, so the card rarely sits on a marker someone may point at next.
    const vertical = my < h * 0.48 ? [my + 18, my - ch - 18] : [my - ch - 18, my + 18];
    const spots: [number, number][] = [
      [clampX(mx - CARD_W / 2), clampY(vertical[0]!)],
      [clampX(mx + 18), clampY(my - ch / 2)],
      [clampX(mx - CARD_W - 18), clampY(my - ch / 2)],
      [clampX(mx - CARD_W / 2), clampY(vertical[1]!)],
      [clampX(mx + 18), clampY(my + 18)],
      [clampX(mx - CARD_W - 18), clampY(my + 18)],
      [clampX(mx + 18), clampY(my - ch - 18)],
      [clampX(mx - CARD_W - 18), clampY(my - ch - 18)],
    ];
    const marks = offices.map((o) => {
      const [px, py] = point.get(o.id)!;
      return { own: o.id === active.id, x: (px / geo.width) * w, y: (py / geo.height) * h };
    });
    const score = ([sx, sy]: [number, number]) => marks.reduce((n, m) => n + (m.x > sx - 10 && m.x < sx + CARD_W + 10 && m.y > sy - 10 && m.y < sy + ch + 10 ? (m.own ? 100 : 1) : 0), 0);
    let best = spots[0]!;
    let bestScore = score(best);
    for (const spot of spots.slice(1)) {
      const sc = score(spot);
      if (sc < bestScore) [best, bestScore] = [spot, sc];
    }
    const [x, y] = best;
    if (!placed.current) {
      s.x.jump(x);
      s.y.jump(y);
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      placed.current = true;
    } else {
      s.x.set(x);
      s.y.set(y);
    }
  }, [active, box, point, geo, offices]);

  /* ── Autoplay arcs ── */
  const [flights, setFlights] = useState<Flight[]>([]);
  const flightKey = useRef(0);
  const openRef = useRef(openIds);
  useEffect(() => {
    openRef.current = openIds;
  }, [openIds]);
  const playing = autoplay && inView && visible && !reduced && offices.length > 1;
  useEffect(() => {
    if (!playing) return;
    const launch = () => {
      const pool = openRef.current.length >= 2 ? openRef.current : offices.map((o) => o.id);
      const from = pool[Math.floor(Math.random() * pool.length)]!;
      const rest = pool.filter((id) => id !== from);
      const to = rest[Math.floor(Math.random() * rest.length)]!;
      setFlights((f) => [...f.slice(-3), { key: ++flightKey.current, from, to }]);
    };
    const first = setTimeout(launch, 600);
    const t = setInterval(launch, 2300);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [playing, offices]);

  /* ── Keyboard ── */
  // Focus handed back to a marker after closing must not open its card again.
  const quietFocus = useRef(false);
  const focusOffice = (id: string, quiet = false) => {
    setTabId(id);
    quietFocus.current = quiet;
    markerEls.current.get(id)?.focus();
    quietFocus.current = false;
  };
  const onMarkerKey = (e: KeyboardEvent<HTMLButtonElement>, id: string) => {
    const i = ordered.findIndex((o) => o.id === id);
    const n = ordered.length;
    const next = e.key === "ArrowRight" || e.key === "ArrowDown" ? ordered[(i + 1) % n] : e.key === "ArrowLeft" || e.key === "ArrowUp" ? ordered[(i - 1 + n) % n] : e.key === "Home" ? ordered[0] : e.key === "End" ? ordered[n - 1] : undefined;
    if (!next) return;
    e.preventDefault();
    focusOffice(next.id);
  };
  const close = () => {
    const id = active?.id;
    const inCard = card.current?.contains(document.activeElement);
    setActive(null);
    if (id && inCard) focusOffice(id, true);
  };

  const clockOf = (o: Office) => clocks?.get(o.id);
  const markerName = (o: Office) => {
    const c = clockOf(o);
    const state = c ? (isOpen(c, workingHours) ? "open" : "closed") : "";
    return `${o.city}, ${o.country}.${c ? ` ${c.time} local time, ${state}.` : ""} ${o.headcount} ${o.headcount === 1 ? "person" : "people"}.`;
  };
  const cardId = `${uid}-card`;
  const activeClock = active ? clockOf(active) : undefined;
  const activeOpen = activeClock ? isOpen(activeClock, workingHours) : false;
  const activeDay = active && sun ? sunHeight(active.lat, active.lon, sun) > 0 : true;

  return (
    <section
      ref={root}
      aria-labelledby={`${uid}-h`}
      data-live={inView && visible ? "true" : "false"}
      onKeyDown={(e) => {
        if (e.key === "Escape" && active) {
          e.preventDefault();
          close();
        }
      }}
      className={cn("group/offices @container w-full", className)}
    >
      <div className="flex flex-col gap-2">
        <h2 id={`${uid}-h`} className="text-[clamp(24px,4.4cqw,34px)] leading-tight font-semibold tracking-[-0.02em] text-balance">
          {title}
        </h2>
        {description && <p className="max-w-[56ch] text-[14.5px] text-pretty text-muted-foreground">{description}</p>}
        <p className="mt-1 inline-flex min-h-5 items-center gap-2 text-[13px] text-muted-foreground">
          <span aria-hidden="true" className={cn("size-2 rounded-full", openIds.length ? "bg-current" : "bg-muted-foreground/50", openIds.length ? STATE_TEXT.finished : "")} />
          {openText}
        </p>
        <p ref={live} aria-live="polite" className="sr-only" />
      </div>

      <div className="relative mt-6 @[620px]:pb-16">
      <div ref={mapBox} className="relative w-full" style={{ aspectRatio: `${geo.width} / ${geo.height}` }}>
        <svg viewBox={`0 0 ${geo.width} ${geo.height}`} aria-hidden="true" className="absolute inset-0 size-full overflow-visible text-foreground">
          {shade.map((d, i) => (d ? <path key={i} d={d} fill="none" stroke="currentColor" strokeOpacity={LEVELS[i]} strokeWidth={geo.width / COLUMNS / 2} strokeLinecap="round" /> : null))}
          {active &&
            offices
              .filter((o) => o.id !== active.id)
              .map((o) => <path key={`${active.id}-${o.id}`} d={arcPath(point.get(active.id)!, point.get(o.id)!)} fill="none" stroke="var(--primary)" strokeOpacity={0.35} strokeWidth={1} strokeDasharray="3 5" vectorEffect="non-scaling-stroke" className="animate-[su-offices-map-in_400ms_var(--su-ease-out)] motion-reduce:animate-none" />)}
          {flights.map((f) => {
            const a = point.get(f.from);
            const b = point.get(f.to);
            if (!a || !b) return null;
            return (
              <g key={f.key}>
                <path
                  d={arcPath(a, b)}
                  pathLength={1}
                  fill="none"
                  stroke="var(--primary)"
                  strokeWidth={1.6}
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                  style={{ strokeDasharray: 1, strokeDashoffset: 1 }}
                  className="animate-[su-offices-map-fly_1800ms_var(--su-ease-inout)_forwards] group-data-[live=false]/offices:[animation-play-state:paused]"
                  onAnimationEnd={() => setFlights((list) => list.filter((x) => x.key !== f.key))}
                />
                <circle cx={b[0]} cy={b[1]} r={9} fill="none" stroke="var(--primary)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" opacity={0} style={{ transformBox: "fill-box", transformOrigin: "center" }} className="animate-[su-offices-map-ping_800ms_var(--su-ease-out)_900ms] group-data-[live=false]/offices:[animation-play-state:paused]" />
              </g>
            );
          })}
        </svg>

        {offices.map((o) => {
          const p = point.get(o.id)!;
          const c = clockOf(o);
          const open = c ? isOpen(c, workingHours) : false;
          const isActive = active?.id === o.id;
          const left = o.labelSide === "left";
          return (
            <div key={o.id} className="absolute" style={{ left: `${(p[0] / geo.width) * 100}%`, top: `${(p[1] / geo.height) * 100}%` }}>
              <button
                ref={(el) => {
                  if (el) markerEls.current.set(o.id, el);
                  else markerEls.current.delete(o.id);
                }}
                type="button"
                tabIndex={o.id === tabStop ? 0 : -1}
                aria-label={markerName(o)}
                aria-expanded={isActive}
                aria-controls={isActive ? cardId : undefined}
                onFocus={() => {
                  setTabId(o.id);
                  if (!quietFocus.current) setActive(o.id);
                }}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") setActive(o.id);
                }}
                onClick={() => setActive(o.id)}
                onKeyDown={(e) => onMarkerKey(e, o.id)}
                className={cn("absolute top-0 left-0 grid size-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full pointer-coarse:size-10", focusRing)}
              >
                {open && <span aria-hidden="true" className="absolute size-2.5 rounded-full bg-primary/50 animate-[su-offices-map-pulse_2400ms_var(--su-ease-out)_infinite] group-data-[live=false]/offices:[animation-play-state:paused] motion-reduce:hidden" />}
                <span aria-hidden="true" className={cn("relative size-2.5 rounded-full transition-transform duration-(--su-dur-fast) ease-(--su-ease-out)", open ? "bg-primary" : "border-2 border-muted-foreground bg-background", isActive && "scale-[1.35] shadow-[0_0_0_3px_color-mix(in_oklab,var(--primary)_22%,transparent)]")} />
              </button>
              <span aria-hidden="true" className={cn("pointer-events-none absolute top-0 -translate-y-1/2 rounded-[5px] bg-background/85 px-1 py-0.5 text-[11.5px] leading-none whitespace-nowrap", left ? "right-3.5" : "left-3.5", "@max-[620px]:hidden")}>
                <span className={cn("font-medium", isActive ? "text-foreground" : "text-foreground/80")}>{o.city}</span> <span className="text-muted-foreground tabular-nums">{c?.time ?? "--:--"}</span>
              </span>
            </div>
          );
        })}

      </div>

      {/* Under 620px: city buttons, then the card in the flow. From 620px: the card floats over the map, placed by the spring. */}
      <ul aria-label="Studios" className="-mx-1 mt-5 flex gap-1.5 overflow-x-auto px-1 py-1 @[620px]:hidden">
            {ordered.map((o) => (
              <li key={o.id} className="shrink-0">
                <button
                  type="button"
                  aria-pressed={active?.id === o.id}
                  onClick={() => setActive(o.id)}
                  className={cn("h-8 rounded-full px-3 text-[13px] whitespace-nowrap text-muted-foreground shadow-[0_0_0_1px_var(--border)] transition-colors hover:text-foreground aria-pressed:bg-muted aria-pressed:text-foreground aria-pressed:shadow-[0_0_0_1.5px_var(--foreground)] pointer-coarse:h-10", focusRing)}
                >
                  {o.city}
                </button>
              </li>
            ))}
      </ul>
      {active && (
        <div ref={card} className="mt-3 @[620px]:absolute @[620px]:top-0 @[620px]:left-0 @[620px]:z-10 @[620px]:mt-0 @[620px]:w-[248px] @[620px]:will-change-transform">
          <OfficeCard id={cardId} office={active} clock={activeClock} open={activeOpen} day={activeDay} hours={workingHours} viewerOffset={viewerOffset} onClose={close} />
        </div>
      )}
      </div>
    </section>
  );
}

function OfficeCard({ id, office, clock, open, day, hours, viewerOffset, onClose }: { id: string; office: Office; clock?: LocalClock; open: boolean; day: boolean; hours: [number, number]; viewerOffset: number; onClose: () => void }) {
  const team = office.team ?? [];
  return (
    <div id={id} role="group" aria-labelledby={`${id}-city`} className="relative rounded-[12px] bg-card px-3.5 py-3 text-card-foreground shadow-[0_0_0_1px_var(--border)] @[620px]:shadow-[0_0_0_1px_var(--border),0_12px_32px_-12px_rgb(0_0_0/0.28)]">
      <div key={office.id} className="flex flex-col gap-2 animate-[su-offices-map-swap_240ms_var(--su-ease-out)] motion-reduce:animate-none">
        <div className="flex items-start justify-between gap-3 pr-6">
          <div className="min-w-0">
            <h3 id={`${id}-city`} className="text-[15px] leading-5 font-semibold break-words">
              {office.city}
            </h3>
            <p className="text-[12.5px] leading-4 text-muted-foreground">{office.country}</p>
          </div>
          <p className="inline-flex shrink-0 items-center gap-1.5 text-[14px] leading-5 font-medium tabular-nums">
            <span className="text-muted-foreground">{day ? <SunIcon /> : <MoonIcon />}</span>
            <span className="sr-only">{day ? "Daytime, " : "Night-time, "}local time </span>
            {clock?.time ?? "--:--"}
          </p>
        </div>
        {clock && (
          <div className="flex flex-col text-[12.5px] leading-[18px]">
            <p className={cn("inline-flex items-center gap-1.5", open ? STATE_TEXT.finished : "text-muted-foreground")}>
              <span aria-hidden="true" className={cn("size-1.5 shrink-0 rounded-full bg-current", !open && "opacity-60")} />
              {hoursNote(clock, hours)}
            </p>
            <p className="pl-3 text-muted-foreground">{offsetNote(clock.offset, viewerOffset)}</p>
          </div>
        )}
        <div className="flex items-center gap-2">
          {team.length > 0 && (
            <AvatarGroup size="sm" decorative>
              {team.slice(0, 3).map((p) => (
                <Avatar key={p.name} label={p.name} src={p.src} initials={Array.from(p.name)[0]} />
              ))}
            </AvatarGroup>
          )}
          <span className="text-[12.5px] text-muted-foreground">
            {office.headcount} {office.headcount === 1 ? "person" : "people"}
          </span>
        </div>
        <p className="border-t border-border pt-2 text-[12.5px] leading-[18px] text-muted-foreground break-words">{office.address}</p>
      </div>
      <button type="button" aria-label={`Close ${office.city}`} onClick={onClose} className={cn("absolute top-2 right-2 grid size-7 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground pointer-coarse:size-10", focusRing)}>
        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
          <path d="m4.5 4.5 7 7M11.5 4.5l-7 7" />
        </svg>
      </button>
    </div>
  );
}

export default OfficesMap;
