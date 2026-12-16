"use client";
/** @registry name="journey-flow" type="block" title="Journey Flow" description="A Sankey of user journeys from first visit to an outcome, step by step: ribbons as wide as the people who took each path, steps that grow and shrink with them, drop-offs and the goal in their own colours. A segment switch springs every ribbon to the new channel; hovering or focusing a step traces every path through it, hovering a ribbon reads it, and pinning a step lists its sources and onward steps in a side panel, with every path available as a table." */

/*
 * Journey Flow. Layout is recomputed from the link values on every frame of a morph (a dozen steps is cheap): each
 * stage is a column, steps stack from the top with room for their label above, and one scale serves every column so
 * widths compare across the whole journey. A segment switch plays one critically damped spring over the link values,
 * so ribbons, steps and labels move together. Tracing marks every link upstream and downstream of a step and dims the
 * rest. Steps are a toolbar with one tab stop: Up and Down stay in the column, Left and Right jump across to the
 * closest step one column over, Home and End go to either end; Enter or Space pins a step and Escape (anywhere
 * inside) unpins it. Reduced motion: values land at once.
 */

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Fold, MotionStyle, TickNumber } from "@/lib/some-uiux/motion";
import { SegmentedControl } from "../segmented-control";
import { CHART_SURFACE, ChartTooltip, playSpring, useWidth } from "../chart/chart-parts";
import { SERIES_COLORS } from "../chart/chart-utils";
import { count, layout, nodeTotals, pathsThrough, share, valuesFor, type JourneyLink, type JourneyNode, type JourneySegment, type JourneyStage, type LinkValues } from "./journey-flow-utils";

export type { JourneyLink, JourneyNode, JourneySegment, JourneyStage } from "./journey-flow-utils";

export interface JourneyFlowProps {
  stages: JourneyStage[];
  nodes: JourneyNode[];
  links: JourneyLink[];
  segments: JourneySegment[];
  segment?: string;
  defaultSegment?: string;
  onSegmentChange?: (id: string) => void;
  /** Controlled pinned step, or null. */
  selected?: string | null;
  defaultSelected?: string | null;
  onSelectedChange?: (id: string | null) => void;
  /** What one unit of flow is, in sentences: "people". Default "users". */
  unit?: string;
  title?: ReactNode;
  description?: ReactNode;
  className?: string;
}

