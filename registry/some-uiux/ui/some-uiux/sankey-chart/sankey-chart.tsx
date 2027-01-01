"use client";
/** @registry name="sankey-chart" type="ui" title="Sankey Chart" description="Flows between stages as ribbons whose width is the amount: nodes in columns by longest path, ordered so ribbons cross less, a label and value beside each node, hover or arrow keys on a node to trace every path through it (or fill each ribbon with the portion of it that went through that node), a tooltip with its inflows and outflows, new data that morphs every node and ribbon, optional drifting particles with a Flow toggle, and every flow in a screen-reader table." */
/* Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/diagrammatic/src/react/charts/sankey.tsx @ec26e44, with the column layout and path tracing of klar-run/klar (MIT, © 2026 The Klar authors) src/components/charts/tech/Sankey.tsx @dff08d8. */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { flushSync } from "react-dom";
import { cn, focusRing, layoutScale, onPaper } from "@/lib/some-uiux/utils";

export interface SankeyNode {
  id: string;
  /** Shown beside the node, in the tooltip and the table. Default: the id. */
  label?: string;
  /** Any CSS colour for the node and the ribbons that leave it. Default: the chart palette, inherited downstream. */
  color?: string;
  /** Pin the node to a column (0 = first). Default: its longest path from a source. */
  column?: number;
}

export interface SankeyLink {
  source: string;
  target: string;
  /** The amount that flows. Links with 0 or less are skipped. */
  value: number;
}

export interface SankeyChartProps {
  nodes: SankeyNode[];
  links: SankeyLink[];
  /** Names the chart for assistive tech and captions its table: "Tokens by team, model and outcome, last 30 days". */
  label: string;
  /** A value as text beside the nodes, in the tooltip and the table. Default: compact numbers (1.2M). */
  format?: (n: number) => string;
  /** Height of the drawing in px. Default 320. */
  height?: number;
  /** Width of a node bar in px. Default 10. */
  nodeWidth?: number;
  /** Least space between two nodes of a column in px. Default 12. */
  nodePadding?: number;
  /** "justify" puts every end node in the last column; "left" keeps each node right after its sources. Default "justify". */
  align?: "justify" | "left";
  /** A ribbon takes the colour of its source or of its target. Default "source". */
  linkColor?: "source" | "target";
  /** A heading over each column: ["Team", "Model", "Outcome"]. */
  columns?: string[];
  /** Shown when there is no flow. Default "No data". */
  empty?: string;
  /** Fine dots drifting along every ribbon at one speed, with a Flow toggle under the plot to stop them. Never with reduced motion. Default false. */
  particles?: boolean;
  /**
   * What hovering or focusing a node shows. "paths" keeps every ribbon upstream and downstream of it. "share" pours into
   * every ribbon the part of its flow that passes through the node, assuming each node mixes what reaches it (right for
   * aggregates, not for tracking individuals). Default "paths".
   */
  trace?: "paths" | "share";
  className?: string;
}

/** Categorical order for sankey nodes: the accent, then the meaning colours, then the neutral. */
const PALETTE = [
  "var(--chart-1, oklch(0.585 0.2 277))",
  "var(--chart-3, oklch(0.66 0.14 160))",
  "var(--chart-4, oklch(0.74 0.15 75))",
  "var(--chart-5, oklch(0.62 0.19 20))",
  "var(--chart-2, oklch(0.62 0 0))",
];
const compactFormat = (n: number) => new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
const pctText = (n: number) => `${n >= 0.1 || n === 0 ? Math.round(n * 100) : (n * 100).toFixed(1)}%`;
const HEAD = 22;
const LABEL_GAP = 6;
const FONT = 12;
const TIP =
  "pointer-events-none absolute left-0 top-0 z-20 w-max min-w-44 max-w-72 rounded-xl border border-border bg-popover px-3 py-2 text-[12.5px] text-popover-foreground shadow-md transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none";

/** Text width in px for a CSS font, on one shared canvas made on first use; null before there is a document. */
let measureCanvas: CanvasRenderingContext2D | null = null;
function textWidth(text: string, cssFont: string): number | null {
  if (typeof document === "undefined") return null;
  measureCanvas ??= document.createElement("canvas").getContext("2d");
  if (!measureCanvas) return null;
  measureCanvas.font = cssFont;
  return measureCanvas.measureText(text).width;
}

interface LaidNode {
  i: number;
  id: string;
  label: string;
  color: string;
  col: number;
  value: number;
  inflow: number;
  outflow: number;
  y0: number;
  y1: number;
  ins: LaidLink[];
  outs: LaidLink[];
}
interface LaidLink {
  i: number;
  s: LaidNode;
  t: LaidNode;
  value: number;
  w: number;
  sy: number;
  ty: number;
}

/**
 * Columns by longest path from a source (end nodes pushed to the last column with "justify"), one vertical scale shared by
 * every column, then a few sweeps that move each node towards the weighted centre of its neighbours (fewer crossings), and
 * links stacked on each node edge in the order of their far end. Pixel units, top = 0.
 */
