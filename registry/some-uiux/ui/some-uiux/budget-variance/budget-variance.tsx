"use client";
/** @registry name="budget-variance" type="block" title="Budget Variance" description="Planned against actual spend by department, drawn as bullet charts that share a single scale: a tolerance band, the budget tick in the same place on every row, overspend in the destructive colour past the tick, and signed variance that reads favourable or unfavourable. A month, quarter and year switch springs every bar and counts every figure; a department opens in place to its budget lines; a total row reconciles the table." */

/*
 * Budget Variance. Every row is normalised to its own budget, so the tick at 100% lines up down the whole table and
 * never moves between windows (the scale ends at the largest ratio in any window, at least 120%). The actual bar is
 * one element scaled from the left; the overspend is a second element that starts at the tick and scales by the share
 * past it, both from the same drawn ratio, so the colour changes exactly as the bar crosses the tick. A window switch
 * plays one critically damped spring from whatever is drawn to the new figures; bars and numbers both read it, and a
 * second switch mid-flight starts from where they are. Departments are one tab stop with Up/Down/Home/End between
 * them; Enter or Space opens one (and closes the one that was open). Reduced motion: values land at once.
 */

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Fold, MotionStyle } from "@/lib/some-uiux/motion";
import { Avatar } from "../avatar";
import { SegmentedControl } from "../segmented-control";
import { playSpring } from "../chart/chart-parts";
import {
  figureSentence,
  figuresFor,
  money,
  scaleMax,
  shareText,
  signedMoney,
  varianceShare,
  varianceStatus,
  type BudgetDepartment,
  type BudgetWindow,
  type Figure,
  type VarianceStatus,
} from "./budget-variance-utils";

export type { BudgetDepartment, BudgetLineItem, BudgetWindow, VarianceStatus } from "./budget-variance-utils";
export { departmentFigure, totalFigure, varianceStatus } from "./budget-variance-utils";

export interface BudgetVarianceProps {
  departments: BudgetDepartment[];
  /** Reporting windows in the switch, such as month, quarter and year to date. */
  windows: BudgetWindow[];
  /** Controlled window id. */
  window?: string;
  defaultWindow?: string;
  onWindowChange?: (id: string) => void;
  /** Controlled open department (one at a time); null closes them all. */
  expanded?: string | null;
  /** Open on first render when uncontrolled. Default: none. */
  defaultExpanded?: string | null;
  /** Called with the department that opened, or null when the open one closed. */
  onExpandedChange?: (id: string | null) => void;
  /** Edges of the tolerance band as shares of budget. Default [0.9, 1.1]. */
  tolerance?: [number, number];
  /** Below this share of budget, a variance counts as on plan. Default 0.005. */
  onPlan?: number;
  /** Symbol before every amount. Default "$". */
  currency?: string;
  title?: ReactNode;
  /** Under the title. Default: the window's caption. */
  description?: ReactNode;
  className?: string;
}