const GOAL = SERIES_COLORS[2]!;
const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-ring/70";
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** A Sankey of journeys between funnel steps with segment morphs, tracing and a breakdown panel. */
export function JourneyFlow({ stages, nodes, links, segments, segment: segmentProp, defaultSegment, onSegmentChange, selected: selectedProp, defaultSelected = null, onSelectedChange, unit = "users", title = "Journeys", description, className }: JourneyFlowProps) {
  const uid = useId();
  const [ownSegment, setOwnSegment] = useState(defaultSegment ?? segments[0]?.id ?? "");
  const seg = segments.find((s) => s.id === (segmentProp ?? ownSegment)) ?? segments[0];
  const [ownSelected, setOwnSelected] = useState<string | null>(defaultSelected);
  const wanted = selectedProp !== undefined ? selectedProp : ownSelected;
  const selected = wanted !== null && nodes.some((n) => n.id === wanted) ? wanted : null;

  const target = useMemo<LinkValues>(() => (seg ? valuesFor(links, seg.id) : []), [links, seg]);
  const [vals, setVals] = useState(target);
  const valsRef = useRef(target);
  useEffect(() => {
    const from = valsRef.current;
    if (from === target) return;
    const fits = from.length === target.length;
    return playSpring((t) => {
      const next = t >= 1 || !fits ? target : target.map((v, i) => lerp(from[i]!, v, t));
      valsRef.current = next;
      setVals(next);
    });
  }, [target]);
  const v = vals.length === target.length ? vals : target;

  const [hoverNode, setHoverNode] = useState<string | null>(null);
  const [hoverLink, setHoverLink] = useState<number | null>(null);
  const [focusIdx, setFocusIdx] = useState(0);
  const [tableOpen, setTableOpen] = useState(false);
  const [announce, setAnnounce] = useState("");
  const [boxRef, width] = useWidth<HTMLDivElement>();
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const aside = useRef<HTMLElement>(null);

  if (!seg || nodes.length === 0 || links.length === 0) {
    return (
      <section aria-labelledby={`${uid}-title`} className={cn("@container w-full rounded-2xl border border-border bg-card p-4 text-card-foreground @md:p-5", className)}>
        <h3 id={`${uid}-title`} className="text-[15px] leading-6 font-medium tracking-[-0.01em]">
          {title}
        </h3>
        <p className="mt-4 rounded-xl border border-dashed border-border px-4 py-8 text-center text-[13px] text-muted-foreground">No journeys recorded yet.</p>
      </section>
    );
  }

  // Figures from the target values (what the reader should hear), drawing from the drawn ones.
  const totals = nodeTotals(nodes, links, target);
  const firstStage = stages[0]?.id;
  const visitors = nodes.filter((n) => n.stage === firstStage).reduce((s, n) => s + (totals.get(n.id) ?? 0), 0);
  const goals = nodes.filter((n) => n.kind === "goal");
  const goalTotal = goals.reduce((s, n) => s + (totals.get(n.id) ?? 0), 0);
  const drops = nodes.filter((n) => n.kind === "drop").sort((a, b) => (totals.get(b.id) ?? 0) - (totals.get(a.id) ?? 0));
  const lastStage = stages[stages.length - 1]?.id;
  const endings = nodes.filter((n) => n.stage === lastStage);
  const endTotal = endings.reduce((s, n) => s + (totals.get(n.id) ?? 0), 0);
  const nodeById = new Map(nodes.map((n) => [n.id, n]));
  const stageOf = new Map(stages.map((s, i) => [s.id, i]));
  // Steps in reading order (stage, then position) for the toolbar and its keys.
  // Only steps in a listed stage get a box and a button; the toolbar and its keys use those.
  const order = nodes.filter((n) => stageOf.has(n.stage)).sort((a, b) => (stageOf.get(a.stage) ?? 0) - (stageOf.get(b.stage) ?? 0) || nodes.indexOf(a) - nodes.indexOf(b));
  // Kept inside the list when steps are removed.
  const fIdx = Math.min(focusIdx, order.length - 1);

  // Geometry.
  const narrow = width > 0 && width < 520;
  const nodeW = narrow ? 6 : 8;
  const labelH = narrow ? 28 : 32;
  const gap = narrow ? 8 : 12;
  const plotH = narrow ? 320 : 380;
  const H = plotH + 28;
  // SVG text does not wrap: labels are cut to the room between columns (the full name is on the step button and in the panel).
  // The last column's labels sit to the right of its steps, in a margin of their own, so they never meet the column before.
  const labelR = stages.length > 1 ? (narrow ? 60 : 100) : 0;
  const flowW = Math.max(1, width - labelR);
  const room = stages.length > 1 ? (flowW - nodeW) / (stages.length - 1) - 10 : width;
  const fit = (text: string, size: number, last = false) => {
    const max = Math.max(4, Math.floor((last ? labelR - 8 : room) / (size * 0.56)));
    return text.length > max ? `${text.slice(0, max - 1).trimEnd()}\u2026` : text;
  };
  const { boxes, ribbons } = width > 0 ? layout(stages, nodes, links, v, flowW, plotH, { nodeW, labelH, gap }) : { boxes: new Map(), ribbons: [] };

  const traceId = hoverNode ?? selected;
  const traced = traceId ? pathsThrough(traceId, links, target) : null;
  const ribbonFill = (i: number) => {
    const l = links[i]!;
    const to = nodeById.get(l.target);
    const on = hoverLink === i || traced?.has(i);
    const off = (traced && !traced.has(i)) || (hoverLink !== null && hoverLink !== i);
    if (to?.kind === "goal") return { fill: GOAL, opacity: off ? 0.1 : on ? 0.45 : 0.24 };
    return { fill: "var(--foreground)", opacity: off ? 0.03 : on ? 0.17 : to?.kind === "drop" ? 0.05 : 0.08 };
  };
  const nodeColor = (n: JourneyNode) => (n.kind === "goal" ? GOAL : n.kind === "drop" ? "color-mix(in oklab, var(--foreground) 45%, var(--card))" : "var(--foreground)");

  const describeNode = (id: string) => {
    const n = nodeById.get(id)!;
    const value = totals.get(id) ?? 0;
    return `${n.label}: ${count(value)} ${unit}, ${share(value, visitors)} of ${stages[0]?.label.toLowerCase() ?? "the start"}.`;
  };
  const pickSegment = (id: string) => {
    if (segmentProp === undefined) setOwnSegment(id);
    onSegmentChange?.(id);
    const s = segments.find((x) => x.id === id);
    if (!s) return;
    const tv = nodeTotals(nodes, links, valuesFor(links, id));
    const start = nodes.filter((n) => n.stage === firstStage).reduce((sum, n) => sum + (tv.get(n.id) ?? 0), 0);
    const won = goals.reduce((sum, n) => sum + (tv.get(n.id) ?? 0), 0);
    setAnnounce(`${s.label}: ${count(start)} at the start, ${count(won)} reached ${goals.map((g) => g.label).join(" or ") || "the end"}, ${share(won, start)}.`);
  };
  const pick = (id: string | null) => {
    if (id === selected) return;
    if (selectedProp === undefined) setOwnSelected(id);
    onSelectedChange?.(id);
    setAnnounce(id ? `${describeNode(id)} Pinned.` : "Step unpinned.");
  };
  const onStepsKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const cur = order[fIdx];
    if (!cur) return;
    const s = stageOf.get(cur.stage) ?? 0;
    const inStage = order.filter((n) => n.stage === cur.stage);
    const pos = inStage.indexOf(cur);
    const nearest = (dir: 1 | -1) => {
      const next = stages[s + dir];
      if (!next) return cur;
      const b = boxes.get(cur.id);
      const cy = b ? b.y + b.h / 2 : 0;
      const cands = order.filter((n) => n.stage === next.id);
      return cands.reduce((best, n) => {
        const nb = boxes.get(n.id);
        const bb = boxes.get(best.id);
        return Math.abs((nb ? nb.y + nb.h / 2 : 0) - cy) < Math.abs((bb ? bb.y + bb.h / 2 : 0) - cy) ? n : best;
      }, cands[0] ?? cur);
    };
    const moves: Record<string, JourneyNode | undefined> = {
      ArrowDown: inStage[Math.min(inStage.length - 1, pos + 1)],
      ArrowUp: inStage[Math.max(0, pos - 1)],
      ArrowRight: nearest(1),
      ArrowLeft: nearest(-1),
      Home: order[0],
      End: order[order.length - 1],
    };
    if (!(e.key in moves)) return;
    e.preventDefault();
    const n = moves[e.key];
    if (!n) return;
    const i = order.indexOf(n);
    setFocusIdx(i);
    buttons.current[i]?.focus();
  };

  // Panel content.
  const sel = selected ? nodeById.get(selected) : null;
  const incoming = sel ? links.map((l, i) => ({ l, i })).filter(({ l, i }) => l.target === sel.id && target[i]! > 0) : [];
  const outgoing = sel ? links.map((l, i) => ({ l, i })).filter(({ l, i }) => l.source === sel.id && target[i]! > 0) : [];
  const selValue = sel ? (totals.get(sel.id) ?? 0) : 0;
  const hl = hoverLink !== null ? links[hoverLink] : null;
  const hr = hoverLink !== null ? ribbons.find((r) => r.index === hoverLink) : null;

  const bars = (heading: string, rows: { key: string; label: string; value: number; whole: number; goal?: boolean }[]) => (
    <div className="mt-4">
      <p className="text-[12px] text-muted-foreground">{heading}</p>
      <ul className="mt-1">
        {rows.map((r, i) => (
          <li key={r.key} className="py-1.5 motion-safe:animate-[su-m-arrive_var(--su-dur)_var(--su-ease-out)_backwards]" style={{ animationDelay: `${Math.min(i, 5) * 30}ms` }}>
            <div className="flex items-baseline justify-between gap-3 text-[13px]">
              <span className="min-w-0 [overflow-wrap:anywhere]">{r.label}</span>
              <span className="flex flex-none gap-3 tabular-nums">
                <span>{count(r.value)}</span>
                <span className="w-12 text-right text-muted-foreground">{share(r.value, r.whole)}</span>
              </span>
            </div>
            <span aria-hidden="true" className="mt-1.5 block h-1 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--foreground)_7%,transparent)]">
              <span className="block h-full origin-left rounded-full transition-transform duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none" style={{ background: r.goal ? GOAL : "var(--foreground)", transform: `scaleX(${r.whole > 0 ? Math.min(1, r.value / r.whole) : 0})` }} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <section
      aria-labelledby={`${uid}-title`}
      className={cn("@container w-full rounded-2xl border border-border bg-card text-card-foreground", className)}
      onKeyDown={(e) => {
        if (e.key === "Escape" && selected !== null) {
          e.preventDefault();
          // The pinned panel re-renders without the focused control: focus goes to the step being unpinned.
          if (aside.current?.contains(document.activeElement)) {
            const i = order.findIndex((n) => n.id === selected);
            if (i >= 0) {
              setFocusIdx(i);
              buttons.current[i]?.focus();
            }
          }
          pick(null);
        }
      }}
    >
      <MotionStyle />
      <div className="flex flex-col gap-3 border-b border-border px-4 py-4 @md:px-5">
        <div className="min-w-0">
          <h3 id={`${uid}-title`} className="text-[15px] leading-6 font-medium tracking-[-0.01em]">
            {title}
          </h3>
          <p className="text-[13px] text-muted-foreground">
            {description ?? (
              <>
                <span className="font-medium text-foreground tabular-nums">{count(visitors)}</span> {unit} tracked across {stages.length} {stages.length === 1 ? "stage" : "stages"}
              </>
            )}
          </p>
        </div>
        {segments.length > 1 && (
          <div className="-m-1 max-w-[calc(100%+0.5rem)] overflow-x-auto p-1 @min-[560px]:self-start">
            <SegmentedControl aria-label="Segment" size="sm" value={seg.id} onValueChange={pickSegment} options={segments.map((s) => ({ value: s.id, label: <span className="block max-w-[10rem] truncate">{s.label}</span> }))} className="w-full @min-[560px]:w-auto [&_button]:pointer-coarse:min-h-10" />
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 @min-[860px]:grid-cols-[minmax(0,1fr)_17.5rem]">
        <div className="min-w-0 px-4 py-4 @md:px-5">
          <div ref={boxRef} className="relative" style={{ height: H }} onPointerLeave={() => setHoverLink(null)}>
            {width > 0 && (
              <>
                <svg role="img" aria-label={`${typeof title === "string" ? title : "Journeys"}, ${seg.label}: ${count(visitors)} ${unit} at the start; ${goals.map((g) => `${count(totals.get(g.id) ?? 0)} reached ${g.label}`).join(", ")}. The flow table lists every path.`} width={width} height={H} className="absolute inset-0 block overflow-visible">
                  {stages.map((s, i) => {
                    const x = stages.length > 1 ? (i * (flowW - nodeW)) / (stages.length - 1) + nodeW / 2 : nodeW / 2;
                    return (
                      <g key={s.id}>
                        <line x1={x} x2={x} y1={0} y2={plotH + 4} stroke="currentColor" strokeOpacity={0.07} />
                        <text x={i === 0 ? 0 : i === stages.length - 1 ? x - nodeW / 2 : x} y={plotH + 22} textAnchor={i === 0 || i === stages.length - 1 ? "start" : "middle"} className="fill-muted-foreground text-[11.5px]">
                          {fit(s.label, 11.5, i === stages.length - 1)}
                        </text>
                      </g>
                    );
                  })}
                  {ribbons.map((r) => {
                    const f = ribbonFill(r.index);
                    return (
                      <path
                        key={r.index}
                        d={r.d}
                        fill={f.fill}
                        fillOpacity={f.opacity}
                        className="transition-[fill-opacity] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none"
                        onPointerEnter={(e) => e.pointerType === "mouse" && setHoverLink(r.index)}
                        onPointerLeave={(e) => e.pointerType === "mouse" && setHoverLink(null)}
                      />
                    );
                  })}
                  {nodes.map((n) => {
                    const b = boxes.get(n.id);
                    if (!b) return null;
                    const last = n.stage === lastStage && stages.length > 1;
                    const dim = traced && n.id !== traceId && ![...traced].some((i) => links[i]!.source === n.id || links[i]!.target === n.id);
                    return (
                      <g key={n.id} style={{ opacity: dim ? 0.4 : 1 }} className="transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none">
                        <rect x={b.x} y={b.y} width={nodeW} height={b.h} rx={1.5} fill={nodeColor(n)} />
                        <text x={last ? b.x + nodeW + 6 : b.x} y={b.y - labelH + 12} textAnchor="start" stroke={CHART_SURFACE} strokeWidth={3} paintOrder="stroke" className={cn("fill-foreground", narrow ? "text-[11px]" : "text-[12.5px]", n.id === selected && "font-medium")}>
                          {fit(n.label, narrow ? 11 : 12.5, last)}
                        </text>
                        <text x={last ? b.x + nodeW + 6 : b.x} y={b.y - labelH + (narrow ? 24 : 27)} textAnchor="start" stroke={CHART_SURFACE} strokeWidth={3} paintOrder="stroke" className={cn("fill-muted-foreground tabular-nums", narrow ? "text-[10.5px]" : "text-[11.5px]")}>
                          {count(b.value)}
                        </text>
                      </g>
                    );
                  })}
                </svg>
                <div role="toolbar" aria-label="Steps" className="absolute inset-0 pointer-events-none" onKeyDown={onStepsKey}>
                  {order.map((n, i) => {
                    const b = boxes.get(n.id);
                    if (!b) return null;
                    const last = n.stage === lastStage && stages.length > 1;
                    const w = last ? nodeW + labelR : Math.min(96, Math.max(48, room + 6));
                    return (
                      <button
                        key={n.id}
                        ref={(el) => {
                          buttons.current[i] = el;
                        }}
                        type="button"
                        tabIndex={i === fIdx ? 0 : -1}
                        aria-pressed={n.id === selected}
                        aria-label={describeNode(n.id)}
                        onClick={() => pick(n.id === selected ? null : n.id)}
                        onFocus={(e) => {
                          setFocusIdx(i);
                          if (e.currentTarget.matches(":focus-visible")) setHoverNode(n.id);
                        }}
                        onBlur={() => setHoverNode(null)}
                        onPointerEnter={(e) => e.pointerType === "mouse" && setHoverNode(n.id)}
                        onPointerLeave={(e) => e.pointerType === "mouse" && setHoverNode(null)}
                        className={cn("pointer-events-auto absolute cursor-pointer rounded-md", FOCUS)}
                        style={{ left: b.x - 3, top: b.y - labelH, width: w, height: labelH + Math.max(b.h, 6) }}
                      />
                    );
                  })}
                </div>
                <ChartTooltip anchor={hr ? hr.mid : null} bounds={{ width, height: H }} placement="above">
                  {hl && (
                    <>
                      <div className="font-medium">
                        {nodeById.get(hl.source)?.label} <span className="text-muted-foreground">to</span> {nodeById.get(hl.target)?.label}
                      </div>
                      <div className="mt-0.5 tabular-nums">
                        {count(target[hoverLink!] ?? 0)} {unit} <span className="text-muted-foreground">{share(target[hoverLink!] ?? 0, totals.get(hl.source) ?? 0)} of {nodeById.get(hl.source)?.label}</span>
                      </div>
                    </>
                  )}
                </ChartTooltip>
              </>
            )}
          </div>
        </div>

        <aside ref={aside} aria-labelledby={`${uid}-panel`} className="min-w-0 border-t border-border px-4 py-4 @md:px-5 @min-[860px]:border-t-0 @min-[860px]:border-l">
          {sel ? (
            <div key={`${sel.id}:${seg.id}`} className="motion-safe:animate-[su-m-arrive_var(--su-dur)_var(--su-ease-out)_backwards]">
              <div className="flex items-start justify-between gap-3">
                <h4 id={`${uid}-panel`} className="text-[14px] font-medium">
                  {sel.label}
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    // The panel changes under the button: focus goes to the step it unpinned.
                    const i = order.findIndex((n) => n.id === sel.id);
                    pick(null);
                    if (i >= 0) {
                      setFocusIdx(i);
                      buttons.current[i]?.focus();
                    }
                  }}
                  className={cn("-mt-1 inline-flex h-7 cursor-pointer items-center rounded-md px-2 text-[12.5px] text-muted-foreground pointer-coarse:h-9 [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground", FOCUS)}>
                  Unpin
                </button>
              </div>
              <p className="mt-2 text-[26px] leading-8 font-medium tracking-[-0.02em]">
                <span className="sr-only">{count(selValue)}</span>
                <span aria-hidden="true">
                  <TickNumber value={selValue} format={count} />
                </span>
              </p>
              <p className="text-[13px] text-muted-foreground">
                <span className="font-medium text-foreground tabular-nums">{share(selValue, visitors)}</span> of the {count(visitors)} who started
              </p>
              {incoming.length > 0 && bars("Arrived from", incoming.map(({ l, i }) => ({ key: `i${i}`, label: nodeById.get(l.source)?.label ?? l.source, value: target[i]!, whole: selValue })))}
              {outgoing.length > 0 && bars("Moved on to", outgoing.map(({ l, i }) => ({ key: `o${i}`, label: nodeById.get(l.target)?.label ?? l.target, value: target[i]!, whole: selValue, goal: nodeById.get(l.target)?.kind === "goal" })))}
              {!incoming.length && !outgoing.length && <p className="mt-4 text-[13px] text-muted-foreground">No one in {seg.label.toLowerCase()} touched this step.</p>}
            </div>
          ) : (
            <div key={seg.id} className="motion-safe:animate-[su-m-arrive_var(--su-dur)_var(--su-ease-out)_backwards]">
              <h4 id={`${uid}-panel`} className="text-[14px] font-medium">
                {seg.label}
              </h4>
              <p className="text-[12.5px] text-muted-foreground">Choose any step for its sources and next moves.</p>
              {goals.length > 0 && (
                <>
                  <p className="mt-3 text-[26px] leading-8 font-medium tracking-[-0.02em]">
                    <span className="sr-only">{count(goalTotal)}</span>
                    <span aria-hidden="true">
                      <TickNumber value={goalTotal} format={count} />
                    </span>
                  </p>
                  <p className="text-[13px] text-muted-foreground">
                    <span className="font-medium text-foreground tabular-nums">{share(goalTotal, visitors)}</span> ended at {goals.map((g) => g.label).join(" or ")}
                  </p>
                </>
              )}
              {drops.length > 0 && bars("Exits", drops.map((n) => ({ key: n.id, label: n.label, value: totals.get(n.id) ?? 0, whole: visitors })))}
              {endings.length > 1 && bars("Final split", endings.map((n) => ({ key: n.id, label: n.label, value: totals.get(n.id) ?? 0, whole: endTotal, goal: n.kind === "goal" })))}
            </div>
          )}
        </aside>
      </div>

      <div className="border-t border-border px-4 py-3 @md:px-5">
        <button
          type="button"
          aria-expanded={tableOpen}
          aria-controls={`${uid}-table`}
          onClick={() => setTableOpen((o) => !o)}
          className={cn("inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[9px] border border-border px-3 text-[13px] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted pointer-coarse:h-10", FOCUS)}
        >
          Paths as a table
          <svg aria-hidden="true" viewBox="0 0 16 16" className={cn("size-3.5 text-muted-foreground transition-[rotate] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", tableOpen && "rotate-180")} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
            <path d="m4 6 4 4 4-4" />
          </svg>
        </button>
        <div id={`${uid}-table`}>
          <Fold open={tableOpen}>
            <div className="max-w-full overflow-x-auto pt-3">
              <table className="w-full border-collapse text-[13px] tabular-nums">
                <caption className="sr-only">
                  Each path, {seg.label}
                </caption>
                <thead>
                  <tr className="text-left text-[12px] text-muted-foreground">
                    <th scope="col" className="py-1.5 pr-3 font-normal">
                      From
                    </th>
                    <th scope="col" className="py-1.5 pr-3 font-normal">
                      To
                    </th>
                    <th scope="col" className="py-1.5 pr-3 text-right font-normal">
                      {unit[0]!.toUpperCase() + unit.slice(1)}
                    </th>
                    <th scope="col" className="py-1.5 text-right font-normal">
                      Of the step before
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {links.map((l, i) => (
                    <tr key={i} className="border-t border-border">
                      <th scope="row" className="py-1.5 pr-3 text-left font-normal">
                        {nodeById.get(l.source)?.label ?? l.source}
                      </th>
                      <td className="py-1.5 pr-3">{nodeById.get(l.target)?.label ?? l.target}</td>
                      <td className="py-1.5 pr-3 text-right">{count(target[i] ?? 0)}</td>
                      <td className="py-1.5 text-right text-muted-foreground">{share(target[i] ?? 0, totals.get(l.source) ?? 0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Fold>
        </div>
      </div>

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announce}
      </p>
    </section>
  );
}

export default JourneyFlow;
