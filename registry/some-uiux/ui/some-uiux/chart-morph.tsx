"use client";

import { useId, useMemo, useState, type KeyboardEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { compact, seriesColor, niceTicks, type ChartDatum, type ChartSeries } from "@/components/ui/some-uiux/chart/chart-utils";
export type MorphKind = "bar" | "line" | "area";

export interface ChartMorphProps {
  /** Which mark set to show. Switching it morphs the same marks. */
  kind?: MorphKind;
  data: ChartDatum[];
  /** Key of the category field (x axis). */
  x: string;
  series: ChartSeries[];
  /** Name for screen readers and the data table caption. */
  label: string;
  /** Format a value for the axis and tooltip. Default: compact numbers. */
  format?: (v: number) => string;
  /** Plot height in px. Default 240. */
  height?: number;
  className?: string;
}

const W = 640;
const PAD = { top: 12, right: 8, bottom: 26, left: 30 };
/** Transition for every geometry change: bars shrink to points, a line draws through them, the axis eases. */
const MORPH = "transition-[x,y,width,height,opacity,d,fill] duration-500 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none";

/** One set of marks for bars, line and area. Each category is a slot; each series a bar within it and a point on the line. */
export function ChartMorph({ kind = "bar", data, x, series, label, format = compact, height = 240, className }: ChartMorphProps) {
  const id = useId();
  const [hover, setHover] = useState<number | null>(null);
  const [focusIdx, setFocusIdx] = useState(0);
  const n = data.length;
  const plotW = W - PAD.left - PAD.right;
  const plotH = height - PAD.top - PAD.bottom;

  const max = useMemo(() => {
    let m = 0;
    for (const d of data) for (const s of series) {
      const v = d[s.key];
      if (typeof v === "number" && v > m) m = v;
    }
    return m || 1;
  }, [data, series]);
  const ticks = useMemo(() => niceTicks(0, max, 4), [max]);
  const top = ticks[ticks.length - 1] ?? max;
  const yOf = (v: number) => PAD.top + plotH - (v / top) * plotH;

  const slot = plotW / Math.max(1, n);
  const barW = Math.min(31, (slot * 0.72) / Math.max(1, series.length));
  const cx = (i: number) => PAD.left + slot * (i + 0.5);
  const isBar = kind === "bar";
  const hasArea = kind === "area";

  const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.key === "ArrowRight") setFocusIdx((i) => Math.min(n - 1, i + 1));
    else if (e.key === "ArrowLeft") setFocusIdx((i) => Math.max(0, i - 1));
    else return;
    e.preventDefault();
  };
  const active = hover ?? focusIdx;

  return (
    <figure className={cn("w-full text-[12px] text-muted-foreground", className)}>
      <svg
        role="img"
        aria-label={label}
        viewBox={`0 0 ${W} ${height}`}
        tabIndex={0}
        onKeyDown={onKey}
        onBlur={() => setHover(null)}
        onMouseLeave={() => setHover(null)}
        className={cn("block w-full overflow-visible rounded-sm", focusRing)}
      >
        {ticks.map((t) => (
          <g key={t} className={MORPH}>
            <line x1={PAD.left} x2={W - PAD.right} y1={yOf(t)} y2={yOf(t)} className="stroke-border" strokeWidth={1} />
            <text x={PAD.left - 8} y={yOf(t)} dy="0.32em" textAnchor="end" className="fill-current tabular-nums">
              {format(t)}
            </text>
          </g>
        ))}

        {series.map((s, si) => {
          const color = seriesColor(s, si);
          const pts = data.map((d, i) => ({ x: cx(i), y: yOf(Number(d[s.key]) || 0) }));
          const base = yOf(0);
          const line = pts.map((p, i) => `${i ? "L" : "M"}${p.x},${p.y}`).join("");
          const areaD = pts.length ? `${line}L${pts[pts.length - 1]!.x},${base}L${pts[0]!.x},${base}Z` : "";
          return (
            <g key={s.key}>
              <path d={areaD} fill={color} className={cn(MORPH)} style={{ opacity: hasArea ? 0.16 : 0 }} />
              <path d={line} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" className={MORPH} style={{ opacity: isBar ? 0 : 1 }} />
              {data.map((d, i) => {
                const v = Number(d[s.key]) || 0;
                const bx = cx(i) - (barW * series.length - 3) / 2 + si * barW;
                const by = yOf(v);
                return (
                  <g key={i}>
                    <rect
                      x={isBar ? bx : cx(i) - 3}
                      y={isBar ? by : by - 3}
                      width={isBar ? barW - 3 : 6}
                      height={isBar ? Math.max(0, base - by) : 6}
                      rx={isBar ? 3 : 3}
                      fill={color}
                      className={MORPH}
                      style={{ opacity: isBar ? 1 : 0 }}
                    />
                  </g>
                );
              })}
            </g>
          );
        })}

        {data.map((d, i) => (
          <text key={i} x={cx(i)} y={height - 6} textAnchor="middle" className="fill-current" onMouseEnter={() => setHover(i)}>
            {String(d[x] ?? "")}
          </text>
        ))}

        <rect
          x={PAD.left + slot * active}
          y={PAD.top}
          width={slot}
          height={plotH}
          fill="transparent"
          aria-hidden
        />
      </svg>

      <table className="sr-only">
        <caption>{label}</caption>
        <thead>
          <tr>
            <th scope="col">{x}</th>
            {series.map((s) => (
              <th key={s.key} scope="col">
                {s.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((d, i) => (
            <tr key={i}>
              <th scope="row">{String(d[x] ?? "")}</th>
              {series.map((s) => (
                <td key={s.key}>{format(Number(d[s.key]) || 0)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <div id={id} className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-foreground">
        {series.map((s, si) => (
          <span key={s.key} className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full" style={{ background: seriesColor(s, si) }} />
            {s.label}
          </span>
        ))}
      </div>
    </figure>
  );
}