export function sankeyLayout(nodesIn: SankeyNode[], linksIn: SankeyLink[], opts: { height: number; padding: number; align: "justify" | "left" }) {
  const nodes: LaidNode[] = nodesIn.map((n, i) => ({ i, id: n.id, label: n.label ?? n.id, color: n.color ?? "", col: n.column ?? -1, value: 0, inflow: 0, outflow: 0, y0: 0, y1: 0, ins: [], outs: [] }));
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const links: LaidLink[] = [];
  linksIn.forEach((l) => {
    const s = byId.get(l.source);
    const t = byId.get(l.target);
    if (!s || !t || s === t || !(l.value > 0)) return;
    const k: LaidLink = { i: links.length, s, t, value: l.value, w: 0, sy: 0, ty: 0 };
    links.push(k);
    s.outs.push(k);
    t.ins.push(k);
    s.outflow += l.value;
    t.inflow += l.value;
  });
  const used = nodes.filter((n) => n.ins.length || n.outs.length);
  for (const n of used) n.value = Math.max(n.inflow, n.outflow);

  // Longest path from a source; a cycle is cut where it closes.
  const depth = new Map<LaidNode, number>();
  const visiting = new Set<LaidNode>();
  const depthOf = (n: LaidNode): number => {
    const known = depth.get(n);
    if (known !== undefined) return known;
    if (visiting.has(n)) return 0;
    visiting.add(n);
    const d = n.ins.length ? Math.max(...n.ins.map((l) => depthOf(l.s) + 1)) : 0;
    visiting.delete(n);
    depth.set(n, d);
    return d;
  };
  const pinned = new Set(nodesIn.filter((n) => n.column !== undefined).map((n) => n.id));
  for (const n of used) if (n.col < 0) n.col = depthOf(n);
  const last = Math.max(0, ...used.map((n) => n.col));
  if (opts.align === "justify") for (const n of used) if (!n.outs.length && n.ins.length && !pinned.has(n.id)) n.col = last;
  const cols: LaidNode[][] = Array.from({ length: last + 1 }, () => []);
  for (const n of used) cols[n.col]!.push(n);

  // Colours: given, else a source takes the next palette colour and a downstream node the colour of its largest inflow.
  let next = 0;
  for (const col of cols)
    for (const n of col) {
      if (n.color) continue;
      const main = [...n.ins].sort((a, b) => b.value - a.value)[0];
      n.color = main?.s.color || PALETTE[next++ % PALETTE.length]!;
    }

  const filled = cols.filter((c) => c.length);
  const ky = filled.length ? Math.min(...filled.map((c) => Math.max(0, opts.height - (c.length - 1) * opts.padding) / (c.reduce((a, n) => a + n.value, 0) || 1))) : 0;
  for (const l of links) l.w = l.value * ky;

  for (const c of cols) {
    c.sort((a, b) => b.value - a.value);
    let y = 0;
    for (const n of c) {
      n.y0 = y;
      n.y1 = y + n.value * ky;
      y = n.y1 + opts.padding;
    }
    const spare = opts.height - (y - opts.padding);
    for (const n of c) {
      n.y0 += spare / 2;
      n.y1 += spare / 2;
    }
  }

  /** Push overlapping nodes of a column apart and back inside the height. */
  const settle = (c: LaidNode[]) => {
    c.sort((a, b) => a.y0 - b.y0);
    let y = 0;
    for (const n of c) {
      const dy = y - n.y0;
      if (dy > 0) {
        n.y0 += dy;
        n.y1 += dy;
      }
      y = n.y1 + opts.padding;
    }
    let over = y - opts.padding - opts.height;
    for (let i = c.length - 1; i >= 0 && over > 0; i--) {
      const n = c[i]!;
      n.y0 -= over;
      n.y1 -= over;
      over = i > 0 ? c[i - 1]!.y1 + opts.padding - n.y0 : 0;
    }
  };
  const mid = (n: LaidNode) => (n.y0 + n.y1) / 2;
  const pull = (n: LaidNode, side: LaidLink[], other: (l: LaidLink) => LaidNode, k: number) => {
    const w = side.reduce((a, l) => a + l.value, 0);
    if (!w) return;
    const dy = (side.reduce((a, l) => a + mid(other(l)) * l.value, 0) / w - mid(n)) * k;
    n.y0 += dy;
    n.y1 += dy;
  };
  for (let it = 0, k = 1; it < 6; it++, k *= 0.85) {
    for (let c = 1; c < cols.length; c++) {
      for (const n of cols[c]!) pull(n, n.ins, (l) => l.s, k);
      settle(cols[c]!);
    }
    for (let c = cols.length - 2; c >= 0; c--) {
      for (const n of cols[c]!) pull(n, n.outs, (l) => l.t, k);
      settle(cols[c]!);
    }
  }

  for (const n of used) {
    n.outs.sort((a, b) => a.t.y0 - b.t.y0);
    n.ins.sort((a, b) => a.s.y0 - b.s.y0);
    let y = n.y0;
    for (const l of n.outs) {
      l.sy = y;
      y += l.w;
    }
    y = n.y0;
    for (const l of n.ins) {
      l.ty = y;
      y += l.w;
    }
  }
  for (const c of cols) c.sort((a, b) => a.y0 - b.y0);
  return { nodes: used, links, cols };
}

/** Every link and node on a path through `n`: everything upstream and everything downstream of it. */
function tracePaths(n: LaidNode) {
  const links = new Set<number>();
  const nodes = new Set<string>([n.id]);
  const walk = (m: LaidNode, dir: "ins" | "outs") => {
    for (const l of m[dir]) {
      if (links.has(l.i)) continue;
      links.add(l.i);
      const far = dir === "ins" ? l.s : l.t;
      nodes.add(far.id);
      walk(far, dir);
    }
  };
  walk(n, "ins");
  walk(n, "outs");
  return { links, nodes };
}

