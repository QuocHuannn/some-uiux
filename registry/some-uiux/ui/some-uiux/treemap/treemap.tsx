"use client";
/** @registry name="treemap" type="ui" title="Treemap" description="A squarified treemap of a hierarchy: click or press Enter on a branch and its tiles grow to fill the view, with a breadcrumb and Escape to zoom back out; a new metric morphs every tile. Tiles take the hue of their top-level branch and can deepen with a second measure, with a stepped scale. Arrow keys hop between tiles, with a live region and a screen-reader table." */
// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/treemap/treemap.tsx via https://uiarc.dev/r/treemap.json (fetched 2026-12-15).

import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { AnimatedNumber } from "../animated-number";
import { SERIES_COLORS } from "../chart/chart-utils";
import { CHART_SURFACE, ChartDataTable, ChartEmpty, ChartTooltip, PLOT_FOCUS, playSpring, useWidth } from "../chart/chart-parts";
import { carry, flatten, layoutFrom, type FlatNode, type Rect, type TreemapNode } from "./treemap-utils";

export type { TreemapNode } from "./treemap-utils";

export interface TreemapProps {
  /** The root. Its label names the whole in the first breadcrumb. */
  data: TreemapNode;
  /** What the whole is, such as "Revenue". Names the chart for assistive tech and captions the table. */
  label: string;
  format?: (value: number) => string;
  /** Names the shading measure in the tooltip and scale, such as "Growth". Tiles keep their branch's hue and deepen with the measure. Leave it out to draw every tile at one depth. */
  colorLabel?: string;
  formatColor?: (value: number) => string;
  /** The range of the colour measure. Default: the range of the leaves. */
  colorDomain?: [number, number];
  /** Controlled id of the node that fills the view. */
  focus?: string;
  defaultFocus?: string;
  onFocusChange?: (id: string) => void;
  /** Height of the tiles in px. Default 420. */
  height?: number;
  /** Shown when the tree has no value. */
  empty?: ReactNode;
  className?: string;
}

type Drawn = Rect & { o: number };

/** A drill: a little overshoot so the zoom lands with weight; the first draw-in has none. */
const ZOOM = { stiffness: 190, damping: 24, rest: 0.001 };
const STEPS = 5;
const TIP_GAP = 14;
const grouped = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const percent = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1 });
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Top-level branches take the accent, green, amber and the neutral chart colour in that order (red stays free for meaning); a fifth and beyond stay neutral rather than reuse a hue. */
const HUES = [0, 2, 3, 1].map((i) => SERIES_COLORS[i]!);
const hueOf = (i: number) => (i < 0 ? HUES[0]! : (HUES[i] ?? "var(--foreground)"));