const TONE: Record<VarianceStatus, string> = {
  over: "text-red-700 dark:text-red-400",
  under: "text-emerald-700 dark:text-emerald-400",
  "on-plan": "text-muted-foreground",
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/70";

/** The bullet chart: track with the tolerance band, the actual bar, the overspend past the tick, and the tick. */
function Bullet({ ratio, max, tolerance, strong }: { ratio: number; max: number; tolerance: [number, number]; strong?: boolean }) {
  const tick = 1 / max;
  const [lo, hi] = tolerance;
  const base = Math.min(Math.max(ratio, 0), max) / max;
  const over = Math.min(Math.max((ratio - 1) / (max - 1), 0), 1);
  return (
    <span aria-hidden="true" className="relative block h-5">
      <span className="absolute inset-x-0 top-1/2 h-3 -translate-y-1/2 overflow-hidden rounded-[3px] bg-[color-mix(in_oklab,var(--foreground)_6%,transparent)]">
        <span className="absolute inset-y-0 bg-[color-mix(in_oklab,var(--foreground)_7%,transparent)]" style={{ left: `${(lo / max) * 100}%`, width: `${((hi - lo) / max) * 100}%` }} />
        <span className="absolute inset-y-0 right-0 bg-[color-mix(in_oklab,var(--foreground)_13%,transparent)]" style={{ left: `${(hi / max) * 100}%` }} />
      </span>
      <span className={cn("absolute inset-x-0 top-1/2 origin-left rounded-r-[2px] bg-foreground", strong ? "h-2" : "h-1.5")} style={{ transform: `translateY(-50%) scaleX(${base})` }} />
      <span className={cn("absolute top-1/2 right-0 origin-left bg-destructive", strong ? "h-2" : "h-1.5")} style={{ left: `${tick * 100}%`, transform: `translateY(-50%) scaleX(${over})` }} />
      <span className="absolute inset-y-0 w-0.5 -translate-x-1/2 rounded-full bg-foreground" style={{ left: `${tick * 100}%` }} />
    </span>
  );
}

/** Actual of budget, the signed variance and its share, all from the drawn figure. */
function Figures({ f, status, currency }: { f: Figure; status: VarianceStatus; currency: string }) {
  return (
    <span aria-hidden="true" className="flex flex-none flex-col items-end text-right leading-5 tabular-nums">
      <span className={cn("text-[13.5px] font-medium", TONE[status])}>{signedMoney(f.actual - f.budget, currency)}</span>
      <span className="text-[12.5px] whitespace-nowrap text-muted-foreground">{f.budget > 0 ? shareText(varianceShare(f), status) : "no budget set"}</span>
    </span>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className={cn("size-4 flex-none transition-[rotate,color] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none", open ? "rotate-180 text-[color:var(--su-accent,var(--primary))]" : "text-muted-foreground")}>
      <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Budget against actual spend by department, as aligned bullet charts with a window switch and in-place budget lines. */
export function BudgetVariance({
  departments,
  windows,
  window: windowProp,
  defaultWindow,
  onWindowChange,
  expanded: expandedProp,
  defaultExpanded = null,
  onExpandedChange,
  tolerance = [0.9, 1.1],
  onPlan = 0.005,
  currency = "$",
  title = "Budget vs actual",
  description,
  className,
}: BudgetVarianceProps) {
  const uid = useId();
  const [ownWindow, setOwnWindow] = useState(defaultWindow ?? windows[0]?.id ?? "");
  const wanted = windowProp ?? ownWindow;
  const current = windows.find((w) => w.id === wanted) ?? windows[0];
  const wid = current?.id ?? "";
  const [ownOpen, setOwnOpen] = useState<string | null>(defaultExpanded);
  const open = expandedProp !== undefined ? expandedProp : ownOpen;

  const max = useMemo(() => scaleMax(departments, windows.map((w) => w.id)), [departments, windows]);
  const target = useMemo(() => figuresFor(departments, wid), [departments, wid]);

  // Drawn figures glide from what is on screen to the new window on one spring; nothing plays on first render.
  const [drawn, setDrawn] = useState(target);
  const drawnRef = useRef(target);
  useEffect(() => {
    const from = drawnRef.current;
    if (from === target) return;
    return playSpring((t) => {
      const next = new Map<string, Figure>();
      for (const [k, b] of target) {
        const a = from.get(k) ?? b;
        next.set(k, t >= 1 ? b : { actual: lerp(a.actual, b.actual, t), budget: lerp(a.budget, b.budget, t) });
      }
      drawnRef.current = t >= 1 ? target : next;
      setDrawn(drawnRef.current);
    });
  }, [target]);
  const shown = (key: string): Figure => drawn.get(key) ?? target.get(key) ?? { actual: 0, budget: 0 };
  const ratio = (f: Figure) => (f.budget > 0 ? f.actual / f.budget : f.actual > 0 ? max : 0);

  const [announce, setAnnounce] = useState("");
  const pickWindow = (id: string) => {
    if (windowProp === undefined) setOwnWindow(id);
    onWindowChange?.(id);
    const w = windows.find((x) => x.id === id);
    if (!w) return;
    const total = figuresFor(departments, id).get("total")!;
    setAnnounce(`${w.label}, ${w.phrase ?? `for ${w.caption}`}. ${figureSentence("Total operating spend", total, varianceStatus(total, onPlan), currency)}`);
  };
  const toggle = (id: string) => {
    const next = open === id ? null : id;
    if (expandedProp === undefined) setOwnOpen(next);
    onExpandedChange?.(next);
  };

  // One tab stop for the department list; arrows move between the disclosure buttons.
  const [ownFocusIdx, setFocusIdx] = useState(0);
  // Kept inside the list when departments are removed.
  const focusIdx = Math.min(ownFocusIdx, Math.max(0, departments.length - 1));
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const onListKey = (e: KeyboardEvent<HTMLUListElement>) => {
    const n = departments.length;
    const moves: Record<string, number> = { ArrowDown: focusIdx + 1, ArrowUp: focusIdx - 1, Home: 0, End: n - 1 };
    if (!(e.key in moves) || !(e.target instanceof HTMLButtonElement)) return;
    e.preventDefault();
    const i = Math.min(n - 1, Math.max(0, moves[e.key]!));
    setFocusIdx(i);
    buttons.current[i]?.focus();
  };

  const total = shown("total");
  const totalStatus = varianceStatus(target.get("total")!, onPlan);
  const ticks = [0, 0.5, 1, max];

  return (
    <section aria-labelledby={`${uid}-title`} className={cn("@container w-full rounded-2xl border border-border bg-card text-card-foreground", className)}>
      <MotionStyle />
      <div className="flex flex-col gap-4 px-4 pt-4 @md:px-5 @md:pt-5 @3xl:flex-row @3xl:items-start @3xl:justify-between">
        <div className="min-w-0">
          <h3 id={`${uid}-title`} className="text-[15px] leading-6 font-medium tracking-[-0.01em]">
            {title}
          </h3>
          <p className="text-[13px] text-muted-foreground">{description ?? current?.caption}</p>
        </div>
        {windows.length > 1 && (
          <SegmentedControl aria-label="Reporting window" value={wid} onValueChange={pickWindow} options={windows.map((w) => ({ value: w.id, label: w.label }))} className="w-full flex-none @3xl:w-auto [&_button]:pointer-coarse:min-h-10" />
        )}
      </div>

      {departments.length === 0 ? (
        <p className="m-4 rounded-xl border border-dashed border-border px-4 py-8 text-center text-[13px] text-muted-foreground @md:m-5">No departments to compare yet.</p>
      ) : (
        <>
          {/* Scale and total: the scale sits over the chart column, which is the full width below the table breakpoint. */}
          <div className="mt-4 px-4 @md:px-5">
            <div className="grid grid-cols-1 @3xl:grid-cols-[minmax(0,13rem)_minmax(0,1fr)_7rem_1.5rem] @3xl:gap-x-4">
              <div aria-hidden="true" className="relative h-5 text-[11.5px] text-muted-foreground tabular-nums @3xl:col-start-2">
                {ticks.map((t, i) => (
                  <span key={i} className={cn("absolute top-0", i === 0 ? "" : i === ticks.length - 1 ? "-translate-x-full" : "-translate-x-1/2")} style={{ left: `${(t / max) * 100}%` }}>
                    {Math.round(t * 100)}%
                  </span>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-2 border-b border-border py-3 @3xl:grid-cols-[minmax(0,13rem)_minmax(0,1fr)_7rem_1.5rem] @3xl:items-center">
              <span className="sr-only">{figureSentence("Total operating spend", target.get("total")!, totalStatus, currency)}</span>
              <span aria-hidden="true" className="min-w-0">
                <span className="block text-[14px] leading-5 font-medium">Total operating spend</span>
                <span className="block text-[12.5px] leading-5 text-muted-foreground tabular-nums">
                  {money(total.actual, currency)} of {money(total.budget, currency)}
                </span>
              </span>
              <span className="col-span-2 row-start-2 @3xl:col-span-1 @3xl:col-start-2 @3xl:row-start-1">
                <Bullet ratio={ratio(total)} max={max} tolerance={tolerance} strong />
              </span>
              <span className="col-start-2 row-start-1 @3xl:col-start-3">
                <Figures f={total} status={totalStatus} currency={currency} />
              </span>
            </div>
          </div>

          <ul aria-label="Departments" className="px-2 pt-1 pb-1 @md:px-3" onKeyDown={onListKey}>
            {departments.map((d, i) => {
              const key = `d:${d.id}`;
              const f = shown(key);
              const status = varianceStatus(target.get(key)!, onPlan);
              const isOpen = open === d.id;
              const panel = `${uid}-lines-${i}`;
              return (
                <li key={d.id} className={cn("rounded-xl transition-colors duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", isOpen && "bg-[color-mix(in_oklab,var(--foreground)_3.5%,transparent)]")}>
                  <h4 className="m-0">
                    <button
                      ref={(el) => {
                        buttons.current[i] = el;
                      }}
                      type="button"
                      tabIndex={i === focusIdx ? 0 : -1}
                      aria-expanded={isOpen}
                      aria-controls={panel}
                      aria-label={`${figureSentence(d.name, target.get(key)!, status, currency)}${d.owner ? ` Owner ${d.owner.name}.` : ""}`}
                      onFocus={() => setFocusIdx(i)}
                      onClick={() => toggle(d.id)}
                      className={cn(
                        "grid min-h-15 w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto_1rem] items-start gap-x-3 gap-y-2 rounded-xl px-2 py-3 text-left transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) @3xl:grid-cols-[minmax(0,13rem)_minmax(0,1fr)_7rem_1.5rem] @3xl:items-center @3xl:gap-x-4",
                        "[@media(hover:hover)_and_(pointer:fine)]:hover:bg-[color-mix(in_oklab,var(--foreground)_4%,transparent)]",
                        FOCUS,
                      )}
                    >
                      <span aria-hidden="true" className="flex min-w-0 items-start gap-2.5">
                        {d.owner && <Avatar label={d.owner.name} src={d.owner.avatar} size="sm" shape="circle" decorative className="mt-0.5" />}
                        <span className="min-w-0">
                          <span className="block text-[14px] leading-5 font-medium [overflow-wrap:anywhere]">{d.name}</span>
                          <span className="block text-[12.5px] leading-5 text-muted-foreground tabular-nums">
                            {money(f.actual, currency)} of {money(f.budget, currency)}
                          </span>
                        </span>
                      </span>
                      <span className="col-span-3 row-start-2 @3xl:col-span-1 @3xl:col-start-2 @3xl:row-start-1">
                        <Bullet ratio={ratio(f)} max={max} tolerance={tolerance} />
                      </span>
                      <span className="col-start-2 row-start-1 @3xl:col-start-3">
                        <Figures f={f} status={status} currency={currency} />
                      </span>
                      <span className="col-start-3 row-start-1 mt-0.5 flex justify-end @3xl:col-start-4 @3xl:mt-0">
                        <Chevron open={isOpen} />
                      </span>
                    </button>
                  </h4>
                  <div id={panel}>
                    <Fold open={isOpen}>
                      <ul aria-label={`${d.name} budget lines`} className="mx-2 border-t border-border pb-2">
                        {d.lines.map((l) => {
                          const lk = `l:${d.id}/${l.id}`;
                          const lf = shown(lk);
                          const ls = varianceStatus(target.get(lk)!, onPlan);
                          return (
                            <li key={l.id} className="grid min-h-15 grid-cols-[minmax(0,1fr)_auto_1rem] items-start gap-x-3 gap-y-2 py-2.5 @3xl:grid-cols-[minmax(0,13rem)_minmax(0,1fr)_7rem_1.5rem] @3xl:items-center @3xl:gap-x-4">
                              <span className="sr-only">{figureSentence(l.name, target.get(lk)!, ls, currency)}</span>
                              <span aria-hidden="true" className={cn("min-w-0", d.owner && "pl-8.5")}>
                                <span className="block text-[13.5px] leading-5 text-foreground/85 [overflow-wrap:anywhere]">{l.name}</span>
                                <span className="block text-[12.5px] leading-5 text-muted-foreground tabular-nums">
                                  {money(lf.actual, currency)} of {money(lf.budget, currency)}
                                </span>
                              </span>
                              <span className="col-span-3 row-start-2 @3xl:col-span-1 @3xl:col-start-2 @3xl:row-start-1">
                                <Bullet ratio={ratio(lf)} max={max} tolerance={tolerance} />
                              </span>
                              <span className="col-start-2 row-start-1 @3xl:col-start-3">
                                <Figures f={lf} status={ls} currency={currency} />
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </Fold>
                  </div>
                </li>
              );
            })}
          </ul>

          <div aria-hidden="true" className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-border px-4 py-3 text-[12px] text-muted-foreground @md:px-5">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-3.5 rounded-r-[2px] bg-foreground" />
              Actual
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-0.5 rounded-full bg-foreground" />
              Budget
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-3.5 bg-destructive" />
              Over budget
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3.5 rounded-[3px] bg-[color-mix(in_oklab,var(--foreground)_13%,transparent)]" />
              Within {Math.round(tolerance[0] * 100)} to {Math.round(tolerance[1] * 100)}% of budget
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3.5 rounded-[3px] bg-[color-mix(in_oklab,var(--foreground)_19%,transparent)]" />
              Past {Math.round(tolerance[1] * 100)}%
            </span>
          </div>
        </>
      )}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announce}
      </p>
    </section>
  );
}

export default BudgetVariance;