type Active = { kind: "node"; id: string } | { kind: "link"; i: number };
const keyOf = (a: Active | null) => (a === null ? "" : a.kind === "node" ? `n:${a.id}` : `l:${a.i}`);

/** Every node and ribbon end where it is drawn, keyed by node id and by "source>target". */
interface Geo {
  nodes: Map<string, { x: number; y0: number; y1: number }>;
  links: Map<string, { sx: number; tx: number; sy: number; ty: number; w: number }>;
}
const linkKey = (l: LaidLink) => `${l.s.id}>${l.t.id}`;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** The geometry `t` of the way from `from` to `to`. A node that is new grows from its centre, a new ribbon from zero width. */
function mixGeo(from: Geo | null, to: Geo, t: number): Geo {
  if (!from || t >= 1) return to;
  const nodes: Geo["nodes"] = new Map();
  for (const [id, b] of to.nodes) {
    const m = (b.y0 + b.y1) / 2;
    const a = from.nodes.get(id) ?? { x: b.x, y0: m, y1: m };
    nodes.set(id, { x: lerp(a.x, b.x, t), y0: lerp(a.y0, b.y0, t), y1: lerp(a.y1, b.y1, t) });
  }
  const links: Geo["links"] = new Map();
  for (const [k, b] of to.links) {
    const a = from.links.get(k) ?? { ...b, w: 0 };
    links.set(k, { sx: lerp(a.sx, b.sx, t), tx: lerp(a.tx, b.tx, t), sy: lerp(a.sy, b.sy, t), ty: lerp(a.ty, b.ty, t), w: lerp(a.w, b.w, t) });
  }
  return { nodes, links };
}

/** True when two geometries draw the same picture (to a tenth of a pixel). */
function sameGeo(a: Geo, b: Geo): boolean {
  if (a.nodes.size !== b.nodes.size || a.links.size !== b.links.size) return false;
  const near = (x: number, y: number) => Math.abs(x - y) < 0.1;
  for (const [id, n] of b.nodes) {
    const m = a.nodes.get(id);
    if (!m || !near(m.x, n.x) || !near(m.y0, n.y0) || !near(m.y1, n.y1)) return false;
  }
  for (const [k, l] of b.links) {
    const m = a.links.get(k);
    if (!m || !near(m.sx, l.sx) || !near(m.tx, l.tx) || !near(m.sy, l.sy) || !near(m.ty, l.ty) || !near(m.w, l.w)) return false;
  }
  return true;
}

const REDUCED = "(prefers-reduced-motion: reduce)";
const subscribeReduced = (onChange: () => void) => {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const mq = window.matchMedia(REDUCED);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
};
const readReduced = () => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia(REDUCED).matches;

