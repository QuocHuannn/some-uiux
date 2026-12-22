"use client";
/** @registry name="phase-ledger" type="ui" title="Phase Ledger" description="How a day was spent, block by block, and how days compare: phases of sleep, a shift or a machine laid along the hours, which gather into one bar when you switch to the week or the month while the other days rise beside it. Press a bar to take that day apart again. Totals and averages for every phase, read by pointer, touch or arrow keys." */
/* Adapted from educlopez/smoothui (MIT, Copyright (c) 2024 Eduardo Calvo) packages/smoothui/components/phase-ledger at dae24ee. */

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { MotionStyle, TickNumber, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { SegmentedControl } from "../segmented-control";
import { axisStep, createLedgerPlot, minutesOf, slotsOf, turnPage, wholeMinutes, type LedgerPlot, type LedgerView, type PhaseBlock, type PhaseDay, type Weekday } from "./phase-ledger-plot";

export type { LedgerView, PhaseBlock, PhaseDay } from "./phase-ledger-plot";

export interface LedgerPhase {
  id: string;
  label: string;
  /** Any CSS colour, including var(--token). Default: amber, then three depths of the accent. */
  color?: string;
  /** Counts toward the total. Default true. */
  counted?: boolean;
}

export interface PhaseLedgerLabels {
  /** Name of the switch between day, week and month. */
  span: string;
  previous: (view: LedgerView) => string;
  next: (view: LedgerView) => string;
  empty: string;
  /** Under the figure in week and month view. */
  average: (totalLabel: string, days: number) => string;
  /** A length of time as it is shown: "7h 16m". */
  duration: (minutes: number) => string;
  /** The same for screen readers: "7 hours 16 minutes". */
  spokenDuration: (minutes: number) => string;
  /** From one clock time to another, for screen readers. */
  range: (from: string, to: string) => string;
  /** A mark on the scale of the week and month: "4h". */
  scale: (minutes: number) => string;
}

export interface PhaseLedgerProps {
  /** Top lane first; the stacks keep the same order. Four or five read best. */
  phases: readonly LedgerPhase[];
  days: readonly PhaseDay[];
  /** Default "Phases". */
  title?: string;
  /** What the counted phases add up to: "Asleep", "On the road". Default "Total". */
  totalLabel?: string;
  view?: LedgerView;
  /** Default "day". */
  defaultView?: LedgerView;
  onViewChange?: (view: LedgerView) => void;
  /** The day in view, or a day of the week or month in view. */
  date?: string;
  /** Default: the last day there is. */
  defaultDate?: string;
  onDateChange?: (date: string) => void;
  /** 0 = Sunday, 1 = Monday, 6 = Saturday. Default 1. */
  weekStartsOn?: Weekday;
  /** Names of days and months. Default "en-US". */
  locale?: string;
  /** 1 PM instead of 13:00. Default false. */
  hour12?: boolean;
  /** Words on the switch. Default Day, Week, Month. */
  viewLabels?: Partial<Record<LedgerView, string>>;
  /** Every other word, for another language. */
  labels?: Partial<PhaseLedgerLabels>;
  className?: string;
}

const PALETTE = [
  "var(--chart-4, oklch(0.74 0.15 75))",
  "color-mix(in oklab, var(--chart-1, oklch(0.585 0.2 277)) 40%, white)",
  "color-mix(in oklab, var(--chart-1, oklch(0.585 0.2 277)) 68%, white)",
  "var(--chart-1, oklch(0.585 0.2 277))",
  "var(--chart-3, oklch(0.66 0.14 160))",
  "var(--chart-2, oklch(0.62 0 0))",
];
const VIEWS: LedgerView[] = ["day", "week", "month"];
const NAMES: Record<LedgerView, string> = { day: "Day", week: "Week", month: "Month" };

const spell = (minutes: number) => {
  const m = Math.round(minutes);
  return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
};
const spoken = (minutes: number) => {
  const m = Math.round(minutes);
  const [h, r] = [Math.floor(m / 60), m % 60];
  return [h ? `${h} ${h === 1 ? "hour" : "hours"}` : "", r || !h ? `${r} ${r === 1 ? "minute" : "minutes"}` : ""].filter(Boolean).join(" ");
};

const LABELS: PhaseLedgerLabels = {
  span: "Span",
  previous: (view) => `Previous ${view}`,
  next: (view) => `Next ${view}`,
  empty: "Nothing recorded",
  average: (total, days) => `${total}, average of ${days} ${days === 1 ? "day" : "days"}`,
  duration: spell,
  spokenDuration: spoken,
  range: (from, to) => `${from} to ${to}`,
  scale: (minutes) => (!minutes ? "0" : minutes % 60 ? `${minutes}m` : `${minutes / 60}h`),
};

/** Engines disagree on which thin space goes round a dash or before PM; one plain space keeps server and client alike. */
const plain = (text: string) => text.replace(/[\u00a0\u2009\u202f]/g, " ");

const Arrow = ({ back }: { back?: boolean }) => (
  <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="rtl:-scale-x-100">
    <path d={back ? "m9.75 4.5-3.5 3.5 3.5 3.5" : "m6.25 4.5 3.5 3.5-3.5 3.5"} />
  </svg>
);

interface Cell {
  /** Left edge and width as shares of the plot. */
  x: number;
  w: number;
  name: string;
  head: string;
  sub: string;
  date?: string;
}

/**
 * PhaseLedger: one plot with three ways of laying out the same time. The canvas draws and moves the blocks; a grid of
 * plain cells over it carries the names, the pointer and the keyboard.
 */
export function PhaseLedger({ phases, days, title = "Phases", totalLabel = "Total", view: viewProp, defaultView = "day", onViewChange, date: dateProp, defaultDate, onDateChange, weekStartsOn = 1, locale = "en-US", hour12 = false, viewLabels, labels, className }: PhaseLedgerProps) {
  const say = { ...LABELS, ...labels };
  const uid = useId();
  const byDate = useMemo(() => new Map(days.map((d) => [d.date, d])), [days]);
  const dates = useMemo(() => days.map((d) => d.date).sort(), [days]);
  const first = dates[0];
  const last = dates.at(-1);
  const [ownView, setOwnView] = useState(defaultView);
  const [ownDate, setOwnDate] = useState(defaultDate ?? null);
  const view = viewProp ?? ownView;
  // A day that is no longer in the data gives way to the last one that is.
  const wanted = dateProp ?? ownDate ?? last ?? "1970-01-01";
  const date = first && last ? (wanted < first ? first : wanted > last ? last : wanted) : wanted;

  const slots = useMemo(() => slotsOf(view, date, weekStartsOn), [view, date, weekStartsOn]);
  // One clock and one scale for all the data, so paging compares like with like.
  const [from, to, max] = useMemo(() => {
    const all = days.flatMap((d) => d.blocks);
    if (!all.length) return [0, 1440, 60];
    const top = Math.max(60, ...days.map((d) => phases.reduce((n, p) => n + minutesOf(d, p.id), 0)));
    const step = axisStep(top, 4);
    return [Math.floor(Math.min(...all.map((b) => b.start)) / 60) * 60, Math.ceil(Math.max(...all.map((b) => b.end)) / 60) * 60, Math.ceil(top / step) * step];
  }, [days, phases]);

  const colors = phases.map((p, i) => p.color ?? PALETTE[i % PALETTE.length]!);
  const paint = JSON.stringify(phases.map((p, i) => ({ id: p.id, color: colors[i] })));

  /* ── Drawing ── */
  const canvas = useRef<HTMLCanvasElement>(null);
  const plot = useRef<LedgerPlot | null>(null);
  useEffect(() => {
    if (!canvas.current) return;
    const p = createLedgerPlot(canvas.current, prefersReducedMotion);
    plot.current = p;
    return () => {
      plot.current = null;
      p.destroy();
    };
  }, []);
  useEffect(() => {
    plot.current?.show({ view, date, slots, days: byDate, phases: JSON.parse(paint), from, to, max });
  }, [view, date, slots, byDate, paint, from, to, max]);

  /* ── Words ── */
  const clock = useMemo(() => {
    const f = new Intl.DateTimeFormat(locale, { hour: hour12 ? "numeric" : "2-digit", minute: "2-digit", hourCycle: hour12 ? "h12" : "h23", timeZone: "UTC" });
    return (minutes: number) => plain(f.format(new Date((((minutes % 1440) + 1440) % 1440) * 60_000)));
  }, [locale, hour12]);
  const day = (key: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { ...options, calendar: "gregory", timeZone: "UTC" }).format(new Date(`${key}T00:00:00Z`));
  const span = (a: string, b: string) => plain(new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", calendar: "gregory", timeZone: "UTC" }).formatRange(new Date(`${a}T00:00:00Z`), new Date(`${b}T00:00:00Z`)));
  const period = view === "day" ? day(date, { weekday: "short", day: "numeric", month: "short" }) : view === "week" ? span(slots[0]!, slots[6]!) : day(date, { month: "long", year: "numeric" });

  const inView = slots.flatMap((s) => byDate.get(s) ?? []).filter((d) => d.blocks.some((b) => b.end > b.start));
  const exact = phases.map((p) => (inView.length ? inView.reduce((n, d) => n + minutesOf(d, p.id), 0) / inView.length : 0));
  // The counted phases are rounded together, so the figures under the plot add up to the one over it.
  const counted = wholeMinutes(exact.map((n, i) => (phases[i]!.counted === false ? 0 : n)));
  const averages = exact.map((n, i) => (phases[i]!.counted === false ? Math.round(n) : counted[i]!));
  const countedOf = (d: PhaseDay | undefined) => phases.reduce((n, p) => n + (p.counted === false ? 0 : minutesOf(d, p.id)), 0);
  const total = counted.reduce((a, b) => a + b, 0);

  /* ── The cells over the plot ── */
  const cells: Cell[] = useMemo(() => {
    if (view === "day") {
      return [...(byDate.get(date)?.blocks ?? [])]
        .filter((b) => b.end > b.start && phases.some((p) => p.id === b.phase))
        .sort((a, b) => a.start - b.start)
        .map((b: PhaseBlock) => {
          const label = phases.find((p) => p.id === b.phase)!.label;
          return { x: (b.start - from) / (to - from), w: (b.end - b.start) / (to - from), name: `${label}, ${say.range(clock(b.start), clock(b.end))}, ${say.spokenDuration(b.end - b.start)}`, head: say.duration(b.end - b.start), sub: `${label}, ${clock(b.start)}–${clock(b.end)}` };
        });
    }
    return slots.map((s, i) => {
      const d = byDate.get(s);
      const has = !!d?.blocks.some((b) => b.end > b.start);
      const long = day(s, { weekday: "long", month: "long", day: "numeric" });
      const n = countedOf(d);
      return {
        x: i / slots.length,
        w: 1 / slots.length,
        date: has ? s : undefined,
        name: has ? `${long}: ${totalLabel.toLocaleLowerCase(locale)} ${say.spokenDuration(n)}. ${phases.map((p) => `${p.label} ${say.spokenDuration(minutesOf(d, p.id))}`).join(", ")}` : `${long}: ${say.empty.toLocaleLowerCase(locale)}`,
        head: has ? say.duration(n) : "–",
        sub: `${has ? totalLabel : say.empty}, ${day(s, { weekday: "short", month: "short", day: "numeric" })}`,
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `day`, `countedOf` and `say` are made from locale, phases and labels
  }, [view, date, slots, byDate, phases, from, to, clock, totalLabel, locale, labels]);

  const scope = `${view}:${slots[0]}`;
  const [spot, setSpot] = useState<{ scope: string; at: number | null; stop: number }>({ scope, at: null, stop: 0 });
  const home = view === "day" ? 0 : Math.max(0, slots.indexOf(date));
  const here = spot.scope === scope ? spot : { scope, at: null, stop: home };
  const at = here.at !== null && here.at < cells.length ? here.at : null;
  const stop = Math.min(here.stop, Math.max(0, cells.length - 1));
  const point = (i: number | null) => setSpot({ scope, at: i, stop: i ?? stop });
  useEffect(() => plot.current?.point(at), [at, view, date, slots, byDate, paint]);

  const grid = useRef<HTMLDivElement>(null);
  const wantFocus = useRef(false);
  useEffect(() => {
    if (!wantFocus.current) return;
    wantFocus.current = false;
    // A page that kept its own view never gave the day up: leave the focus wherever it has gone since.
    if (document.activeElement !== document.body && !grid.current?.contains(document.activeElement)) return;
    (grid.current?.querySelector<HTMLElement>("[role=gridcell][tabindex='0']") ?? grid.current)?.focus({ preventScroll: true });
  });

  const setView = (next: LedgerView) => {
    if (viewProp === undefined) setOwnView(next);
    if (next !== view) onViewChange?.(next);
  };
  const setDate = (next: string) => {
    if (dateProp === undefined) setOwnDate(next);
    if (next !== date) onDateChange?.(next);
  };
  const openDay = (i: number) => {
    const to = cells[i]?.date;
    if (!to) return;
    // The cell that had the focus goes away with its view: the day's first block takes it.
    wantFocus.current = !!grid.current?.contains(document.activeElement);
    setDate(to);
    setView("day");
  };
  const canTurn = (by: 1 | -1) => {
    if (!first || !last) return false;
    return by < 0 ? slots[0]! > first : slots.at(-1)! < last;
  };
  const turn = (by: 1 | -1) => {
    if (!canTurn(by) || !first || !last) return;
    const to = turnPage(view, date, by);
    setDate(to < first ? first : to > last ? last : to);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLElement>, i: number) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "Enter" || e.key === " ") {
      if (view === "day") return;
      e.preventDefault();
      return openDay(i);
    }
    const to: Record<string, number | undefined> = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: cells.length - 1 };
    const next = to[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const n = Math.min(cells.length - 1, Math.max(0, next));
    grid.current?.querySelector<HTMLElement>(`[data-cell="${n}"]`)?.focus({ preventScroll: true });
  };
  // Blocks can be a few px wide, so the pointer reads the nearest one along the axis, not the one exactly under it.
  const nearest = (e: ReactPointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - box.left) / (box.width || 1);
    let best = -1;
    let far = Infinity;
    cells.forEach((c, i) => {
      const d = x < c.x ? c.x - x : x > c.x + c.w ? x - c.x - c.w : 0;
      if (d < far) [best, far] = [i, d];
    });
    return best;
  };

  const step = axisStep(to - from, hour12 ? 3 : 4);
  const hours = Array.from({ length: Math.floor((to - Math.ceil(from / step) * step) / step) + 1 }, (_, i) => Math.ceil(from / step) * step + i * step);
  const scale = axisStep(max, 4);
  const levels = Array.from({ length: Math.floor(max / scale) + 1 }, (_, i) => i * scale);
  const active = at === null ? null : cells[at]!;
  const quiet = "aria-disabled:cursor-default aria-disabled:opacity-40 aria-disabled:hover:bg-transparent aria-disabled:hover:text-muted-foreground aria-disabled:active:scale-100";
  const words = { ...NAMES, ...viewLabels };
  const fade = "transition-opacity duration-(--su-dur-slow) motion-reduce:transition-none";

  return (
    <section aria-labelledby={`${uid}-title`} className={cn("@container w-full rounded-xl border border-border bg-card p-4 text-card-foreground sm:p-5", className)}>
      <MotionStyle />
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <h3 id={`${uid}-title`} className="text-[14px] font-medium">
          {title}
        </h3>
        <SegmentedControl aria-label={say.span} options={VIEWS.map((v) => ({ value: v, label: words[v] }))} value={view} onValueChange={(v) => setView(v as LedgerView)} />
      </div>

      <div className="mt-4 flex flex-col-reverse gap-2 @md:flex-row @md:items-end @md:justify-between @md:gap-4">
        <div className="min-w-0">
          <p className="text-[26px] leading-8 font-semibold tracking-tight tabular-nums">
            <bdi>{active ? active.head : inView.length ? <TickNumber value={total} format={say.duration} ms={420} /> : "–"}</bdi>
          </p>
          <p className="truncate text-[13px] leading-5 text-muted-foreground">
            {active ? <bdi>{active.sub}</bdi> : !inView.length || view === "day" ? totalLabel : say.average(totalLabel, inView.length)}
          </p>
        </div>
        <div className="flex flex-none items-center gap-0.5">
          <p aria-live="polite" className="me-auto text-[13px] leading-5 font-medium @md:me-1 @md:text-end">
            {period}
          </p>
          <Button variant="ghost" size="sm" icon={<Arrow back />} aria-label={say.previous(view)} aria-disabled={!canTurn(-1) || undefined} className={quiet} onClick={() => turn(-1)} />
          <Button variant="ghost" size="sm" icon={<Arrow />} aria-label={say.next(view)} aria-disabled={!canTurn(1) || undefined} className={quiet} onClick={() => turn(1)} />
        </div>
      </div>

      {/* Time runs left to right in every language here, so the plot does not turn with the page. */}
      <div dir="ltr" className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
        <div aria-hidden="true" className="relative h-44 text-[11.5px] leading-4 text-muted-foreground">
          {/* Holds the width of the widest lane name, so the plot keeps its place between views. */}
          <span className="invisible grid h-0">
            {phases.map((p) => (
              <span key={p.id} className="col-start-1 row-start-1">
                {p.label}
              </span>
            ))}
          </span>
          <div className={cn("absolute inset-0 grid auto-rows-fr items-center", fade, view !== "day" && "opacity-0")}>
            {phases.map((p) => (
              <span key={p.id}>{p.label}</span>
            ))}
          </div>
          <div className={cn("absolute inset-0", fade, view === "day" && "opacity-0")}>
            {levels.map((l) => (
              <span key={l} className="absolute end-0 -translate-y-1/2 tabular-nums" style={{ top: `${(1 - l / max) * 100}%` }}>
                {say.scale(l)}
              </span>
            ))}
          </div>
        </div>
        <div className="relative h-44">
          <div aria-hidden="true" className={cn("absolute inset-0", fade, view === "day" && "opacity-0")}>
            {levels.map((l) => (
              <span key={l} className="absolute inset-x-0 h-px bg-border" style={{ top: `${(1 - l / max) * 100}%` }} />
            ))}
          </div>
          <div aria-hidden="true" className={cn("absolute inset-0 grid auto-rows-fr", fade, view !== "day" && "opacity-0")}>
            {phases.map((p, i) => (
              <span key={p.id} className={cn(i > 0 && "border-t border-border")} />
            ))}
          </div>
          <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 block size-full" />
          <div
            ref={grid}
            role="grid"
            tabIndex={cells.length ? undefined : -1}
            aria-label={`${title}, ${period}`}
            className={cn("absolute inset-0 touch-pan-y rounded-md outline-none", view !== "day" && "cursor-pointer")}
            onPointerMove={(e) => point(nearest(e))}
            onPointerDown={(e) => {
              if (e.pointerType !== "mouse") point(nearest(e));
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === "mouse") point(null);
            }}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) point(null);
            }}
          >
            {cells.length ? (
              <div role="row">
                {cells.map((c, i) => (
                  <div
                    key={i}
                    role="gridcell"
                    data-cell={i}
                    tabIndex={i === stop ? 0 : -1}
                    aria-label={c.name}
                    aria-disabled={view !== "day" && !c.date ? true : undefined}
                    onFocus={() => point(i)}
                    onClick={() => openDay(i)}
                    onKeyDown={(e) => onKeyDown(e, i)}
                    className={cn("absolute inset-y-0 rounded-[4px]", focusRing, "focus-visible:outline-offset-1!")}
                    style={{ left: `${c.x * 100}%`, width: `${c.w * 100}%` }}
                  />
                ))}
              </div>
            ) : (
              <div role="row">
                <div role="gridcell" className="sr-only">
                  {say.empty}
                </div>
              </div>
            )}
          </div>
          {!cells.length ? <p className="pointer-events-none absolute inset-0 grid place-items-center text-[13px] text-muted-foreground"><span className="bg-card px-3">{say.empty}</span></p> : null}
        </div>
        <span />
        <div aria-hidden="true" className="relative mt-2 h-4 text-[11.5px] leading-4 text-muted-foreground tabular-nums">
          {view === "day"
            ? hours.map((m) => {
                const x = (m - from) / (to - from);
                return (
                  <span key={m} className={cn("absolute whitespace-nowrap", x > 0.06 && (x < 0.94 ? "-translate-x-1/2" : "-translate-x-full"))} style={{ left: `${x * 100}%` }}>
                    {clock(m)}
                  </span>
                );
              })
            : slots.map((s, i) =>
                view === "week" || i % 7 === 0 ? (
                  <span key={s} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${((i + 0.5) / slots.length) * 100}%` }}>
                    {view === "week" ? day(s, { weekday: "short" }) : i + 1}
                  </span>
                ) : null,
              )}
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-5 gap-y-3 border-t border-border pt-4 @md:grid-cols-[repeat(auto-fit,minmax(96px,1fr))]">
        {phases.map((p, i) => (
          <div key={p.id}>
            <dt className="flex items-center gap-2 text-[13px] leading-5 text-muted-foreground">
              <span aria-hidden="true" className="size-2.5 flex-none rounded-[3px]" style={{ background: colors[i] }} />
              {p.label}
            </dt>
            <dd className="m-0 ps-[18px] text-[14px] leading-5 font-medium">
              <bdi>
                <TickNumber value={averages[i]!} format={say.duration} ms={420} />
              </bdi>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default PhaseLedger;
