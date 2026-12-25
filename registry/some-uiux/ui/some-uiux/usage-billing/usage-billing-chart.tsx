"use client";
/** @registry part-of="usage-billing" */
/**
 * The month's running spend: a line that draws itself once, a dashed projection to the last day, the budget and one
 * line per alert rule (they glide when an amount changes), and a cursor that follows the pointer or the arrow keys.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { EASE } from "@/lib/some-uiux/motion-utils";
import { SERIES_COLORS } from "@/components/ui/some-uiux/chart/chart-utils";
import { useInView, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { projectTotals, runningTotals, type BillingCycle, type BudgetRule } from "./usage-billing-data";

const H = 184;
const PAD = { top: 14, right: 58, bottom: 24, left: 6 };

export function SpendChart({
  daily,
  cycle,
  budget,
  rules,
  format,
  summary,
}: {
  daily: number[];
  cycle: BillingCycle;
  budget?: number;
  rules: BudgetRule[];
  format: (n: number) => string;
  summary: string;
}) {
  const uid = useId();
  const box = useRef<HTMLDivElement>(null);
  const line = useRef<SVGPathElement>(null);
  const area = useRef<SVGPathElement>(null);
  const ahead = useRef<SVGGElement>(null);
  const [width, setWidth] = useState(560);
  const [cursor, setCursor] = useState<number | null>(null);
  // Only keyboard moves are read out; a pointer sweep would flood the live region.
  const [byKey, setByKey] = useState(false);
  const reduced = useReducedMotion();
  const inView = useInView(box, "0px");
  const drawn = useRef(false);

  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(240, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const totals = runningTotals(daily);
  const proj = projectTotals(daily, cycle.days);
  const top = Math.max(budget ?? 0, proj.total, ...rules.map((r) => r.amount), 1) * 1.08;
  const innerW = width - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const x = (day: number) => PAD.left + ((day - 1) / Math.max(1, cycle.days - 1)) * innerW;
  const y = (v: number) => PAD.top + innerH - (v / top) * innerH;
  const pts = totals.map((t, i) => [x(i + 1), y(t)] as const);
  const path = pts.map(([px, py], i) => `${i ? "L" : "M"}${px.toFixed(1)} ${py.toFixed(1)}`).join(" ");
  const last = pts[pts.length - 1] ?? [x(1), y(0)];
  const areaPath = pts.length ? `${path} L${last[0].toFixed(1)} ${y(0).toFixed(1)} L${x(1).toFixed(1)} ${y(0).toFixed(1)} Z` : "";
  const projPath = proj.line.length ? `M${last[0].toFixed(1)} ${last[1].toFixed(1)} ` + proj.line.map((v, i) => `L${x(daily.length + i + 1).toFixed(1)} ${y(v).toFixed(1)}`).join(" ") : "";
  const mon = cycle.month.slice(0, 3);
  const ticks = [1, Math.round(cycle.days / 3), Math.round((2 * cycle.days) / 3), cycle.days].filter((d, i, a) => a.indexOf(d) === i);
  const color = SERIES_COLORS[0];

  // Draw the line in once when it first comes into view, then let the projection and rules fade in.
  useLayoutEffect(() => {
    if (drawn.current || !inView) return;
    drawn.current = true;
    if (reduced) return;
    const l = line.current;
    if (l && typeof l.animate === "function") {
      l.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 900, easing: EASE.out });
      area.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: 300, easing: EASE.out, fill: "backwards" });
      ahead.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 760, easing: EASE.out, fill: "backwards" });
    }
  }, [inView, reduced]);

  const valueAt = (day: number) => (day <= daily.length ? { v: totals[day - 1], kind: "spent" as const } : { v: proj.line[day - daily.length - 1] ?? proj.total, kind: "projected" as const });
  const pick = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const day = Math.round(((e.clientX - r.left - PAD.left) / innerW) * (cycle.days - 1)) + 1;
    setByKey(false);
    setCursor(Math.min(cycle.days, Math.max(1, day)));
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const from = cursor ?? daily.length;
    const map: Record<string, number> = { ArrowRight: from + 1, ArrowLeft: from - 1, Home: 1, End: cycle.days };
    if (e.key === "Escape") return setCursor(null);
    if (!(e.key in map)) return;
    e.preventDefault();
    setByKey(true);
    setCursor(Math.min(cycle.days, Math.max(1, map[e.key])));
  };
  const at = cursor ? valueAt(cursor) : null;
  const readout = at && cursor && byKey ? `${mon} ${cursor}: ${format(at.v)} ${at.kind === "spent" ? "spent" : "projected"}` : "";

  return (
    <div className="relative">
      <div
        ref={box}
        role="img"
        tabIndex={0}
        aria-label={summary}
        aria-describedby={`${uid}-readout`}
        onPointerMove={pick}
        onPointerLeave={() => setCursor(null)}
        onKeyDown={onKey}
        onBlur={() => setCursor(null)}
        className={cn("relative touch-pan-y rounded-lg", focusRing)}
      >
        <svg width={width} height={H} viewBox={`0 0 ${width} ${H}`} className="block max-w-full" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-fill`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={color} stopOpacity="0.22" />
              <stop offset="1" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
          {/* Budget */}
          {budget !== undefined && <line x1={PAD.left} x2={PAD.left + innerW} y1={y(budget)} y2={y(budget)} className="stroke-foreground/60" strokeWidth="1" />}
          {budget !== undefined && <text x={PAD.left + innerW + 6} y={y(budget) + 4} className="fill-muted-foreground text-[10.5px] tabular-nums">
            {format(budget)}
          </text>}
          {/* Alert rules glide to a new height as the amount changes. */}
          {rules.map((r) => (
            <g key={r.id} className="transition-transform duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none" style={{ transform: `translateY(${y(r.amount).toFixed(1)}px)` }}>
              <line x1={PAD.left} x2={PAD.left + innerW} y1={0} y2={0} className="stroke-amber-600 dark:stroke-amber-400" strokeWidth="1" strokeDasharray="2 4" />
              <circle cx={PAD.left + innerW} cy={0} r="2.5" className="fill-amber-600 dark:fill-amber-400" />
              <text x={PAD.left + innerW + 6} y={4} className="fill-amber-700 text-[10.5px] tabular-nums dark:fill-amber-400">
                {format(r.amount)}
              </text>
            </g>
          ))}
          <path ref={area} d={areaPath} fill={`url(#${uid}-fill)`} />
          <path ref={line} d={path} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" pathLength={1} strokeDasharray="1" />
          <g ref={ahead}>
            {projPath && <path d={projPath} fill="none" stroke={color} strokeWidth="1.5" strokeDasharray="4 4" strokeOpacity="0.7" />}
            <circle cx={last[0]} cy={last[1]} r="3.5" fill={color} className="stroke-card" strokeWidth="2" />
          </g>
          {/* Days */}
          {ticks.map((d) => (
            <text key={d} x={x(d)} y={H - 6} textAnchor={d === 1 ? "start" : d === cycle.days ? "end" : "middle"} className="fill-muted-foreground text-[10.5px]">
              {mon} {d}
            </text>
          ))}
          {cursor !== null && at && (
            <g>
              <line x1={x(cursor)} x2={x(cursor)} y1={PAD.top} y2={PAD.top + innerH} className="stroke-foreground/30" strokeWidth="1" />
              <circle cx={x(cursor)} cy={y(at.v)} r="4" fill={at.kind === "spent" ? color : "var(--card)"} stroke={color} strokeWidth="2" />
            </g>
          )}
        </svg>
        {cursor !== null && at && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1 rounded-md border border-border bg-popover px-2 py-1 text-[11.5px] whitespace-nowrap text-popover-foreground shadow-sm"
            style={{ left: Math.min(width - 150, Math.max(0, x(cursor) - 60)) }}
          >
            <span className="text-muted-foreground">
              {mon} {cursor}
            </span>{" "}
            <span className="font-medium tabular-nums">{format(at.v)}</span> <span className="text-muted-foreground">{at.kind}</span>
          </div>
        )}
      </div>
      <p id={`${uid}-readout`} aria-live="polite" className="sr-only">
        {readout}
      </p>
    </div>
  );
}
