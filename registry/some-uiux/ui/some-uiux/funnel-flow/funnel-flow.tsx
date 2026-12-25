"use client";
/** @registry name="funnel-flow" type="ui" title="Funnel Flow" description="Stages of a conversion path as centred bars on one scale, joined by tapered connectors that carry the step conversion; each stage shows its value and share of the top, the biggest drop is marked, an earlier period can be drawn as a dashed outline, and a tooltip on hover and keyboard focus reads the stage, the step and the change." */
/* Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/diagrammatic/src/react/charts/funnel.tsx @ec26e44, with the step conversion, drop-off and comparison ideas of klar-run/klar (MIT, © 2026 The Klar authors) src/components/charts/basic/FunnelFlow.tsx @dff08d8. */

import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FocusEvent, type KeyboardEvent } from "react";
import { cn, focusRing, localRect } from "@/lib/some-uiux/utils";

export interface FunnelStage {
  label: string;
  value: number;
  /** The same stage in the period you compare with: drawn as a dashed outline, the change is in the tooltip. */
  previous?: number;
  /** Unique key. Default: the label. */
  key?: string;
}

export interface FunnelFlowProps {
  /** In funnel order, top first. */
  stages: FunnelStage[];
  /** Names the chart for assistive tech: "Signup funnel, last 7 days". */
  label: string;
  /** A value as text. Default: grouped integers. */
  format?: (n: number) => string;
  /** The thing counted, after a value in the tooltip and for screen readers: "visitors". */
  unit?: string;
  /** "center" draws a classic funnel; "start" lines the bars up on the left like a bar list. Default "center". */
  align?: "center" | "start";
  /** Mark the step that loses the largest share. Default true. */
  highlightDrop?: boolean;
  /** The two periods in the legend and the tooltip when stages carry `previous`. Default "This period" / "Previous period". */
  currentLabel?: string;
  previousLabel?: string;
  /** Any CSS colour for the bars. Default: the first chart colour. */
  color?: string;
  /** Shown when there are no stages. Default "No data". */
  empty?: string;
  className?: string;
}

const groupFormat = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(n);
const pct = (n: number) => `${n >= 0.1 || n === 0 ? Math.round(n * 100) : Number((n * 100).toFixed(1))}%`;
const MINUS = "\u2212";
const TIP =
  "pointer-events-none absolute left-0 top-0 z-20 w-max min-w-48 max-w-72 rounded-xl border border-border bg-popover px-3 py-2 text-[12.5px] text-popover-foreground shadow-md transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none";

