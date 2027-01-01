"use client";
/* Adapted from Malay146/uibrik (MIT, Copyright (c) 2026 uibrik) components/energy-flow/energy-flow.tsx at 5752467.
   Rewritten for some-uiux: your meter readings instead of a simulation, one set of flows behind every figure so what comes
   in always equals what goes out, the diagram follows the time you pick on the day, and homes without a battery. */

import { useEffect, useId, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { TickNumber } from "@/lib/some-uiux/motion";
import { useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { Button } from "@/components/ui/some-uiux/button";
import { energyOf, flowsOf, gridPower, inTo, LINKS, outOf, roundedFlows, shares, type EnergyLink, type EnergyNode, type EnergyReading } from "./energy-flow-utils";

export * from "./energy-flow-utils";

export interface EnergyFlowProps {
  /** The day so far, oldest first. The last one is now. */
  readings: readonly EnergyReading[];
  title?: ReactNode;
  /** A muted line under the title: the address, the date. */
  meta?: ReactNode;
  /** The node whose links are picked out. */
  selected?: EnergyNode | null;
  defaultSelected?: EnergyNode | null;
  onSelect?: (node: EnergyNode | null) => void;
  /** The moment on show, in minutes since midnight, or null while it follows the last reading. */
  onMomentChange?: (at: number | null) => void;
  /** Default "en-US". */
  locale?: string;
  /** 12 or 24. Default 24. */
  hourCycle?: 12 | 24;
  /** Heading level of the title. Default 3. */
  headingLevel?: 2 | 3 | 4;
  className?: string;
}

const NAME: Record<EnergyNode, string> = { solar: "Solar", battery: "Battery", grid: "Grid", home: "Home" };
const HUE: Record<EnergyNode, string> = {
  solar: "var(--chart-4)",
  battery: "var(--chart-3)",
  grid: "var(--chart-1)",
  home: "var(--foreground)",
};
const SPOT: Record<EnergyNode, [number, number]> = { solar: [170, 34], grid: [44, 112], home: [296, 112], battery: [170, 190] };
type Curve = [number, number, number, number, number, number, number, number];
const bend = (a: EnergyNode, b: EnergyNode): Curve => {
  const [x1, y1] = SPOT[a];
  const [x2, y2] = SPOT[b];
  if (x1 === x2 || y1 === y2) return [x1, y1, x1 + (x2 - x1) / 3, y1 + (y2 - y1) / 3, x1 + ((x2 - x1) * 2) / 3, y1 + ((y2 - y1) * 2) / 3, x2, y2];
  // Leaves the top and bottom nodes straight down or up, and meets the side nodes level.
  const lean = (x: number, y: number, ox: number, oy: number): [number, number] => (x === 170 ? [x, y + (oy - y) * 0.7] : [x + (ox - x) * 0.55, y]);
  return [x1, y1, ...lean(x1, y1, x2, y2), ...lean(x2, y2, x1, y1), x2, y2];
};
const CURVES = Object.fromEntries(LINKS.map((l) => [l.id, bend(l.from, l.to)])) as Record<EnergyLink, Curve>;
const pathOf = ([a, b, c, d, e, f, g, h]: Curve) => `M${a} ${b}C${c} ${d} ${e} ${f} ${g} ${h}`;
/** A point and heading 62% of the way along, clear of the crossing in the middle. */
const arrowOf = ([a, b, c, d, e, f, g, h]: Curve) => {
  const t = 0.62;
  const u = 1 - t;
  const p = (p0: number, p1: number, p2: number, p3: number) => u ** 3 * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t ** 3 * p3;
  const v = (p0: number, p1: number, p2: number, p3: number) => u * u * (p1 - p0) + 2 * u * t * (p2 - p1) + t * t * (p3 - p2);
  return `translate(${p(a, c, e, g).toFixed(1)} ${p(b, d, f, h).toFixed(1)}) rotate(${((Math.atan2(v(b, d, f, h), v(a, c, e, g)) * 180) / Math.PI).toFixed(1)})`;
};
const DOT_GAP = 14;
/** Less than this is a meter's noise, not a flow. */
const IDLE = 0.05;

const GLYPH: Record<EnergyNode, ReactNode> = {
  solar: (
    <>
      <circle cx="10" cy="10" r="3.5" fill="currentColor" />
      <path d="M10 2v1.8M10 16.2V18M2 10h1.8M16.2 10H18M4.3 4.3l1.3 1.3M14.4 14.4l1.3 1.3M15.7 4.3l-1.3 1.3M5.6 14.4l-1.3 1.3" />
    </>
  ),
  battery: (
    <>
      <rect x="5.5" y="4.5" width="9" height="13" rx="2" />
      <path d="M8.5 2.5h3M10.8 7.6 8.4 11h3.2l-2.4 3.4" />
    </>
  ),
  grid: <path d="M10 2.5 5.5 17.5M10 2.5l4.5 15M4 6.5h12M5 10.5h10M7.9 9.5l6 8M12.1 9.5l-6 8" />,
  home: <path d="M3.5 9.2 10 3.5l6.5 5.7M5.2 8v8.5h9.6V8M8.4 16.5v-4h3.2v4" />,
};

export function EnergyFlow({ readings, title = "Energy", meta, selected: selectedProp, defaultSelected = null, onSelect, onMomentChange, locale = "en-US", hourCycle = 24, headingLevel = 3, className }: EnergyFlowProps) {
  const id = useId();
  const root = useRef<HTMLElement>(null);
  const { live } = useLive(root);
  const Heading = `h${headingLevel}` as "h2" | "h3" | "h4";
  const last = readings.length - 1;
  const [pick, setPick] = useState<number | null>(null);
  // A picked moment is a time, not a place in the list, so new readings do not shift it.
  const found = pick === null ? last : readings.findLastIndex((r) => r.at <= pick);
  const at = found < 0 ? 0 : found;
  // Shown to a tenth of a kW. The links are rounded and the nodes are their sums, so the figures add up on sight. Rounding
  // the nodes instead would invent a tenth bought or sold.
  const raw = readings[at];
  const flows = useMemo(() => roundedFlows(flowsOf(raw ?? { at: 0, solar: 0, home: 0 })), [raw]);
  const now = raw && { ...raw, solar: outOf(flows, "solar"), home: inTo(flows, "home"), battery: raw.battery === undefined ? undefined : inTo(flows, "battery") - outOf(flows, "battery") };
  const following = pick === null || at === last;
  const slider = useRef<HTMLInputElement>(null);

  const [ownSelected, setOwnSelected] = useState<EnergyNode | null>(defaultSelected);
  const selected = selectedProp !== undefined ? selectedProp : ownSelected;
  const [hover, setHover] = useState<EnergyNode | null>(null);
  const lit = hover ?? selected;
  const select = (node: EnergyNode | null) => {
    if (selectedProp === undefined) setOwnSelected(node);
    onSelect?.(node);
  };

  const hasBattery = readings.some((r) => r.battery !== undefined || r.charge !== undefined);
  const nodes = (["solar", "grid", "home", "battery"] as const).filter((n) => n !== "battery" || hasBattery);
  const today = useMemo(() => energyOf(readings.slice(0, at + 1)), [readings, at]);
  const number = useMemo(() => new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }), [locale]);
  const time = (min: number, short?: boolean) => {
    // A fixed UTC day: the minutes are already on the home's clock. The end of the day reads 24:00, not 00:00.
    if (hourCycle === 24 && min >= 1440) return "24:00";
    return new Intl.DateTimeFormat(locale, { hour: hourCycle === 24 ? "2-digit" : "numeric", minute: short && hourCycle === 12 ? undefined : "2-digit", hourCycle: hourCycle === 24 ? "h23" : "h12", timeZone: "UTC" }).format(Date.UTC(2026, 0, 1, 0, min));
  };

  // The dots: one loop moves each link's dashes at its own speed and eases towards a new speed, so nothing jumps.
  const dots = useRef(new Map<EnergyLink, SVGPathElement>());
  const target = useRef(flows);
  useEffect(() => {
    target.current = flows;
  }, [flows]);
  useEffect(() => {
    if (!live) return;
    const speed = new Map<EnergyLink, number>();
    const offset = new Map<EnergyLink, number>();
    let raf = 0;
    let before = performance.now();
    const tick = (t: number) => {
      const dt = Math.min(0.05, (t - before) / 1000);
      before = t;
      for (const [link, el] of dots.current) {
        const goal = 8 + target.current[link] * 10;
        const v = speed.get(link) ?? goal;
        const next = v + (goal - v) * Math.min(1, dt * 3);
        speed.set(link, next);
        offset.set(link, ((offset.get(link) ?? 0) - next * dt) % DOT_GAP);
        el.style.strokeDashoffset = offset.get(link)!.toFixed(2);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [live]);

  if (!now)
    return (
      <section ref={root} data-slot="energy-flow" aria-labelledby={`${id}-t`} className={cn("w-full max-w-md rounded-2xl border bg-card p-5 text-card-foreground shadow-xs", className)}>
        <Heading id={`${id}-t`} className="text-[15px] font-semibold">
          {title}
        </Heading>
        <p className="py-14 text-center text-[13.5px] text-muted-foreground">No readings yet today.</p>
      </section>
    );

  const grid = gridPower(now);
  const battery = now.battery ?? 0;
  const kw = (n: number) => `${number.format(n < IDLE ? 0 : n)} kW`;
  const doing: Record<EnergyNode, string> = {
    solar: now.solar < IDLE ? "No sun" : "Making",
    home: "Using",
    grid: grid >= IDLE ? "Buying" : grid <= -IDLE ? "Selling" : "Idle",
    battery: battery >= IDLE ? `Charging, ${kw(battery)}` : battery <= -IDLE ? `Giving, ${kw(-battery)}` : "Idle",
  };
  const figure: Record<EnergyNode, number> = { solar: now.solar, home: now.home, grid: Math.abs(grid), battery: now.charge ?? Math.abs(battery) };
  const percent = (n: number) => `${Math.round(n)}%`;
  const text = (n: EnergyNode) => (n === "battery" && now.charge !== undefined ? percent : kw);
  const summary = [`Solar ${kw(now.solar)}`, `home ${kw(now.home)}`, ...(hasBattery ? [`battery ${now.charge !== undefined ? percent(now.charge) : ""} ${doing.battery.toLowerCase()}`] : []), doing.grid === "Idle" ? "grid idle" : `${doing.grid.toLowerCase()} ${kw(Math.abs(grid))}`].join(", ");
  const used = inTo(today, "home") > 0;
  // The same rounding as in the Home table, so the two never disagree by one.
  const bought = shares([today["solar-home"], today["battery-home"], today["grid-home"]])[2];

  return (
    <section ref={root} data-slot="energy-flow" aria-labelledby={`${id}-t`} className={cn("@container w-full max-w-md rounded-2xl border bg-card p-4 text-card-foreground shadow-xs @xl:p-5", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Heading id={`${id}-t`} className="text-[15px] leading-snug font-semibold tracking-[-0.01em]">
            {title}
          </Heading>
          {meta && <p className="mt-0.5 text-[12.5px] text-muted-foreground">{meta}</p>}
        </div>
        <p className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-[12px] font-medium tabular-nums">
          {following ? "Now, " : "At "}
          {time(now.at)}
        </p>
      </div>

      <div className="grid gap-x-8 @2xl:grid-cols-2 @2xl:items-center">
        {/* The home, right now or at the picked time */}
        <div role="group" aria-label={`Power at ${time(now.at)}`} className={cn("relative mx-auto mt-2 w-full max-w-[380px]", hasBattery ? "aspect-[340/236]" : "aspect-[340/180]")}>
          <svg viewBox={`0 0 340 ${hasBattery ? 236 : 180}`} aria-hidden="true" className="absolute inset-0 size-full overflow-visible">
            {/* One track per pair of nodes, whichever way the power goes. */}
            {(["solar-home", "solar-grid", "grid-home", ...(hasBattery ? (["solar-battery", "battery-home", "battery-grid"] as const) : [])] as EnergyLink[]).map((l) => (
              <path key={l} d={pathOf(CURVES[l])} fill="none" stroke="var(--border)" strokeWidth="2" />
            ))}
            {LINKS.filter((l) => hasBattery || (l.from !== "battery" && l.to !== "battery")).map((l) => {
              const on = flows[l.id] >= IDLE;
              const dim = lit !== null && l.from !== lit && l.to !== lit;
              return (
                <g key={l.id} className="transition-opacity duration-(--su-dur-slow) motion-reduce:transition-none" style={{ opacity: !on ? 0 : dim ? 0.2 : 1, color: HUE[l.from] }}>
                  <path
                    ref={(el) => {
                      if (el) dots.current.set(l.id, el);
                      else dots.current.delete(l.id);
                    }}
                    d={pathOf(CURVES[l.id])}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray={`0 ${DOT_GAP}`}
                  />
                  {/* The direction, for anyone who does not see the dots move. */}
                  <path d="M-5 -5 5 0 -5 5Z" transform={arrowOf(CURVES[l.id])} fill="currentColor" stroke="var(--card)" strokeWidth="2.5" strokeLinejoin="round" paintOrder="stroke" />
                </g>
              );
            })}
          </svg>
          {nodes.map((n) => {
            const [x, y] = SPOT[n];
            const side = n === "solar" || n === "battery";
            const on = selected === n;
            return (
              <div key={n} className="absolute size-0" style={{ left: `${(x / 340) * 100}%`, top: `${(y / (hasBattery ? 236 : 180)) * 100}%` }}>
                <button
                  type="button"
                  aria-pressed={on}
                  aria-label={`${NAME[n]}: ${doing[n].toLowerCase()}${n === "battery" ? "" : ` ${text(n)(figure[n])}`}${n === "battery" && now.charge !== undefined ? `, ${percent(now.charge)} full` : ""}`}
                  onClick={() => select(on ? null : n)}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setHover(n)}
                  onPointerLeave={() => setHover(null)}
                  className={cn("absolute grid size-12 -translate-1/2 cursor-pointer place-items-center rounded-full border bg-card transition-[background-color,box-shadow] duration-(--su-dur-fast)", on ? "shadow-[0_0_0_2px_var(--card),0_0_0_4px_var(--foreground)]" : "hover:bg-muted", focusRing)}
                >
                  {n === "battery" && now.charge !== undefined && (
                    <svg viewBox="0 0 48 48" aria-hidden="true" className="absolute -inset-px size-[calc(100%+2px)] -rotate-90">
                      <circle cx="24" cy="24" r="22.5" pathLength="100" fill="none" stroke={HUE.battery} strokeWidth="3" strokeDasharray={`${Math.min(100, Math.max(0, now.charge))} 100`} className="transition-[stroke-dasharray] duration-(--su-dur-travel) motion-reduce:transition-none" />
                    </svg>
                  )}
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-5" style={{ color: n === "home" ? undefined : `color-mix(in oklab, ${HUE[n]} 78%, var(--foreground))` }}>
                    {GLYPH[n]}
                  </svg>
                </button>
                <div aria-hidden="true" className={cn("pointer-events-none absolute leading-tight whitespace-nowrap", side ? "left-8 -translate-y-1/2" : "top-7 -translate-x-1/2 text-center")}>
                  <TickNumber value={figure[n]} format={text(n)} className="block text-[14px] font-semibold tabular-nums" />
                  <span className="text-[12px] text-muted-foreground">{n === "grid" || n === "battery" ? doing[n] : `${NAME[n]}`}</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="min-w-0">
          <Day readings={readings} at={at} slider={slider} number={number} time={time} valueText={`${time(now.at)}. ${summary}.`} onPick={(i) => {
            const next = i >= last ? null : readings[i]!.at;
            setPick(next);
            onMomentChange?.(next);
          }} />
          <Balance today={today} flows={flows} hasBattery={hasBattery} lit={selected} number={number} />
          <div className="mt-3 flex min-h-7 items-center justify-between gap-3 text-[12.5px] text-muted-foreground">
            <p>{used ? `${bought}% of what the home used ${following ? "today" : `by ${time(now.at)}`} came straight from the grid.` : "Nothing used yet today."}</p>
            {!following && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setPick(null);
                  onMomentChange?.(null);
                  slider.current?.focus();
                }}
              >
                Back to now
              </Button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── The day: made against used, with a handle on the time ── */

const W = 480;
const H = 72;

function Day({ readings, at, onPick, time, valueText, slider, number }: { number: Intl.NumberFormat; readings: readonly EnergyReading[]; at: number; onPick: (index: number) => void; time: (m: number, short?: boolean) => string; valueText: string; slider: RefObject<HTMLInputElement | null> }) {
  const top = Math.max(1, ...readings.flatMap((r) => [r.solar, r.home])) * 1.08;
  const x = (m: number) => (m / 1440) * W;
  const y = (v: number) => H - (Math.max(0, v) / top) * H;
  const first = readings[0]!;
  const end = readings[readings.length - 1]!;
  const line = (key: "solar" | "home") => readings.map((r, i) => `${i ? "L" : "M"}${x(r.at).toFixed(1)} ${y(r[key]).toFixed(1)}`).join("");
  const now = readings[at]!;
  return (
    <div className="mt-3">
      <div className="flex items-center gap-4 text-[12px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span aria-hidden="true" className="h-2 w-3 rounded-[2px]" style={{ background: `color-mix(in oklab, ${HUE.solar} 45%, transparent)`, borderTop: `2px solid ${HUE.solar}` }} />
          Solar
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden="true" className="h-0.5 w-3 rounded-full bg-foreground" />
          Home
        </span>
        <span className="ml-auto tabular-nums">peak {number.format(top / 1.08)} kW</span>
      </div>
      <div className="relative mt-2 h-[72px]">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 size-full overflow-visible">
          {[0, 360, 720, 1080, 1440].map((m) => (
            <line key={m} x1={x(m)} x2={x(m)} y1="0" y2={H} stroke="var(--border)" vectorEffect="non-scaling-stroke" />
          ))}
          <line x1="0" x2={W} y1={H} y2={H} stroke="var(--border)" vectorEffect="non-scaling-stroke" />
          <path d={`${line("solar")}L${x(end.at)} ${H}L${x(first.at)} ${H}Z`} fill={HUE.solar} fillOpacity="0.22" />
          <path d={line("solar")} fill="none" stroke={HUE.solar} strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          <path d={line("home")} fill="none" stroke="var(--foreground)" strokeWidth="1.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-0" style={{ left: `${(now.at / 1440) * 100}%` }}>
          <span className="absolute -inset-y-1 -left-px w-0.5 rounded-full bg-foreground" />
          <span className="absolute -top-2 size-3 -translate-x-1/2 rounded-full border-2 border-card bg-foreground" />
        </div>
        {/* The browser's own slider over the readings there are; its thumb is a hair wide so it lands where you press. */}
        <input
          ref={slider}
          type="range"
          min={first.at}
          max={end.at}
          step="any"
          value={now.at}
          disabled={readings.length < 2}
          aria-label="Time of day"
          aria-valuetext={valueText}
          // Readings may be unevenly spaced: a press takes the nearest one, a key the one before or after.
          onChange={(e) => {
            const at = Number(e.target.value);
            const after = readings.findIndex((r) => r.at >= at);
            onPick(after > 0 && at - readings[after - 1]!.at < readings[after]!.at - at ? after - 1 : Math.max(0, after));
          }}
          onKeyDown={(e) => {
            const page = Math.max(1, Math.round(readings.length / 10));
            const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -page, PageUp: page, Home: -at, End: readings.length }[e.key];
            if (by === undefined) return;
            e.preventDefault();
            onPick(Math.min(readings.length - 1, Math.max(0, at + by)));
          }}
          className={cn("absolute -inset-y-2 m-0 h-auto cursor-ew-resize touch-pan-y appearance-none rounded-md bg-transparent [&::-moz-range-thumb]:h-full [&::-moz-range-thumb]:w-px [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:opacity-0 [&::-webkit-slider-runnable-track]:h-full [&::-webkit-slider-thumb]:h-full [&::-webkit-slider-thumb]:w-px [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:opacity-0", focusRing)}
          style={{ left: `${(first.at / 1440) * 100}%`, width: `${((end.at - first.at) / 1440) * 100}%` }}
        />
      </div>
      <div aria-hidden="true" className="mt-2.5 flex justify-between text-[11.5px] text-muted-foreground tabular-nums">
        {[0, 360, 720, 1080, 1440].map((m) => (
          <span key={m} className="w-0 whitespace-nowrap first:text-left last:flex last:justify-end [&:not(:first-child):not(:last-child)]:flex [&:not(:first-child):not(:last-child)]:justify-center">
            {time(m, true)}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ── What came in, what went out ── */

function Balance({ today, flows, hasBattery, lit, number }: { today: Record<EnergyLink, number>; flows: Record<EnergyLink, number>; hasBattery: boolean; lit: EnergyNode | null; number: Intl.NumberFormat }) {
  const id = useId();
  const kwh = roundedFlows(today);
  if (lit) {
    // One node: where its power came from, or went.
    const rows = LINKS.filter((l) => (l.from === lit || l.to === lit) && (hasBattery || (l.from !== "battery" && l.to !== "battery")));
    const sides = [
      { head: lit === "home" ? "Home got its power from" : `Into the ${NAME[lit].toLowerCase()}`, links: rows.filter((l) => l.to === lit), other: "from" as const },
      { head: lit === "solar" ? "Solar went to" : `Out of the ${NAME[lit].toLowerCase()}`, links: rows.filter((l) => l.from === lit), other: "to" as const },
    ].filter((s) => s.links.length);
    return (
      <div className={cn("mt-4 grid min-h-[7.25rem] content-start gap-x-6 gap-y-3 border-t pt-3", sides.length > 1 && "grid-cols-2")}>
        {sides.map((s) => {
          const pct = shares(s.links.map((l) => today[l.id]));
          return (
            <div key={s.head} className="min-w-0">
              <p className="text-[12.5px] font-medium">{s.head}</p>
              <ul className="mt-1.5 grid gap-1 text-[13px]">
                {s.links.map((l, i) => (
                  <li key={l.id} className="flex items-baseline gap-1.5">
                    <span aria-hidden="true" className="size-2 shrink-0 self-center rounded-full" style={{ background: HUE[l[s.other]] }} />
                    <span className="min-w-0 flex-1 truncate">
                      {NAME[l[s.other]]}
                      {flows[l.id] >= IDLE && <span className="text-muted-foreground max-[420px]:hidden">{sides.length === 1 && `, ${number.format(flows[l.id])} kW now`}</span>}
                    </span>
                    {sides.length === 1 && <span className="w-10 text-right text-muted-foreground tabular-nums">{pct[i]}%</span>}
                    <span className="w-16 shrink-0 text-right tabular-nums">{number.format(kwh[l.id])} kWh</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    );
  }
  const names = (["solar", "battery", "grid", "home"] as const).filter((n) => n !== "battery" || hasBattery);
  const column = (nodes: EnergyNode[], amount: (n: EnergyNode) => number) => ({ rows: nodes.map((n) => ({ n, kwh: amount(n) })), total: nodes.reduce((sum, n) => sum + amount(n), 0) });
  const sides = [
    { head: "Came in", ...column(names.filter((n) => n !== "home"), (n) => outOf(kwh, n)) },
    { head: "Went out", ...column([...names].reverse().filter((n) => n !== "solar"), (n) => inTo(kwh, n)) },
  ];
  return (
    <div className="mt-4 grid min-h-[7.25rem] grid-cols-2 gap-x-6 border-t pt-3">
      {sides.map((s, k) => (
        <table key={s.head} aria-labelledby={`${id}-${k}`} className="h-fit w-full text-[13px]">
          <caption id={`${id}-${k}`} className="sr-only">
            {s.head} today
          </caption>
          <thead>
            <tr className="text-left text-[12.5px]">
              <th className="pb-1.5 font-medium">{s.head}</th>
              <td className="pb-1.5 text-right font-medium tabular-nums">{number.format(s.total)} kWh</td>
            </tr>
          </thead>
          <tbody>
            {s.rows.map(({ n, kwh }) => (
              <tr key={n}>
                <th className="py-0.5 text-left font-normal">
                  <span className="flex items-center gap-1.5">
                    <span aria-hidden="true" className="size-2 rounded-full" style={{ background: HUE[n] }} />
                    {NAME[n]}
                  </span>
                </th>
                <td className="py-0.5 text-right text-muted-foreground tabular-nums">{number.format(kwh)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ))}
    </div>
  );
}

export default EnergyFlow;
