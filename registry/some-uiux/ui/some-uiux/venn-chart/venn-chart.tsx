"use client";
/** @registry name="venn-chart" type="ui" title="Venn Chart" description="Overlap between two or three sets in plain SVG: tinted circles with a count in every region, and a list of the sets with their totals beside the diagram (under it on phones). Point at a region to light it and read who is only in one set, in two, or in all; arrow keys walk the regions with a live region and a screen-reader table." */
// Three-circle placement, region label spots and the side list adapted from chartory/charts (MIT, © 2026 BEY AGENCY LTD) registry/chartory/charts/plots/venn.ts @d164438.

import { useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { SERIES_COLORS } from "../chart/chart-utils";
import { ChartDataTable, ChartEmpty, ChartTooltip, PLOT_FOCUS, useHeld, useSeen, useWidth } from "../chart/chart-parts";

export interface VennSet {
  key: string;
  label: string;
  color?: string;
}

export interface VennRegion {
  /** The sets this region belongs to and only those, such as ["email", "chat"] for "in email and chat, not in the third". */
  sets: string[];
  value: number;
}

export interface VennChartProps {
  /** Two or three sets. */
  sets: VennSet[];
  /** Counts per region (exclusive). Regions not listed count as 0. */
  data: VennRegion[];
  /** What overlaps, such as "Customers by contact channel". Names the chart and captions the table. */
  label: string;
  format?: (value: number) => string;
  /** The region in focus, as its set keys joined with "&" in `sets` order, such as "email&chat". */
  activeKey?: string | null;
  onActiveChange?: (key: string | null) => void;
  empty?: ReactNode;
  className?: string;
}

const grouped = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Circle centres and region label spots in units of the radius, from the diagram's centre. */
const LAYOUT = {
  2: {
    centres: [[-0.55, 0], [0.55, 0]],
    regions: [{ mask: [0], at: [-1.0, 0] }, { mask: [1], at: [1.0, 0] }, { mask: [0, 1], at: [0, 0] }],
    box: [3.1, 2],
  },
  3: {
    centres: [[-0.54, -0.35], [0.54, -0.35], [0, 0.54]],
    regions: [
      { mask: [0], at: [-1.02, -0.6] },
      { mask: [1], at: [1.02, -0.6] },
      { mask: [2], at: [0, 1.06] },
      { mask: [0, 1], at: [0, -0.8] },
      { mask: [0, 2], at: [-0.6, 0.36] },
      { mask: [1, 2], at: [0.6, 0.36] },
      { mask: [0, 1, 2], at: [0, -0.04] },
    ],
    box: [3.1, 2.92],
  },
} as const;

/** Overlap between two or three sets: a count in every region and the set totals beside it. */
export function VennChart({ sets: allSets, data, label, format: formatProp, activeKey, onActiveChange, empty: emptyText = "No data", className }: VennChartProps) {
  const figure = useRef<HTMLElement>(null);
  const seen = useSeen(figure);
  // Width of the whole chart row (the diagram itself is capped, so it cannot be what decides the layout).
  const [row, width] = useWidth<HTMLDivElement>();
  const stage = useRef<HTMLDivElement>(null);
  const uid = useId().replace(/:/g, "");
  const format = (v: number) => (formatProp ? formatProp(v) : grouped.format(v));
  const sets = allSets.length === 2 || allSets.length === 3 ? allSets : [];
  const k = sets.length as 2 | 3;
  const layout = sets.length ? LAYOUT[k] : null;
  const colorOf = (i: number) => sets[i]?.color ?? SERIES_COLORS[i === 0 ? 0 : i === 1 ? 2 : 3]!;

  const keyOf = (idx: readonly number[]) => idx.map((i) => sets[i]!.key).join("&");
  const valueOf = (idx: readonly number[]) => {
    const want = new Set(idx.map((i) => sets[i]!.key));
    return data
      .filter((r) => r.sets.length === want.size && r.sets.every((s) => want.has(s)) && Number.isFinite(r.value))
      .reduce((s, r) => s + Math.max(0, r.value), 0);
  };
  const regions = layout ? layout.regions.map((r) => ({ key: keyOf(r.mask), mask: r.mask as readonly number[], at: r.at, value: valueOf(r.mask) })) : [];
  const all = regions.reduce((s, r) => s + r.value, 0);
  const empty = !layout || all === 0;
  const totals = sets.map((_, i) => regions.filter((r) => r.mask.includes(i)).reduce((s, r) => s + r.value, 0));

  // Diagram beside the list when there is room, above it on phones.
  const side = width >= 520;
  const S = Math.max(160, Math.min(side ? width - 220 : width, 360));
  const r = layout ? Math.min(S / layout.box[0], (S * 0.9) / layout.box[1]) : 0;
  const H = layout ? Math.ceil(r * layout.box[1]) + 16 : 0;
  const cx = S / 2;
  const cy = layout && k === 3 ? 8 + r * 1.35 : H / 2;
  const centres = layout ? layout.centres.map(([x, y]) => [cx + x * r, cy + y * r] as const) : [];

  const regionName = (mask: readonly number[]) => {
    const inn = mask.map((i) => sets[i]!.label);
    if (mask.length === 1) return `Only ${inn[0]}`;
    if (mask.length === k) return k === 2 ? `Both ${inn[0]} and ${inn[1]}` : "All three";
    return `${inn[0]} and ${inn[1]} only`;
  };

  const [ownActive, setOwnActive] = useState<string | null>(null);
  const wanted = activeKey !== undefined ? activeKey : ownActive;
  const activeIndex = regions.findIndex((g) => g.key === wanted);
  const activeRegion = activeIndex >= 0 ? regions[activeIndex]! : null;
  const active = activeRegion ? activeRegion.key : null;
  const [keyed, setKeyed] = useState(false);
  const setActive = (key: string | null, byKey = false) => {
    setKeyed(byKey);
    if (activeKey === undefined) setOwnActive(key);
    if (key !== active) onActiveChange?.(key);
  };
  const heldKey = useHeld(active);
  const tip = activeRegion ?? regions.find((g) => g.key === heldKey) ?? null;

  const pick = (clientX: number, clientY: number) => {
    const rect = stage.current?.getBoundingClientRect();
    if (!rect || empty) return null;
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const inside = centres.map(([x, y], i) => (Math.hypot(px - x, py - y) <= r ? i : -1)).filter((i) => i >= 0);
    return inside.length ? keyOf(inside) : null;
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" || e.buttons) setActive(pick(e.clientX, e.clientY));
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (empty) return;
    if (e.key === "Escape") {
      if (active) {
        e.preventDefault();
        setActive(null, true);
      }
      return;
    }
    const at = activeIndex;
    const moves: Record<string, number> = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at < 0 ? 0 : at - 1, ArrowUp: at < 0 ? 0 : at - 1, Home: 0, End: regions.length - 1 };
    if (!(e.key in moves)) return;
    e.preventDefault();
    setActive(regions[clamp(moves[e.key]!, 0, regions.length - 1)]!.key, true);
  };

  const share = (v: number) => (all ? `${Math.round((v / all) * 100)}%` : "0%");
  const announce = activeRegion ? `${regionName(activeRegion.mask)}: ${format(activeRegion.value)}, ${share(activeRegion.value)} of all` : "";
  const summary = empty
    ? `${label}. No data.`
    : `${label}, ${format(all)} in total. ${sets.map((s, i) => `${s.label} ${format(totals[i]!)}`).join(", ")}. ${regions.map((g) => `${regionName(g.mask)} ${format(g.value)}`).join(", ")}.`;
  const anchor = activeRegion ? { x: cx + activeRegion.at[0] * r, y: cy + activeRegion.at[1] * r } : null;

  return (
    <figure ref={figure} className={cn("relative m-0 min-w-0", className)} aria-label={label}>
      {empty ? (
        <ChartEmpty label={label}>{allSets.length === 2 || allSets.length === 3 ? emptyText : "A Venn chart shows two or three sets"}</ChartEmpty>
      ) : (
        <div ref={row} className={cn("flex min-w-0 gap-x-6 gap-y-4", side ? "flex-row items-center" : "flex-col")}>
          <div
            ref={stage}
            role="group"
            tabIndex={0}
            aria-roledescription="Venn diagram"
            aria-label={`${label}. Arrow keys move between regions.`}
            className={cn("relative min-w-0 flex-none touch-pan-y select-none self-center rounded-md", PLOT_FOCUS)}
            style={{ width: side ? S : "100%", maxWidth: S, height: H }}
            onPointerMove={onPointerMove}
            onPointerDown={(e) => {
              if (e.pointerType !== "mouse") {
                e.currentTarget.setPointerCapture?.(e.pointerId);
                setActive(pick(e.clientX, e.clientY));
              }
            }}
            onPointerUp={(e) => e.pointerType !== "mouse" && setActive(null)}
            onPointerCancel={() => setActive(null)}
            onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null)}
            onKeyDown={onKeyDown}
            onBlur={() => setActive(null)}
            onFocus={(e) => {
              if (e.currentTarget.matches(":focus-visible") && !active) setActive(regions[regions.length - 1]!.key, true);
            }}
          >
            {width > 0 && (
              <svg width={S} height={H} className="block overflow-visible text-foreground" aria-hidden="true" focusable="false">
                <defs>
                  {centres.map(([x, y], i) => (
                    <clipPath key={i} id={`${uid}-c${i}`}>
                      <circle cx={x} cy={y} r={r} />
                    </clipPath>
                  ))}
                  {regions.map((g, gi) => (
                    <mask key={g.key} id={`${uid}-m${gi}`}>
                      <rect x={0} y={0} width={S} height={H} fill="white" />
                      {centres.map(([x, y], i) => (g.mask.includes(i) ? null : <circle key={i} cx={x} cy={y} r={r} fill="black" />))}
                    </mask>
                  ))}
                </defs>
                {centres.map(([x, y], i) => (
                  <circle
                    key={i}
                    cx={x}
                    cy={y}
                    r={r}
                    fill={colorOf(i)}
                    fillOpacity={0.2}
                    stroke={colorOf(i)}
                    strokeWidth={1.5}
                    className="origin-center [transform-box:fill-box] [transition:scale_420ms_var(--su-ease-out),opacity_420ms_var(--su-ease-out)] motion-reduce:[transition:none]"
                    style={{ scale: seen ? 1 : 0.6, opacity: seen ? 1 : 0, transitionDelay: `${i * 90}ms` }}
                  />
                ))}
                {regions.map((g, gi) => {
                  // The region's own shape: inside every circle it belongs to, outside the rest.
                  const shape = g.mask.reduceRight<ReactNode>(
                    (inner, i) => <g clipPath={`url(#${uid}-c${i})`}>{inner}</g>,
                    <rect x={0} y={0} width={S} height={H} mask={`url(#${uid}-m${gi})`} fill="var(--foreground)" />,
                  );
                  return (
                    <g key={g.key} className="transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none" style={{ opacity: active === g.key ? 0.16 : 0 }}>
                      {shape}
                    </g>
                  );
                })}
                {centres.map(([x, y], i) => (
                  <circle key={`o${i}`} cx={x} cy={y} r={r} fill="none" stroke={colorOf(i)} strokeWidth={activeRegion?.mask.includes(i) ? 2.25 : 1.5} className="pointer-events-none" style={{ opacity: seen ? 1 : 0 }} />
                ))}
                {regions.map((g) => (
                  <text
                    key={g.key}
                    x={cx + g.at[0] * r}
                    y={cy + g.at[1] * r}
                    textAnchor="middle"
                    dominantBaseline="central"
                    className={cn("text-[13px] font-medium tabular-nums transition-opacity duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", g.value ? "fill-foreground" : "fill-muted-foreground")}
                    style={{ opacity: !seen ? 0 : active !== null && active !== g.key ? 0.45 : 1, transitionDelay: seen && active === null ? "360ms" : "0ms" }}
                  >
                    {format(g.value)}
                  </text>
                ))}
              </svg>
            )}
            <ChartTooltip anchor={anchor} bounds={{ width: S, height: H }} placement="above" gap={14} instant={keyed} className="min-w-40">
              <div className="mb-1 font-medium">{tip ? regionName(tip.mask) : ""}</div>
              <div className="flex justify-between gap-3">
                <span className="tabular-nums">{tip ? format(tip.value) : ""}</span>
                <span className="text-muted-foreground tabular-nums">{tip ? `${share(tip.value)} of all` : ""}</span>
              </div>
            </ChartTooltip>
          </div>
          <ul className={cn("flex min-w-0 flex-1 flex-col gap-2", side && "max-w-80")} aria-hidden="true">
            {sets.map((s, i) => (
              <li key={s.key} className={cn("flex min-w-0 items-center gap-2 text-[13px] transition-opacity duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", activeRegion && !activeRegion.mask.includes(i) && "opacity-45")}>
                <span className="size-2.5 flex-none rounded-full" style={{ background: colorOf(i) }} />
                <span className="min-w-0 flex-1 truncate text-foreground">{s.label}</span>
                <span className="flex-none font-medium tabular-nums">{format(totals[i]!)}</span>
                <span className="w-10 flex-none text-end text-[12px] text-muted-foreground tabular-nums">{share(totals[i]!)}</span>
              </li>
            ))}
            <li className="flex min-w-0 items-center gap-2 border-t border-border pt-2 text-[13px] text-muted-foreground">
              <span className="size-2.5 flex-none" />
              <span className="min-w-0 flex-1 truncate">In any</span>
              <span className="flex-none font-medium text-foreground tabular-nums">{format(all)}</span>
              <span className="w-10 flex-none" />
            </li>
          </ul>
        </div>
      )}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announce}
      </p>
      <p className="sr-only">{summary}</p>
      {!empty && (
        <ChartDataTable caption={label} head={["Region", "Count", "Share of all"]} rows={regions.map((g) => ({ key: g.key, cells: [regionName(g.mask), format(g.value), share(g.value)] }))} />
      )}
    </figure>
  );
}

export default VennChart;