/** A squarified treemap: click a branch and its tiles grow to fill the view, with a breadcrumb back; new data morphs every tile. */
export function Treemap({ data, label, format: formatValue = (v) => grouped.format(v), colorLabel, formatColor = (v) => grouped.format(v), colorDomain, focus, defaultFocus, onFocusChange, height = 420, empty: emptyText = "No data yet", className }: TreemapProps) {
  const figure = useRef<HTMLElement>(null);
  const [stage, width] = useWidth<HTMLDivElement>();
  const tiles = useRef(new Map<string, HTMLDivElement>());

  const signature = JSON.stringify(data);
  const flat = useMemo(() => flatten(data), [signature]); // eslint-disable-line react-hooks/exhaustive-deps
  const root = flat.get(data.id)!;
  const nodes = useMemo(() => [...flat.values()].filter((n) => n.depth > 0), [flat]);
  const [ownFocus, setOwnFocus] = useState(defaultFocus ?? data.id);
  const wanted = flat.get(focus ?? ownFocus);
  const center = wanted && wanted.children.length ? wanted : root;
  const zoomTo = (id: string) => {
    if (focus === undefined) setOwnFocus(id);
    onFocusChange?.(id);
  };
  const [active, setActive] = useState<string | null>(null);
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null);

  const view = useMemo<Rect>(() => ({ x: 0, y: 0, w: width, h: height }), [width, height]);
  const target = useMemo(() => layoutFrom(flat, center.id, view), [flat, center.id, view]);
  const levelOf = (n: FlatNode) => n.depth - center.depth;

  // Shade: a few steps from light to deep, so more reads as deeper without adding a hue.
  const leaves = nodes.filter((n) => !n.children.length && n.color !== null);
  const [lo, hi] = colorDomain ?? (leaves.length ? [Math.min(...leaves.map((n) => n.color!)), Math.max(...leaves.map((n) => n.color!))] : [0, 1]);
  const colored = colorLabel !== undefined && leaves.length > 0;
  const shade = (v: number | null) => {
    if (!colored || v === null) return 34;
    const t = clamp((v - lo) / (hi - lo || 1), 0, 1);
    return Math.round(14 + (Math.round(t * (STEPS - 1)) / (STEPS - 1)) * 44);
  };
  const branchOf = useMemo(() => {
    const map = new Map<string, number>();
    root.children.forEach((id, i) => {
      const walk = (at: string) => {
        map.set(at, i);
        flat.get(at)?.children.forEach(walk);
      };
      walk(id);
    });
    return map;
  }, [flat, root]);

  // Every tile keeps its on-screen rect; a spring carries it to the new layout. Tiles entering or leaving ride the zoom of the tile they belong to.
  const drawn = useRef(new Map<string, Drawn>());
  const levels = useRef(new Map<string, number>());
  const lastFocus = useRef<{ id: string; layout: Map<string, Rect> } | null>(null);
  const paint = () => {
    for (const n of nodes) {
      const el = tiles.current.get(n.id);
      const d = drawn.current.get(n.id);
      if (!el) continue;
      if (!d || d.o < 0.01 || d.w < 0.5 || d.h < 0.5) {
        el.style.visibility = "hidden";
        el.style.pointerEvents = "none";
        continue;
      }
      el.style.visibility = "visible";
      el.style.translate = `${d.x.toFixed(2)}px ${d.y.toFixed(2)}px`;
      el.style.width = `${d.w.toFixed(2)}px`;
      el.style.height = `${d.h.toFixed(2)}px`;
      el.style.opacity = d.o.toFixed(3);
      el.style.pointerEvents = d.o > 0.6 ? "auto" : "none";
      const level = levels.current.get(n.id) ?? 0;
      el.dataset.level = String(level);
      // Room for the name (one 16px line inside the padding) and for the value under it (two lines). A top-level branch
      // prints both on its header line, so it shows its total only when the line is wide enough for a name and a total.
      const head = level === 1 && n.children.length > 0;
      el.dataset.room = d.w >= 44 && d.h >= 28 ? ((head ? d.w >= 104 : d.w >= 56 && d.h >= 44) ? "full" : "name") : "none";
    }
  };
  const paintRef = useRef(paint);
  useLayoutEffect(() => {
    paintRef.current = paint;
  });

  const shown = width > 0;
  // Before paint, so the first layout never flashes an empty stage.
  useLayoutEffect(() => {
    if (!shown) return;
    const prev = lastFocus.current;
    const isUnder = (id: string, ancestor: string) => {
      for (let at: FlatNode | undefined = flat.get(id); at; at = at.parent ? flat.get(at.parent) : undefined) if (at.id === ancestor) return true;
      return false;
    };
    const visible = (n: FlatNode) => {
      const l = n.depth - center.depth;
      return l >= 1 && l <= 2 && isUnder(n.id, center.id);
    };
    const nextVisible = new Set(nodes.filter(visible).map((n) => n.id));
    const before = new Map(drawn.current);
    const wasVisible = new Set([...before].filter(([, d]) => d.o > 0.5).map(([id]) => id));
    // The pivot: the tile that grows to fill the view, or the view that shrinks back into its tile.
    let toOld: ((r: Rect) => Rect) | null = null;
    let toNew: ((r: Rect) => Rect) | null = null;
    if (prev && prev.id !== center.id && before.size) {
      if (isUnder(center.id, prev.id)) {
        const inOld = prev.layout.get(center.id);
        if (inOld) {
          toOld = (r) => carry(r, view, inOld);
          toNew = (r) => carry(r, inOld, view);
        }
      } else if (isUnder(prev.id, center.id)) {
        const inNew = target.get(prev.id);
        if (inNew) {
          toOld = (r) => carry(r, inNew, view);
          toNew = (r) => carry(r, view, inNew);
        }
      }
    }
    const from = new Map<string, Drawn>();
    const to = new Map<string, Drawn>();
    const first = !before.size;
    for (const n of nodes) {
      const goal = target.get(n.id);
      const now = before.get(n.id);
      if (nextVisible.has(n.id) && goal) {
        to.set(n.id, { ...goal, o: 1 });
        if (wasVisible.has(n.id) && now) from.set(n.id, now);
        else if (first) from.set(n.id, { x: goal.x + goal.w / 2, y: goal.y + goal.h / 2, w: 0, h: 0, o: 0 });
        else from.set(n.id, { ...(toOld ? toOld(goal) : goal), o: 0 });
        levels.current.set(n.id, levelOf(n));
      } else if (wasVisible.has(n.id) && now) {
        from.set(n.id, now);
        to.set(n.id, { ...(toNew ? toNew(now) : now), o: 0 });
      }
    }
    for (const n of nodes) if (!from.has(n.id)) drawn.current.set(n.id, { x: 0, y: 0, w: 0, h: 0, o: 0 });
    lastFocus.current = { id: center.id, layout: target };
    // No entrance: the first layout is the final one (like Chart), so the map reads at once however late the page wakes.
    if (first) {
      for (const [id, b] of to) drawn.current.set(id, b);
      paintRef.current();
      return;
    }
    return playSpring((t) => {
      for (const [id, a] of from) {
        const b = to.get(id)!;
        drawn.current.set(id, { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), w: Math.max(0, mix(a.w, b.w, t)), h: Math.max(0, mix(a.h, b.h, t)), o: clamp(mix(a.o, b.o, t), 0, 1) });
      }
      paintRef.current();
    }, ZOOM);
  }, [shown, target]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    paintRef.current();
  });

  const activeNode = active ? (flat.get(active) ?? null) : null;
  const parentOf = (n: FlatNode) => (n.parent ? flat.get(n.parent)! : n);
  const share = (n: FlatNode, of: FlatNode) => (of.value ? n.value / of.value : 0);
  const anchorRect = activeNode ? target.get(activeNode.id) : undefined;
  const anchor = activeNode && width ? (pointer ?? (anchorRect ? { x: anchorRect.x + anchorRect.w / 2, y: anchorRect.y + Math.min(anchorRect.h / 2, 28) } : null)) : null;

  // Keyboard: arrows hop to the nearest top-level tile in that direction, Enter zooms in, Escape zooms out.
  const topTiles = center.children.map((id) => flat.get(id)!).filter((n) => n.value > 0);
  const topOf = (n: FlatNode | null) => {
    let at = n;
    while (at && at.parent && at.parent !== center.id) at = flat.get(at.parent) ?? null;
    return at && at.parent === center.id ? at : null;
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const current = topOf(activeNode);
    const dirs: Record<string, [number, number]> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
    if (e.key in dirs) {
      e.preventDefault();
      setPointer(null);
      if (!current) return setActive(topTiles[0]?.id ?? null);
      const [dx, dy] = dirs[e.key]!;
      const o = target.get(current.id)!;
      const ox = o.x + o.w / 2;
      const oy = o.y + o.h / 2;
      let best: FlatNode | null = null;
      let score = Infinity;
      for (const n of topTiles) {
        if (n.id === current.id) continue;
        const r = target.get(n.id);
        if (!r) continue;
        const vx = r.x + r.w / 2 - ox;
        const vy = r.y + r.h / 2 - oy;
        const along = vx * dx + vy * dy;
        if (along <= 1) continue;
        const s = along + Math.abs(vx * dy - vy * dx) * 1.5;
        if (s < score) {
          score = s;
          best = n;
        }
      }
      if (best) setActive(best.id);
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      setPointer(null);
      setActive((e.key === "Home" ? topTiles[0] : topTiles[topTiles.length - 1])?.id ?? null);
    } else if (e.key === "Enter" || e.key === " ") {
      if (current?.children.length) {
        e.preventDefault();
        zoomTo(current.id);
        setActive(current.children[0]!);
      }
    } else if (e.key === "Escape" || e.key === "Backspace") {
      if (center.parent) {
        e.preventDefault();
        zoomTo(center.parent);
        setActive(center.id);
      } else if (active) {
        e.preventDefault();
        setActive(null);
      }
    }
  };
  const onTileMove = (e: PointerEvent<HTMLDivElement>, id: string) => {
    if (e.pointerType !== "mouse") return;
    const rect = stage.current?.getBoundingClientRect();
    if (rect) setPointer({ x: e.clientX - rect.left, y: e.clientY - rect.top + TIP_GAP });
    setActive(id);
  };
  const onTileClick = (n: FlatNode) => {
    const top = topOf(n);
    if (top?.children.length) {
      zoomTo(top.id);
      setActive(null);
      setPointer(null);
    } else if (!activeNode || activeNode.id !== n.id) setActive(n.id);
  };

  const trail: FlatNode[] = [];
  for (let at: FlatNode | undefined = center; at; at = at.parent ? flat.get(at.parent) : undefined) trail.unshift(at);
  const empty = !root.value;
  const describe = (n: FlatNode) => `${n.path.join(", ")}, ${formatValue(n.value)}, ${percent.format(share(n, parentOf(n)))} of ${parentOf(n).label}${colored && n.color !== null ? `, ${colorLabel} ${formatColor(n.color)}` : ""}`;
  const focusTop = topOf(activeNode);

  return (
    <figure ref={figure} className={cn("relative m-0 grid min-w-0 gap-3", className)} aria-label={label}>
      <div className="flex min-w-0 items-center justify-between gap-3">
        <nav className="-ml-1 min-w-0" aria-label={`${label} path`}>
          <ol className="m-0 flex min-h-8 min-w-0 list-none flex-wrap items-center p-0">
            {trail.map((n, i) => (
              <li key={n.id} className="inline-flex min-w-0 animate-[su-fade-in_var(--su-dur)_var(--su-ease-out)] items-center motion-reduce:animate-none">
                {i > 0 && (
                  <span aria-hidden="true" className="px-1 text-[13px] text-muted-foreground/60">
                    /
                  </span>
                )}
                {i < trail.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      zoomTo(n.id);
                      setActive(null);
                    }}
                    className="min-h-8 cursor-pointer truncate rounded-[10px] px-1.5 text-[13px] text-muted-foreground transition-[color,background-color,scale] duration-(--su-dur-fast) ease-(--su-ease-out) active:scale-[.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/70 motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
                  >
                    {n.label}
                  </button>
                ) : (
                  <span aria-current="location" className="truncate px-1 text-[13px] font-medium">
                    {n.label}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </nav>
        {!empty && (
          <p className="m-0 flex-none text-[13px] font-medium tabular-nums">
            <AnimatedNumber value={center.value} format={formatValue} />
          </p>
        )}
      </div>
      {empty ? (
        <ChartEmpty label={label} height={Math.min(height, 200)}>
          {emptyText}
        </ChartEmpty>
      ) : (
        <div
          ref={stage}
          role="group"
          tabIndex={0}
          aria-roledescription="treemap"
          aria-label={`${label}, ${center.label}. Arrow keys move between tiles, Enter zooms in, Escape zooms out.`}
          className={cn("relative min-w-0 select-none overflow-hidden rounded-xl", PLOT_FOCUS)}
          style={{ height }}
          onKeyDown={onKeyDown}
          onBlur={() => setActive(null)}
          onPointerLeave={() => {
            setActive(null);
            setPointer(null);
          }}
        >
          {nodes.map((n) => {
            const top = topOf(n);
            const hue = hueOf(branchOf.get(n.id) ?? -1);
            const branch = n.children.length > 0;
            const lineage = focusTop?.id === n.id && active !== n.id;
            const dim = focusTop !== null && top !== null && focusTop.id !== top.id;
            return (
              <div
                key={n.id}
                ref={(el) => {
                  if (el) tiles.current.set(n.id, el);
                  else tiles.current.delete(n.id);
                }}
                aria-hidden="true"
                data-branch={branch || undefined}
                data-tile={n.id}
                className={cn(
                  "group/tile invisible absolute left-0 top-0 flex cursor-pointer flex-col gap-px overflow-hidden rounded-md bg-(--su-fill) px-2 py-1.5 text-foreground [transition:background-color_360ms_var(--su-ease-out),filter_120ms_var(--su-ease-out),box-shadow_120ms_var(--su-ease-out)] [will-change:translate,width,height] motion-reduce:[transition:none]",
                  "data-[level='2']:px-[7px] data-[level='2']:py-[5px]",
                  branch && "data-[level='1']:cursor-zoom-in data-[level='1']:bg-(--su-head) data-[level='1']:flex-row data-[level='1']:items-baseline data-[level='1']:justify-between data-[level='1']:gap-2 data-[level='1']:rounded-lg data-[level='1']:px-2 data-[level='1']:py-[3px]",
                  dim && "[filter:opacity(.5)]",
                )}
                style={{
                  // A branch on the top level is a header panel; deeper branches and leaves take the shaded fill.
                  ["--su-fill" as string]: `color-mix(in oklab, ${hue} ${shade(n.color)}%, ${CHART_SURFACE})`,
                  ["--su-head" as string]: `color-mix(in oklab, ${hue} 9%, ${CHART_SURFACE})`,
                  boxShadow: active === n.id ? "inset 0 0 0 2px var(--foreground)" : lineage ? `inset 0 0 0 1px color-mix(in oklab, ${hue} 70%, transparent)` : undefined,
                  zIndex: n.depth,
                }}
                onPointerMove={(e) => {
                  e.stopPropagation();
                  onTileMove(e, n.id);
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  onTileClick(n);
                }}
              >
                {/* A top-level branch prints name and total on one header line: there the name truncates so the total always shows whole. */}
                <span
                  className={cn(
                    "truncate text-[11.5px] leading-4 font-medium opacity-0 transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) group-data-[room=full]/tile:opacity-100 group-data-[room=name]/tile:opacity-100",
                    branch ? "min-w-0 shrink-0 group-data-[level='1']/tile:shrink" : "shrink-0",
                  )}
                >
                  {n.label}
                </span>
                <span
                  className={cn(
                    "shrink-0 truncate text-[11.5px] leading-4 tabular-nums opacity-0 transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) group-data-[room=full]/tile:opacity-75",
                    branch && "flex-none group-data-[level='1']/tile:group-data-[room=full]/tile:opacity-65 group-data-[level='1']/tile:group-data-[room=name]/tile:hidden",
                  )}
                >
                  {formatValue(n.value)}
                </span>
              </div>
            );
          })}
          <ChartTooltip anchor={anchor} bounds={{ width, height }} gap={TIP_GAP} instant={pointer === null} className="min-w-40">
            {activeNode && (
              <>
                <div className="truncate text-[11.5px] text-muted-foreground">{activeNode.path.slice(0, -1).join(" / ") || root.label}</div>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 truncate">{activeNode.label}</span>
                  <span className="flex-none font-medium tabular-nums">{formatValue(activeNode.value)}</span>
                </div>
                <div className="text-[11.5px] text-muted-foreground tabular-nums">
                  {percent.format(share(activeNode, parentOf(activeNode)))} of {parentOf(activeNode).label}
                </div>
                {colored && activeNode.color !== null && (
                  <div className="text-[11.5px] text-muted-foreground tabular-nums">
                    {colorLabel} {formatColor(activeNode.color)}
                  </div>
                )}
              </>
            )}
          </ChartTooltip>
        </div>
      )}
      {colored && !empty && (
        <div className="flex min-w-0 flex-wrap items-center gap-2 text-[11.5px] text-muted-foreground tabular-nums" aria-hidden="true">
          <span className="mr-1 text-foreground/70">{colorLabel}</span>
          <span>{formatColor(lo)}</span>
          <span className="inline-flex gap-0.5">
            {Array.from({ length: STEPS }, (_, i) => (
              <span key={i} className="h-2.5 w-[18px] rounded-[3px]" style={{ background: `color-mix(in oklab, ${center.depth === 0 ? "var(--foreground)" : hueOf(branchOf.get(center.id) ?? -1)} ${Math.round(14 + (i / (STEPS - 1)) * 44)}%, ${CHART_SURFACE})` }} />
            ))}
          </span>
          <span>{formatColor(hi)}</span>
        </div>
      )}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {activeNode ? describe(activeNode) : `${center.label}, ${formatValue(center.value)}`}
      </p>
      {!empty && (
        <ChartDataTable
          caption={label}
          head={["Path", "Value", "Share of parent", ...(colored ? [colorLabel!] : [])]}
          rows={nodes.map((n) => ({ key: n.id, cells: [n.path.join(" / "), formatValue(n.value), percent.format(share(n, parentOf(n))), ...(colored ? [n.color === null ? "" : formatColor(n.color)] : [])] }))}
        />
      )}
    </figure>
  );
}

export default Treemap;