/** Eased progress 0 to 1 over `ms` on animation frames (a strong ease-out, no overshoot). Reduced motion lands at once. Returns a stop function. */
function tween(ms: number, onUpdate: (t: number) => void): () => void {
  if (readReduced()) {
    onUpdate(1);
    return () => {};
  }
  let raf = 0;
  const t0 = performance.now();
  const step = (now: number) => {
    const x = Math.min(1, (now - t0) / ms);
    onUpdate(1 - (1 - x) ** 3);
    if (x < 1) raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  return () => cancelAnimationFrame(raf);
}

/**
 * The share of every ribbon that passes through the traced node or ribbon, assuming each node mixes what reaches it:
 * downstream, a node passes on the traced part of its inflow in proportion; upstream, the same for its outflow.
 */
function traceShares(cols: LaidNode[][], focus: { node?: LaidNode; link?: LaidLink }): Map<number, number> {
  const share = new Map<number, number>();
  const into = new Map<string, number>();
  const outOf = new Map<string, number>();
  const bump = (m: Map<string, number>, k: string, v: number) => m.set(k, (m.get(k) ?? 0) + v);
  if (focus.link) {
    share.set(focus.link.i, 1);
    bump(into, focus.link.t.id, focus.link.value);
    bump(outOf, focus.link.s.id, focus.link.value);
  }
  for (const col of cols)
    for (const n of col) {
      const f = n === focus.node ? 1 : Math.min(1, (into.get(n.id) ?? 0) / (n.inflow || 1));
      if (f <= 0) continue;
      for (const l of n.outs) {
        share.set(l.i, Math.max(share.get(l.i) ?? 0, f));
        bump(into, l.t.id, l.value * f);
      }
    }
  for (let c = cols.length - 1; c >= 0; c--)
    for (const n of cols[c]!) {
      const g = n === focus.node ? 1 : Math.min(1, (outOf.get(n.id) ?? 0) / (n.outflow || 1));
      if (g <= 0) continue;
      for (const l of n.ins) {
        share.set(l.i, Math.max(share.get(l.i) ?? 0, g));
        bump(outOf, l.s.id, l.value * g);
      }
    }
  return share;
}

/** A sankey diagram. One tab stop: arrow keys walk the nodes (Left and Right between columns, Up and Down within one). */
export function SankeyChart({
  nodes: nodesIn,
  links: linksIn,
  label,
  format = compactFormat,
  height = 320,
  nodeWidth = 10,
  nodePadding = 12,
  align = "justify",
  linkColor = "source",
  columns,
  empty = "No data",
  particles = false,
  trace = "paths",
  className,
}: SankeyChartProps) {
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [font, setFont] = useState("");
  const [hover, setHover] = useState<Active | null>(null);
  const [keyed, setKeyed] = useState<string | null>(null);
  const [hidden, setHidden] = useState(false);
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  const layout = useMemo(() => sankeyLayout(nodesIn, linksIn, { height, padding: nodePadding, align }), [nodesIn, linksIn, height, nodePadding, align]);
  const { nodes, links, cols } = layout;
  const hasFlow = links.length > 0;
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const read = () => setWidth(el.clientWidth);
    read();
    setFont(getComputedStyle(el).fontFamily);
    const ro = new ResizeObserver(read);
    ro.observe(el);
    const offPaper = onPaper(() => flushSync(read));
    return () => {
      ro.disconnect();
      offPaper();
    };
  }, [hasFlow]); // The empty state has no figure: measure again when the chart comes back.

  /** Text width in px at the label size, measured with the page font (falls back to an average glyph width before mount). */
  const measure = (text: string, weight = 400) => (font ? textWidth(text, `${weight} ${FONT}px ${font}`) : null) ?? text.length * FONT * 0.56;
  const fit = (text: string, max: number, weight = 400) => {
    if (max <= 12) return "";
    if (measure(text, weight) <= max) return text;
    let lo = 0;
    let hi = text.length;
    while (lo < hi) {
      const m = (lo + hi + 1) >> 1;
      if (measure(`${text.slice(0, m).trimEnd()}…`, weight) <= max) lo = m;
      else hi = m - 1;
    }
    return lo > 0 ? `${text.slice(0, lo).trimEnd()}…` : "";
  };

  const top = columns?.length ? HEAD : 0;
  const lastCol = Math.max(0, cols.length - 1);
  const step = lastCol ? (width - nodeWidth) / lastCol : 0;
  const xOf = (col: number) => (lastCol ? col * step : 0);
  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const reduced = useSyncExternalStore(subscribeReduced, readReduced, () => false);

  // New data morphs from what is drawn: the geometry at the moment the layout changed eases to the new one, while the
  // end of the morph always follows the current width, so a resize never animates.
  const geoOf = (lay: typeof layout): Geo => {
    const g: Geo = { nodes: new Map(), links: new Map() };
    for (const n of lay.nodes) g.nodes.set(n.id, { x: xOf(n.col), y0: n.y0, y1: n.y1 });
    for (const l of lay.links) g.links.set(linkKey(l), { sx: xOf(l.s.col) + nodeWidth, tx: xOf(l.t.col), sy: l.sy, ty: l.ty, w: l.w });
    return g;
  };
  const target = useMemo(() => geoOf(layout), [layout, width, nodeWidth]); // eslint-disable-line react-hooks/exhaustive-deps
  // The geometry on screen when the layout changed: the old layout at today's width, part way through any morph.
  const [morph, setMorph] = useState(() => ({ layout, from: null as Geo | null, t: 1 }));
  if (morph.layout !== layout) {
    // New arrays with the same flows (an inline prop on every parent render) land at once instead of tweening in place.
    const before = width ? mixGeo(morph.from, geoOf(morph.layout), morph.t) : null;
    setMorph({ layout, from: before, t: before && !sameGeo(before, target) ? 0 : 1 });
  }
  useEffect(() => {
    if (morph.t >= 1) return;
    return tween(460, (t) => setMorph((m) => (m.layout === layout ? { ...m, t } : m)));
  }, [morph.layout]); // eslint-disable-line react-hooks/exhaustive-deps
  const geo = morph.layout === layout ? mixGeo(morph.from, target, morph.t) : target;

  const active = hidden ? null : hover ?? (keyed ? ({ kind: "node", id: keyed } as Active) : null);
  const activeNode = active?.kind === "node" ? byId.get(active.id) : undefined;
  const activeLink = active?.kind === "link" ? links[active.i] : undefined;
  const lit = useMemo(() => {
    if (activeNode) return tracePaths(activeNode);
    if (activeLink) return { links: new Set([activeLink.i]), nodes: new Set([activeLink.s.id, activeLink.t.id]) };
    return null;
  }, [activeNode, activeLink]);

  // Share tracing: the traced share pours into each ribbon, and drains back out (with the last trace held) when it ends.
  const shareMode = trace === "share";
  const activeKey = shareMode ? keyOf(active) : "";
  const [poured, setPoured] = useState({ key: "", t: 0 });
  useEffect(() => {
    if (!shareMode) return;
    if (activeKey) return tween(320, (t) => setPoured({ key: activeKey, t }));
    return tween(220, (x) => setPoured((p) => ({ key: p.key, t: Math.min(p.t, 1 - x) })));
  }, [activeKey, shareMode]);
  const shares = useMemo(() => {
    if (!shareMode || !poured.key) return null;
    const node = poured.key.startsWith("n:") ? byId.get(poured.key.slice(2)) : undefined;
    const link = poured.key.startsWith("l:") ? links[Number(poured.key.slice(2))] : undefined;
    return node || link ? traceShares(cols, { node, link }) : null;
  }, [shareMode, poured.key, byId, links, cols]);
  const tracing = shareMode && (activeKey !== "" || poured.t > 0.02);

  // The tooltip keeps its last content while it fades out.
  const [tip, setTip] = useState<Active | null>(null);
  if (active && keyOf(active) !== keyOf(tip)) setTip(active);
  const tipNode = tip?.kind === "node" ? byId.get(tip.id) : undefined;
  const tipLink = tip?.kind === "link" ? links[tip.i] : undefined;

  // Anchor: beside a node (keyboard or pointer), or at the pointer over a ribbon.
  const anchor = useMemo(() => {
    if (activeNode) {
      const x = xOf(activeNode.col);
      return { x: activeNode.col === lastCol && lastCol > 0 ? x : x + nodeWidth, y: top + activeNode.y0, h: activeNode.y1 - activeNode.y0, side: activeNode.col === lastCol && lastCol > 0 ? "left" : "right" } as const;
    }
    if (activeLink && at) return { x: at.x, y: at.y, h: 0, side: "center" } as const;
    return null;
  }, [activeNode, activeLink, at, width, top]); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    const el = root.current;
    const t = tipRef.current;
    if (!anchor || !el || !t) return;
    const w = t.offsetWidth;
    const h = t.offsetHeight;
    const gap = 8;
    let x: number;
    let y: number;
    if (anchor.side === "center") {
      x = anchor.x - w / 2;
      y = anchor.y - h - 12;
      if (el.getBoundingClientRect().top + y < 0) y = anchor.y + 16;
    } else {
      // Beside the node, on the side with room; centred on it vertically.
      const roomRight = el.clientWidth - anchor.x - gap;
      x = anchor.side === "right" && roomRight >= w ? anchor.x + gap : anchor.side === "left" && anchor.x - gap - w >= 0 ? anchor.x - gap - w : roomRight >= w ? anchor.x + gap : anchor.x - gap - w;
      y = Math.max(0, Math.min(el.clientHeight - h, anchor.y + anchor.h / 2 - h / 2));
    }
    x = Math.max(0, Math.min(el.clientWidth - w, x));
    setPos((p) => (p && p.x === x && p.y === y ? p : { x, y }));
  }, [anchor, tip]);

  const ribbon = (l: LaidLink, part = 1) => {
    const g = geo.links.get(linkKey(l));
    if (!g) return "";
    const { sx, tx } = g;
    const mx = (sx + tx) / 2;
    const a = g.sy + top;
    const b = g.ty + top;
    const w = part < 1 ? g.w * part : Math.max(1, g.w);
    return `M${sx},${a}C${mx},${a} ${mx},${b} ${tx},${b}L${tx},${b + w}C${mx},${b + w} ${mx},${a + w} ${sx},${a + w}Z`;
  };

  /**
   * Labels: beside the node, inside the gap towards the next column (the last column's go to its left, so the last gap is
   * shared half and half). One line "name value" when it fits; two lines when the node is tall enough; else the name is
   * cut with an ellipsis. A label that would collide with a bigger neighbour's is left out (tooltip and table keep it).
   */
  const labels = useMemo(() => {
    const out = new Map<string, { name: string; value: string; two: boolean; x: number; anchor: "start" | "end" }>();
    if (!width) return out;
    const gap = lastCol ? step - nodeWidth - LABEL_GAP * 2 : width - nodeWidth - LABEL_GAP;
    const shared = lastCol > 0 && cols[lastCol - 1]!.length > 0 && cols[lastCol]!.length > 0;
    for (const col of cols) {
      const taken: { y0: number; y1: number }[] = [];
      for (const n of [...col].sort((a, b) => b.value - a.value)) {
        const end = n.col === lastCol && lastCol > 0;
        const room = shared && (end || n.col === lastCol - 1) ? gap / 2 - 2 : gap;
        const value = format(n.value);
        const h = n.y1 - n.y0;
        const one = measure(`${n.label} ${value}`) <= room;
        const two = !one && h >= 30;
        const half = two ? 15 : 8;
        const y = (n.y0 + n.y1) / 2;
        if (taken.some((t) => y - half < t.y1 + 2 && y + half > t.y0 - 2)) continue;
        taken.push({ y0: y - half, y1: y + half });
        const name = one ? n.label : two ? fit(n.label, room) : fit(n.label, room - measure(` ${value}`, 500));
        out.set(n.id, { name, value: name || two ? value : fit(value, room, 500), two, x: end ? xOf(n.col) - LABEL_GAP : xOf(n.col) + nodeWidth + LABEL_GAP, anchor: end ? "end" : "start" });
      }
    }
    return out;
  }, [cols, width, step, font, format]); // eslint-disable-line react-hooks/exhaustive-deps

  const total = useMemo(() => cols[0]?.reduce((a, n) => a + n.value, 0) ?? 0, [cols]);
  const biggest = useMemo(() => [...links].sort((a, b) => b.value - a.value)[0], [links]);
  const summary = links.length
    ? `${nodes.length} nodes in ${cols.length} columns, ${links.length} flows, ${format(total)} in total.${biggest ? ` Largest flow: ${biggest.s.label} to ${biggest.t.label}, ${format(biggest.value)}.` : ""}`
    : "";

  const moveKey = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.key === "Escape") {
      if (active) {
        e.preventDefault();
        setHidden(true);
      }
      return;
    }
    const cur = keyed ? byId.get(keyed) : undefined;
    let next: LaidNode | undefined;
    if (!cur) {
      if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) return;
      next = e.key === "End" ? cols[lastCol]?.[cols[lastCol]!.length - 1] : cols[0]?.[0];
    } else {
      const col = cols[cur.col]!;
      const i = col.indexOf(cur);
      if (e.key === "ArrowDown") next = col[Math.min(col.length - 1, i + 1)];
      else if (e.key === "ArrowUp") next = col[Math.max(0, i - 1)];
      else if (e.key === "Home") next = cols[0]?.[0];
      else if (e.key === "End") next = cols[lastCol]?.[cols[lastCol]!.length - 1];
      else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        const dir = e.key === "ArrowRight" ? 1 : -1;
        let c = cur.col + dir;
        while (c >= 0 && c <= lastCol && !cols[c]!.length) c += dir;
        const target = cols[c];
        if (target?.length) {
          const y = (cur.y0 + cur.y1) / 2;
          next = target.reduce((best, n) => (Math.abs((n.y0 + n.y1) / 2 - y) < Math.abs((best.y0 + best.y1) / 2 - y) ? n : best), target[0]!);
        } else next = cur;
      } else return;
    }
    e.preventDefault();
    setHover(null);
    setHidden(false);
    if (next) setKeyed(next.id);
  };

  const fromPointer = (e: ReactPointerEvent<SVGElement>, a: Active) => {
    const el = root.current;
    if (!el) return;
    const R = el.getBoundingClientRect();
    const s = layoutScale(el);
    setAt({ x: (e.clientX - R.left) / s.x, y: (e.clientY - R.top) / s.y });
    setHidden(false);
    setHover(a);
  };

  // Particles: one canvas over the ribbons, dots at one speed along each ribbon (more on bigger flows, at most 34), in
  // the ribbon's colour; they fade on ribbons a trace leaves out. Paused off screen and in hidden tabs.
  const flowCanvas = useRef<HTMLCanvasElement>(null);
  const [flowOn, setFlowOn] = useState(true);
  const geoRef = useRef(geo);
  const keepRef = useRef<Set<number> | null>(null);
  useLayoutEffect(() => {
    geoRef.current = geo;
    keepRef.current = tracing ? (shares ? new Set(shares.keys()) : null) : (lit?.links ?? null);
  });
  const runFlow = particles && flowOn && !reduced && width > 0 && links.length > 0;
  useEffect(() => {
    const el = flowCanvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx || !runFlow) return;
    const probe = document.createElement("span");
    probe.style.display = "none";
    el.after(probe);
    const colors = new Map<string, string>();
    const resolve = (c: string) => {
      let v = colors.get(c);
      if (!v) {
        probe.style.color = c;
        v = getComputedStyle(probe).color;
        colors.set(c, v);
      }
      return v;
    };
    const most = Math.max(...links.map((l) => l.value));
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const dots = links.flatMap((l) => Array.from({ length: Math.max(2, Math.min(34, Math.round((l.value / most) * 34))) }, () => ({ l, u: rnd(), o: 0.12 + rnd() * 0.76, v: 0.8 + rnd() * 0.4 })));
    const H = height + top;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    el.width = Math.round(width * dpr);
    el.height = Math.round(H * dpr);
    const bez = (p0: number, p1: number, p2: number, p3: number, u: number) => (1 - u) ** 3 * p0 + 3 * (1 - u) ** 2 * u * p1 + 3 * (1 - u) * u * u * p2 + u ** 3 * p3;
    let raf = 0;
    let last = 0;
    let inView = true;
    let colorsAt = 0;
    const frame = (now: number) => {
      const dt = last ? Math.min(64, now - last) : 16;
      last = now;
      // Colours are read again a few times a second, so a theme switch reaches the particles too.
      if (now - colorsAt > 500) {
        colors.clear();
        colorsAt = now;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, H);
      const keep = keepRef.current;
      for (const d of dots) {
        const g = geoRef.current.links.get(linkKey(d.l));
        if (!g || g.w < 0.5) continue;
        d.u = (d.u + ((dt / 1000) * 56 * d.v) / Math.max(1, g.tx - g.sx)) % 1;
        const mx = (g.sx + g.tx) / 2;
        const x = bez(g.sx, mx, mx, g.tx, d.u);
        const y = bez(g.sy, g.sy, g.ty, g.ty, d.u) + top + d.o * g.w;
        ctx.globalAlpha = keep ? (keep.has(d.l.i) ? 0.75 : 0.1) : 0.5;
        ctx.fillStyle = resolve(linkColor === "target" ? d.l.t.color : d.l.s.color);
        ctx.beginPath();
        ctx.arc(x, y, 1.25, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    };
    const sync = () => {
      const on = inView && !document.hidden;
      if (on && !raf) {
        last = 0;
        raf = requestAnimationFrame(frame);
      } else if (!on && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };
    const io = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver((e) => ((inView = e[e.length - 1]?.isIntersecting ?? true), sync())) : null;
    io?.observe(el);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      cancelAnimationFrame(raf);
      io?.disconnect();
      document.removeEventListener("visibilitychange", sync);
      probe.remove();
      ctx.clearRect(0, 0, el.width, el.height);
    };
  }, [runFlow, layout, width, height, top, linkColor]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!links.length) {
    return (
      <div role="img" aria-label={`${label}: no data`} className={cn("grid place-items-center rounded-xl border border-dashed border-border text-[13px] text-muted-foreground", className)} style={{ height: Math.min(height, 200) }}>
        {empty}
      </div>
    );
  }

  const live = activeNode
    ? `${activeNode.label}: ${format(activeNode.value)}${shareMode && total ? `, ${pctText(activeNode.value / total)} of the total` : ""}.${activeNode.ins.length ? ` In from ${activeNode.ins.map((l) => `${l.s.label} ${format(l.value)}`).join(", ")}.` : ""}${activeNode.outs.length ? ` Out to ${activeNode.outs.map((l) => `${l.t.label} ${format(l.value)}`).join(", ")}.` : ""}`
    : "";
  const flowRows = (list: LaidLink[], dir: "in" | "out", of: number) =>
    [...list]
      .sort((a, b) => b.value - a.value)
      .slice(0, 4)
      .map((l) => {
        const far = dir === "in" ? l.s : l.t;
        return (
          <li key={`${dir}-${l.i}`} className="flex items-center gap-2">
            <span className="size-2 flex-none rounded-[3px]" style={{ background: far.color }} />
            <span className="min-w-0 truncate text-muted-foreground">{far.label}</span>
            <span className="ml-auto pl-3 font-medium whitespace-nowrap tabular-nums">
              {format(l.value)}
              <span className="ml-1.5 font-normal text-muted-foreground">{pctText(l.value / (of || 1))}</span>
            </span>
          </li>
        );
      });

  return (
    <figure ref={root} data-slot="sankey-chart" className={cn("relative m-0 w-full", className)}>
      {width > 0 && (
        <svg
          width={width}
          height={height + top}
          viewBox={`0 0 ${width} ${height + top}`}
          role="img"
          tabIndex={0}
          aria-label={`${label}. Sankey diagram: ${summary} Arrow keys move between the nodes; the table of flows follows.`}
          aria-describedby={`${uid}-live`}
          className={cn("block touch-pan-y overflow-visible rounded-md text-muted-foreground select-none", focusRing)}
          onKeyDown={moveKey}
          onFocus={(e) => {
            if (!e.currentTarget.matches(":focus-visible")) return;
            setHidden(false);
            if (!keyed && cols[0]?.[0]) setKeyed(cols[0][0].id);
          }}
          onBlur={() => {
            setKeyed(null);
            setHover(null);
          }}
          onPointerLeave={(e) => e.pointerType !== "touch" && setHover(null)}
          onPointerDown={(e) => {
            if (e.target === e.currentTarget) setHover(null);
          }}
        >
          {columns?.map((c, i) =>
            i <= lastCol ? (
              <text key={`${c}-${i}`} x={i === 0 ? 0 : i === lastCol ? width : xOf(i) + nodeWidth / 2} y={12} textAnchor={i === 0 ? "start" : i === lastCol ? "end" : "middle"} fontSize={11.5} fontWeight={500} fill="currentColor">
                {c}
              </text>
            ) : null,
          )}
          <g>
            {links.map((l) => {
              const on = lit?.links.has(l.i);
              return (
                <path
                  key={l.i}
                  d={ribbon(l)}
                  fill={linkColor === "target" ? l.t.color : l.s.color}
                  fillOpacity={tracing ? 0.1 : lit ? (on ? 0.5 : 0.08) : 0.3}
                  className="transition-[fill-opacity] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none"
                  onPointerEnter={(e) => fromPointer(e, { kind: "link", i: l.i })}
                  onPointerMove={(e) => fromPointer(e, { kind: "link", i: l.i })}
                  onPointerDown={(e) => fromPointer(e, { kind: "link", i: l.i })}
                />
              );
            })}
          </g>
          {shares && (
            <g pointerEvents="none" opacity={poured.t}>
              {links.map((l) => {
                const part = shares.get(l.i) ?? 0;
                return part > 0 ? <path key={l.i} d={ribbon(l, part * poured.t)} fill={linkColor === "target" ? l.t.color : l.s.color} fillOpacity={0.62} /> : null;
              })}
            </g>
          )}
          {nodes.map((n) => {
            const g = geo.nodes.get(n.id) ?? { x: xOf(n.col), y0: n.y0, y1: n.y1 };
            const x = g.x;
            const lab = labels.get(n.id);
            const dim = tracing ? !!shares && !n.ins.some((l) => shares.has(l.i)) && !n.outs.some((l) => shares.has(l.i)) && keyOf(active) !== `n:${n.id}` : lit && !lit.nodes.has(n.id);
            const on = activeNode?.id === n.id;
            return (
              <g key={n.id} opacity={dim ? 0.4 : 1} className="transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none">
                <rect
                  x={x}
                  y={g.y0 + top}
                  width={nodeWidth}
                  height={Math.max(1, g.y1 - g.y0)}
                  rx={2}
                  fill={n.color}
                  onPointerEnter={(e) => fromPointer(e, { kind: "node", id: n.id })}
                  onPointerDown={(e) => fromPointer(e, { kind: "node", id: n.id })}
                />
                {on && keyed === n.id && <rect x={x - 3} y={g.y0 + top - 3} width={nodeWidth + 6} height={Math.max(1, g.y1 - g.y0) + 6} rx={4} fill="none" stroke="var(--foreground)" strokeWidth={1.5} pointerEvents="none" />}
                {lab && (lab.name || lab.value) && (
                  // A halo in the card colour keeps the label readable over the ribbons it crosses.
                  <text
                    x={lab.x}
                    y={(g.y0 + g.y1) / 2 + top}
                    dy={lab.two ? "-0.25em" : "0.35em"}
                    textAnchor={lab.anchor}
                    fontSize={FONT}
                    stroke="var(--su-chart-bg, var(--card))"
                    strokeWidth={3}
                    strokeLinejoin="round"
                    paintOrder="stroke"
                    pointerEvents="none"
                  >
                    {lab.name && <tspan fill="var(--foreground)">{lab.name}</tspan>}
                    {lab.two ? (
                      <tspan x={lab.x} dy="1.25em" fill="currentColor" fontWeight={500} className="tabular-nums">
                        {lab.value}
                      </tspan>
                    ) : (
                      <tspan fill="currentColor" fontWeight={500} className="tabular-nums">
                        {lab.name ? ` ${lab.value}` : lab.value}
                      </tspan>
                    )}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      )}
      {!width && <div style={{ height: height + top }} />}
      {particles && !reduced && (
        <>
          <canvas ref={flowCanvas} aria-hidden="true" className="pointer-events-none absolute top-0 left-0" style={{ width, height: height + top }} />
          <div className="mt-2 flex justify-end">
            <button
              type="button"
              aria-pressed={flowOn}
              onClick={() => setFlowOn((v) => !v)}
              className={cn(
                "inline-flex h-8 cursor-pointer items-center gap-2 rounded-full border border-border bg-card px-3 text-[13px] transition-[background-color,color,scale] duration-(--su-dur-fast) ease-(--su-ease-out) active:scale-[.96] pointer-coarse:h-10 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted",
                flowOn ? "text-foreground" : "text-muted-foreground",
                focusRing,
              )}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4" fill="currentColor">
                <circle cx="3.5" cy="8" r="1.4" opacity={flowOn ? 1 : 0.45} />
                <circle cx="8" cy="8" r="1.4" opacity={flowOn ? 0.75 : 0.45} />
                <circle cx="12.5" cy="8" r="1.4" opacity={flowOn ? 0.5 : 0.45} />
              </svg>
              Flow
            </button>
          </div>
        </>
      )}

      <div id={`${uid}-live`} className="sr-only" aria-live="polite">
        {keyed ? live : ""}
      </div>

      <div ref={tipRef} aria-hidden="true" className={cn(TIP, active && pos ? "opacity-100" : "opacity-0")} style={{ transform: pos ? `translate(${pos.x}px, ${pos.y}px)` : undefined }}>
        {tipNode && (
          <>
            <div className="mb-1 flex items-center gap-2 font-medium">
              <span className="size-2 flex-none rounded-[3px]" style={{ background: tipNode.color }} />
              <span className="min-w-0 truncate">{tipNode.label}</span>
              <span className="ml-auto pl-3 tabular-nums">{format(tipNode.value)}</span>
            </div>
            {tipNode.ins.length > 0 && (
              <>
                <div className="mt-1.5 text-[11.5px] text-muted-foreground">From</div>
                <ul className="mt-0.5 grid gap-0.5">{flowRows(tipNode.ins, "in", tipNode.inflow)}</ul>
              </>
            )}
            {tipNode.outs.length > 0 && (
              <>
                <div className="mt-1.5 text-[11.5px] text-muted-foreground">To</div>
                <ul className="mt-0.5 grid gap-0.5">{flowRows(tipNode.outs, "out", tipNode.outflow)}</ul>
              </>
            )}
            {tipNode.ins.length > 0 && tipNode.outs.length > 0 && tipNode.inflow !== tipNode.outflow && (
              <div className="mt-1.5 flex items-center gap-2 border-t border-border pt-1.5">
                <span className="text-muted-foreground">{tipNode.inflow > tipNode.outflow ? "Stops here" : "Starts here"}</span>
                <span className="ml-auto pl-3 font-medium tabular-nums">{format(Math.abs(tipNode.inflow - tipNode.outflow))}</span>
              </div>
            )}
          </>
        )}
        {tipLink && (
          <>
            <div className="mb-1 flex min-w-0 items-center gap-1.5 font-medium">
              <span className="min-w-0 truncate">{tipLink.s.label}</span>
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 flex-none text-muted-foreground" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
              <span className="min-w-0 truncate">{tipLink.t.label}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">Flow</span>
              <span className="ml-auto pl-3 font-medium tabular-nums">{format(tipLink.value)}</span>
            </div>
            <div className="mt-0.5 flex items-center gap-2">
              <span className="min-w-0 truncate text-muted-foreground">Of {tipLink.s.label} out</span>
              <span className="ml-auto pl-3 font-medium tabular-nums">{pctText(tipLink.value / (tipLink.s.outflow || 1))}</span>
            </div>
            <div className="mt-0.5 flex items-center gap-2">
              <span className="min-w-0 truncate text-muted-foreground">Of {tipLink.t.label} in</span>
              <span className="ml-auto pl-3 font-medium tabular-nums">{pctText(tipLink.value / (tipLink.t.inflow || 1))}</span>
            </div>
          </>
        )}
      </div>

      <div className="sr-only">
        {/* A table ignores width: 1px, so sr-only on the table itself still widens the page; the wrapper collapses. */}
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">From</th>
              <th scope="col">To</th>
              <th scope="col">Flow</th>
              <th scope="col">Share of source</th>
            </tr>
          </thead>
          <tbody>
            {links.map((l) => (
              <tr key={l.i}>
                <th scope="row">{l.s.label}</th>
                <td>{l.t.label}</td>
                <td>{format(l.value)}</td>
                <td>{pctText(l.value / (l.s.outflow || 1))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

export default SankeyChart;