/** A funnel. One tab stop: Up and Down move between stages, each with its tooltip. */
export function FunnelFlow({
  stages,
  label,
  format = groupFormat,
  unit,
  align = "center",
  highlightDrop = true,
  currentLabel = "This period",
  previousLabel = "Previous period",
  color = "var(--chart-1, oklch(0.585 0.2 277))",
  empty = "No data",
  className,
}: FunnelFlowProps) {
  const root = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [focus, setFocus] = useState<number | null>(null);
  const [tab, setTab] = useState(0);
  const [hidden, setHidden] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [width, setWidth] = useState(0);

  const hasPrev = stages.some((s) => typeof s.previous === "number");
  /** One scale for both periods: the largest top stage is the full track. */
  const scale = Math.max(1, stages[0]?.value ?? 0, hasPrev ? Math.max(0, ...stages.map((s) => s.previous ?? 0)) : 0);
  const first = stages[0]?.value ?? 0;
  const firstPrev = stages[0]?.previous;
  const unitText = unit ? ` ${unit}` : "";

  const steps = useMemo(
    () =>
      stages.map((s, i) => {
        const prev = stages[i - 1];
        const rate = prev ? (prev.value > 0 ? s.value / prev.value : 0) : 1;
        return { rate, lost: prev ? Math.max(0, prev.value - s.value) : 0, drop: prev && prev.value > 0 ? 1 - rate : 0 };
      }),
    [stages],
  );
  const worst = useMemo(() => {
    let best = -1;
    let v = 0;
    steps.forEach((s, i) => {
      if (i > 0 && s.drop > v) {
        v = s.drop;
        best = i;
      }
    });
    return best;
  }, [steps]);

  // Width decides whether the label sits beside the bar or above it (the same breakpoint as the container query).
  // The funnel is only there with stages to draw, which can come after mount.
  const drawn = stages.length > 0;
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const read = () => setWidth(el.clientWidth);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [drawn]);

  const tabAt = Math.min(tab, Math.max(0, stages.length - 1));
  const raw = hover ?? focus;
  const active = !hidden && raw !== null && raw < stages.length ? raw : null;
  const [tipAt, setTipAt] = useState<number | null>(null);
  if (active !== null && active !== tipAt) setTipAt(active);
  const shownTip = tipAt !== null && tipAt < stages.length ? tipAt : null;

  useLayoutEffect(() => {
    const el = root.current;
    const t = tipRef.current;
    if (active === null || !el || !t) return;
    const bar = el.querySelector<HTMLElement>(`[data-bar="${active}"]`);
    if (!bar) return;
    const r = localRect(bar, el);
    const w = t.offsetWidth;
    const h = t.offsetHeight;
    const x = Math.max(0, Math.min(el.clientWidth - w, r.left + r.width / 2 - w / 2));
    // Above the bar, or below it when the viewport has no room above.
    const y = el.getBoundingClientRect().top + r.top - h - 6 >= 0 ? r.top - h - 6 : r.bottom + 6;
    setPos((p) => (p && p.x === x && p.y === y ? p : { x, y }));
  }, [active, shownTip, width]);

  const describe = (i: number) => {
    const s = stages[i]!;
    const st = steps[i]!;
    const parts = [`${s.label}: ${format(s.value)}${unitText}`];
    if (i > 0) parts.push(`${pct(s.value / (first || 1))} of ${stages[0]!.label}`, `${pct(st.rate)} from ${stages[i - 1]!.label}, ${format(st.lost)} lost`);
    if (i === worst && highlightDrop) parts.push("biggest drop");
    if (typeof s.previous === "number") parts.push(`${previousLabel}: ${format(s.previous)}`);
    return `${parts.join(". ")}.`;
  };

  const focusRow = (i: number) => {
    setTab(i);
    root.current?.querySelector<HTMLElement>(`[data-row="${i}"]`)?.focus();
  };
  const onKeyDown = (e: KeyboardEvent<HTMLElement>, i: number) => {
    const last = stages.length - 1;
    if (e.key === "Escape" && active !== null) {
      e.preventDefault();
      setHidden(true);
      return;
    }
    const next = e.key === "ArrowDown" ? Math.min(last, i + 1) : e.key === "ArrowUp" ? Math.max(0, i - 1) : e.key === "Home" ? 0 : e.key === "End" ? last : null;
    if (next === null) return;
    e.preventDefault();
    setHidden(false);
    focusRow(next);
  };

  if (!stages.length) {
    return (
      <div role="img" aria-label={`${label}: no data`} className={cn("grid min-h-32 place-items-center rounded-xl border border-dashed border-border text-[13px] text-muted-foreground", className)}>
        {empty}
      </div>
    );
  }

  const grid = "grid grid-cols-[minmax(0,1fr)_5.5rem] @lg:grid-cols-[minmax(6rem,9.5rem)_minmax(0,1fr)_6.5rem]";
  const share = (v: number) => Math.max(0, Math.min(1, v / scale));
  const barStyle = (v: number): CSSProperties => (align === "center" ? { left: `${(1 - share(v)) * 50}%`, width: `${share(v) * 100}%` } : { left: 0, width: `${share(v) * 100}%` });
  // Connector corners in a 100 x 10 box stretched to the track.
  const edge = (v: number) => (align === "center" ? [(1 - share(v)) * 50, (1 + share(v)) * 50] : [0, share(v) * 100]);

  const tipStage = shownTip !== null ? stages[shownTip] : undefined;
  const tipStep = shownTip !== null ? steps[shownTip] : undefined;
  const change = (now: number, then: number) => {
    if (then === 0) return now === 0 ? "No change" : "New";
    const d = (now - then) / then;
    return d === 0 ? "No change" : `${d > 0 ? "+" : MINUS}${pct(Math.abs(d))}`;
  };

  return (
    <div ref={root} data-slot="funnel-flow" className={cn("@container relative w-full text-[13px]", className)} style={{ "--fn-color": color } as CSSProperties}>
      {hasPrev && (
        <div aria-hidden="true" className="mb-3 flex flex-wrap items-center justify-end gap-x-4 gap-y-1 text-[12px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-3.5 rounded-[3px] bg-(--fn-color)" />
            {currentLabel}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-3.5 rounded-[3px] border-[1.5px] border-dashed border-muted-foreground" />
            {previousLabel}
          </span>
        </div>
      )}
      <ol
        aria-label={`${label}. ${stages.length} stages; Up and Down arrows move between them.`}
        className="flex flex-col"
        onPointerLeave={(e) => e.pointerType !== "touch" && setHover(null)}
        onBlur={(e) => {
          if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
          setFocus(null);
          setHover(null);
        }}
      >
        {stages.map((s, i) => {
          const k = s.key ?? s.label;
          const on = active === i;
          const next = stages[i + 1];
          const [a0, a1] = edge(s.value);
          const [b0, b1] = next ? edge(next.value) : [0, 0];
          const isWorst = highlightDrop && worst === i + 1;
          return (
            <li key={k}>
              <div
                data-row={i}
                role="group"
                tabIndex={tabAt === i ? 0 : -1}
                aria-label={describe(i)}
                className={cn(grid, "items-center gap-x-3 rounded-md px-2 py-1 transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", on && "bg-muted/70", focusRing)}
                onPointerEnter={() => {
                  setHidden(false);
                  setHover(i);
                }}
                onFocus={(e: FocusEvent<HTMLDivElement>) => {
                  setTab(i);
                  setHidden(false);
                  setFocus(e.currentTarget.matches(":focus-visible") ? i : null);
                }}
                onKeyDown={(e) => onKeyDown(e, i)}
              >
                <span className="col-span-2 line-clamp-2 pb-1 leading-snug font-medium break-words text-foreground @lg:col-span-1 @lg:pb-0">{s.label}</span>
                <span aria-hidden="true" className="relative h-8">
                  <span
                    data-bar={i}
                    className={cn("absolute inset-y-0 rounded-md bg-(--fn-color) transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", active !== null && !on && "opacity-55")}
                    style={{ ...barStyle(s.value), minWidth: s.value > 0 ? 3 : 0 }}
                  />
                  {/* Over the bar, so a smaller earlier value still shows inside it. */}
                  {typeof s.previous === "number" && <span className="absolute -inset-y-0.5 rounded-[7px] border-[1.5px] border-dashed border-foreground/60" style={barStyle(s.previous)} />}
                </span>
                <span aria-hidden="true" className="text-right leading-tight whitespace-nowrap tabular-nums">
                  <span className="block font-medium text-foreground">{format(s.value)}</span>
                  <span className="block text-[11.5px] text-muted-foreground">{i === 0 ? "100%" : `${pct(s.value / (first || 1))} of top`}</span>
                </span>
              </div>
              {next && (
                <div aria-hidden="true" className={cn(grid, "items-center gap-x-3 px-2")}>
                  <span className="hidden @lg:block" />
                  <span className="relative h-6">
                    <svg viewBox="0 0 100 10" preserveAspectRatio="none" className="block size-full">
                      <path d={`M${a0},0L${a1},0L${b1},10L${b0},10Z`} fill={color} fillOpacity={isWorst ? 0.24 : 0.12} />
                    </svg>
                    {isWorst && (
                      <span className={cn("absolute top-1/2 -translate-y-1/2 rounded-full border border-red-700/30 bg-(--su-chart-bg,var(--card)) px-1.5 text-[11px] leading-4 font-medium text-red-700 dark:border-red-400/30 dark:text-red-400", align === "center" ? "left-0" : "right-0")}>
                        Biggest drop
                      </span>
                    )}
                  </span>
                  <span className={cn("flex items-center justify-end gap-1 text-[11.5px] whitespace-nowrap tabular-nums", isWorst ? "font-medium text-red-700 dark:text-red-400" : "text-muted-foreground")}>
                    <svg viewBox="0 0 16 16" className="size-3 flex-none" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 3v5a2 2 0 0 0 2 2h7M10 7l3 3-3 3" />
                    </svg>
                    {pct(steps[i + 1]!.rate)}
                  </span>
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <div ref={tipRef} aria-hidden="true" className={cn(TIP, active !== null && pos ? "opacity-100" : "opacity-0")} style={{ transform: pos ? `translate(${pos.x}px, ${pos.y}px)` : undefined }}>
        {tipStage && tipStep && shownTip !== null && (
          <>
            <div className="mb-1 flex items-center gap-2 font-medium">
              <span className="min-w-0 truncate">{tipStage.label}</span>
              <span className="ml-auto pl-3 tabular-nums">
                {format(tipStage.value)}
                {unitText && <span className="font-normal text-muted-foreground">{unitText}</span>}
              </span>
            </div>
            {shownTip > 0 && (
              <>
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">Of {stages[0]!.label}</span>
                  <span className="ml-auto pl-3 font-medium tabular-nums">{pct(tipStage.value / (first || 1))}</span>
                </div>
                <div className="mt-0.5 flex items-center gap-2">
                  <span className="min-w-0 truncate text-muted-foreground">From {stages[shownTip - 1]!.label}</span>
                  <span className="ml-auto pl-3 font-medium tabular-nums">{pct(tipStep.rate)}</span>
                </div>
                <div className="mt-0.5 flex items-center gap-2">
                  <span className="text-muted-foreground">Lost at this step</span>
                  <span className={cn("ml-auto pl-3 font-medium tabular-nums", highlightDrop && worst === shownTip && "text-red-700 dark:text-red-400")}>{format(tipStep.lost)}</span>
                </div>
              </>
            )}
            {typeof tipStage.previous === "number" && (
              <div className="mt-1.5 border-t border-border pt-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">{previousLabel}</span>
                  <span className="ml-auto pl-3 font-medium tabular-nums">{format(tipStage.previous)}</span>
                </div>
                <div className="mt-0.5 flex items-center gap-2">
                  <span className="text-muted-foreground">Change</span>
                  <span className="ml-auto pl-3 font-medium tabular-nums">{change(tipStage.value, tipStage.previous)}</span>
                </div>
                {shownTip > 0 && typeof firstPrev === "number" && firstPrev > 0 && (
                  <div className="mt-0.5 flex items-center gap-2">
                    <span className="text-muted-foreground">Of top, before</span>
                    <span className="ml-auto pl-3 font-medium tabular-nums">{pct(tipStage.previous / firstPrev)}</span>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default FunnelFlow;
