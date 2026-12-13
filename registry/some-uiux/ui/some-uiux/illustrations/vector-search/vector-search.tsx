"use client";
/** @registry name="vector-search" type="ui" title="Vector Search" description="How retrieval works, on an isometric slab: pages drop onto it and fold into points, nearby points are linked into an index, a question is lowered into the same space, and a walk over the links finds its nearest pages." */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";
import {
  DEFAULT_DOCS,
  DEFAULT_GROUPS,
  DEFAULT_QUERIES,
  buildEdges,
  greedyWalk,
  queryHits,
  summaryVec,
  DEMO_QUERY,
  DEMO_QUERY_VEC,
  type VectorDoc,
  type VectorGroup,
  type VectorHit,
  type VectorQuery,
  type VectorStage,
} from "./vector-search-data";

export type { VectorDoc, VectorGroup, VectorHit, VectorQuery, VectorStage } from "./vector-search-data";

export interface VectorSearchProps {
  /** Pages on the slab. Default: 24 pages of these docs. */
  docs?: VectorDoc[];
  /** Topic labels, placed above each cluster. */
  groups?: VectorGroup[];
  /** Links drawn on the plane at the Index stage and walked at Rank, as pairs of indexes into `docs`. Default: 2 nearest per doc. */
  edges?: [number, number][];
  /** One per loop. `hits` are your real nearest docs with scores; without them the nearest in the space are used. */
  queries?: (string | VectorQuery)[];
  /** How many docs come back. Default 4. */
  k?: number;
  /** Controlled stage. */
  stage?: VectorStage;
  onStage?: (stage: VectorStage) => void;
  /** Loop through the stages by itself. Starts on a finished Rank. Default true. */
  autoplay?: boolean;
  /** Playback speed. Default 1. */
  speed?: number;
  paused?: boolean;
  /** Stage tabs with pause. Default true. */
  tabs?: boolean;
  /** The side panel. Default true. */
  inspector?: boolean;
  /** Vector size shown in the panel. Default 384. */
  dims?: number;
  label?: string;
  className?: string;
}

/* ── Timeline (ms at speed 1) ── */
const STEP = 130;
const FALL = 620;
const EDGE_STEP = 55;
const EDGE_DRAW = 420;
const TYPE = 38;
const CUBE = 650;
const HOP = 540;
const STAGES: VectorStage[] = ["embed", "index", "query", "rank"];
const HOLD = { embed: 900, index: 1100, query: 1000, rank: 3200 } as const;

interface Model {
  docs: VectorDoc[];
  groups: VectorGroup[];
  edges: [number, number][];
  queries: VectorQuery[];
  hits: VectorHit[][];
  walks: number[][];
  vecs: number[][];
}

function useModel(props: VectorSearchProps): Model {
  const { docs = DEFAULT_DOCS, groups = DEFAULT_GROUPS, edges, queries, k = 4 } = props;
  return useMemo(() => {
    const e = edges ?? buildEdges(docs);
    const qs: VectorQuery[] = (queries && queries.length > 0 ? queries : DEFAULT_QUERIES).map((q) => (typeof q === "string" ? { text: q } : q));
    const resolved = qs.map((q) => {
      const hits = queryHits(docs, q, k);
      let pos = q.pos;
      if (!pos) {
        const found = hits.map((h) => docs.find((d) => d.id === h.id)).filter((d): d is VectorDoc => Boolean(d));
        const n = Math.max(1, found.length);
        pos = [found.reduce((s, d) => s + d.pos[0], 0) / n, 0, found.reduce((s, d) => s + d.pos[2], 0) / n];
      }
      return { ...q, pos, hits };
    });
    return {
      docs,
      groups,
      edges: e,
      queries: resolved,
      hits: resolved.map((q) => q.hits ?? []),
      walks: resolved.map((q) => greedyWalk(docs, e, q.pos ?? [0, 0, 0])),
      vecs: docs.map((d) => d.vec ?? summaryVec(d.id)),
    };
  }, [docs, groups, edges, queries, k]);
}

/* ── Frame: everything the canvas and the panel need at one moment ── */
interface Frame {
  landed: number[];
  edgeProg: number[];
  labels: number;
  typed: number;
  cube: number;
  walkHops: number;
  walkT: number;
  hitAlpha: number;
  embedded: number;
  links: number;
  hops: number;
  current: number;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function durations(m: Model, qi: number) {
  const type = (m.queries[qi]?.text.length ?? 0) * TYPE;
  const walk = Math.max(1, (m.walks[qi]?.length ?? 1)) * HOP;
  return {
    embed: m.docs.length * STEP + FALL + 500,
    index: m.edges.length * EDGE_STEP + EDGE_DRAW + 400,
    query: type + CUBE + 300,
    rank: walk + 900,
  };
}

function frameAt(m: Model, stage: VectorStage, t: number, qi: number): Frame {
  const n = m.docs.length;
  const si = STAGES.indexOf(stage);
  const landed = m.docs.map((_, i) => (si > 0 ? 1 : clamp01((t - i * STEP) / FALL)));
  const edgeProg = m.edges.map((_, j) => (si > 1 ? 1 : si === 1 ? clamp01((t - j * EDGE_STEP) / EDGE_DRAW) : 0));
  const labels = si > 0 ? 1 : clamp01((t - (n * STEP + FALL - 200)) / 400);
  const q = m.queries[qi];
  const typeEnd = (q?.text.length ?? 0) * TYPE;
  const typed = si > 2 ? (q?.text.length ?? 0) : si === 2 ? Math.min(q?.text.length ?? 0, Math.floor(t / TYPE)) : 0;
  const cube = si > 2 ? 1 : si === 2 ? clamp01((t - typeEnd) / CUBE) : 0;
  const walk = m.walks[qi] ?? [];
  const total = walk.length; // moves + the final jump to the query
  const walkT = si === 3 ? Math.min(total, t / HOP) : 0;
  const hitAlpha = si === 3 ? clamp01((t - total * HOP) / 500) : 0;
  let current = 0;
  landed.forEach((p, i) => {
    if (p > 0) current = i;
  });
  return {
    landed,
    edgeProg,
    labels,
    typed,
    cube,
    walkHops: Math.floor(walkT),
    walkT,
    hitAlpha,
    embedded: landed.filter((p) => p >= 0.85).length,
    links: edgeProg.filter((p) => p >= 1).length,
    hops: si === 3 ? Math.min(total, Math.floor(walkT)) : 0,
    current,
  };
}

/* ── Drawing ── */
type Pt = [number, number];

interface Geo {
  W: number;
  H: number;
  cx: number;
  cy: number;
  hx: number;
  cc: number;
  th: number;
  top: number;
}

function geometry(W: number, H: number): Geo {
  const th = 24;
  const hx = Math.min(W * 0.2396, (H * 0.8 - th) / (4 * 0.5774));
  const cc = hx * 0.5774;
  const top = Math.max(8, Math.min(H * 0.166, H - (4 * cc + th) - 16));
  return { W, H, cx: W / 2, cy: top + 2 * cc, hx, cc, th, top };
}

function proj(g: Geo, x: number, y: number, z: number): Pt {
  return [g.cx + (x - z) * g.hx, g.cy + (x + z) * g.cc - y];
}

interface Palette {
  fg: string;
  bg: string;
  dark: boolean;
}

function draw(ctx: CanvasRenderingContext2D, g: Geo, pal: Palette, m: Model, f: Frame, stage: VectorStage, qi: number) {
  const { W, H } = g;
  const { fg, bg } = pal;
  const A = (a: number) => {
    ctx.globalAlpha = a;
  };
  const fill = (c: string, a: number) => {
    ctx.fillStyle = c;
    A(a);
  };
  const stroke = (c: string, a: number, w = 1) => {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    A(a);
  };
  const P = (p: Pt) => p;
  ctx.clearRect(0, 0, W, H);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // Slab
  const T = P(proj(g, -1, 0, -1));
  const R = P(proj(g, 1, 0, -1));
  const B = P(proj(g, 1, 0, 1));
  const L = P(proj(g, -1, 0, 1));
  const poly = (pts: Pt[]) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
  };
  // sides (left face, right face)
  poly([L, B, [B[0], B[1] + g.th], [L[0], L[1] + g.th]]);
  fill(fg, pal.dark ? 0.1 : 0.05);
  ctx.fill();
  stroke(fg, 0.16);
  ctx.stroke();
  poly([B, R, [R[0], R[1] + g.th], [B[0], B[1] + g.th]]);
  fill(fg, pal.dark ? 0.16 : 0.09);
  ctx.fill();
  stroke(fg, 0.16);
  ctx.stroke();
  // top
  poly([T, R, B, L]);
  fill(bg, 1);
  ctx.fill();
  fill(fg, pal.dark ? 0.035 : 0.012);
  ctx.fill();
  stroke(fg, 0.2);
  ctx.stroke();
  // grid
  const cells = 8;
  stroke(fg, pal.dark ? 0.08 : 0.07, 1);
  ctx.beginPath();
  for (let i = 1; i < cells; i++) {
    const v = -1 + (2 * i) / cells;
    const a1 = proj(g, v, 0, -1);
    const a2 = proj(g, v, 0, 1);
    const b1 = proj(g, -1, 0, v);
    const b2 = proj(g, 1, 0, v);
    ctx.moveTo(a1[0], a1[1]);
    ctx.lineTo(a2[0], a2[1]);
    ctx.moveTo(b1[0], b1[1]);
    ctx.lineTo(b2[0], b2[1]);
  }
  ctx.stroke();

  const rx = g.hx * 0.0463;
  const ry = rx / 1.732;
  const ellipse = (c: Pt, kx: number, ky: number) => {
    ctx.beginPath();
    ctx.ellipse(c[0], c[1], kx, ky, 0, 0, Math.PI * 2);
  };
  const ranking = stage === "rank";
  const hits = m.hits[qi] ?? [];
  const hitIdx = new Set(hits.map((h) => m.docs.findIndex((d) => d.id === h.id)));
  const q = m.queries[qi];
  const qpos: Pt | null = q?.pos ? proj(g, q.pos[0], 0, q.pos[2]) : null;
  const walk = m.walks[qi] ?? [];
  const pos = m.docs.map((d) => proj(g, d.pos[0], 0, d.pos[2]));

  // soft glow under settled points
  m.docs.forEach((_, i) => {
    const p = f.landed[i] ?? 0;
    if (p < 0.85) return;
    const c = pos[i]!;
    const grad = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], rx * 2.6);
    grad.addColorStop(0, fg);
    grad.addColorStop(1, "transparent");
    ctx.fillStyle = grad;
    A(pal.dark ? 0.1 : 0.05);
    ctx.save();
    ctx.translate(0, 0);
    ellipse(c, rx * 2.6, ry * 2.6);
    ctx.fill();
    ctx.restore();
  });

  // links
  stroke(fg, pal.dark ? 0.2 : 0.16, 1);
  m.edges.forEach(([a, b], j) => {
    const p = f.edgeProg[j] ?? 0;
    if (p <= 0) return;
    const pa = pos[a]!;
    const pb = pos[b]!;
    ctx.beginPath();
    ctx.moveTo(pa[0], pa[1]);
    ctx.lineTo(pa[0] + (pb[0] - pa[0]) * p, pa[1] + (pb[1] - pa[1]) * p);
    ctx.stroke();
  });

  // neighbourhood circle + lines from the query to its hits
  if (ranking && qpos && f.hitAlpha > 0) {
    let far = 0;
    hitIdx.forEach((i) => {
      const p = pos[i];
      if (p) far = Math.max(far, Math.hypot((p[0] - qpos[0]) / 1, (p[1] - qpos[1]) * 1.732));
    });
    const kx = (far + rx * 3) * 1;
    ctx.save();
    ellipse(qpos, kx, kx / 1.732);
    fill(fg, 0.07 * f.hitAlpha);
    ctx.fill();
    stroke(fg, 0.45 * f.hitAlpha, 1);
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.restore();
    stroke(fg, 0.7 * f.hitAlpha, 1.2);
    hitIdx.forEach((i) => {
      const p = pos[i];
      if (!p) return;
      ctx.beginPath();
      ctx.moveTo(qpos[0], qpos[1]);
      ctx.lineTo(p[0], p[1] - 2);
      ctx.stroke();
    });
  }

  // walk
  if (ranking && qpos && walk.length > 0) {
    const pts: Pt[] = walk.map((i) => pos[i]!);
    pts.push(qpos);
    stroke(fg, 0.78, 1.7);
    ctx.beginPath();
    ctx.moveTo(pts[0]![0], pts[0]![1]);
    const full = Math.floor(f.walkT);
    for (let s = 1; s <= Math.min(full, pts.length - 1); s++) ctx.lineTo(pts[s]![0], pts[s]![1]);
    if (full < pts.length - 1) {
      const a = pts[full]!;
      const b = pts[full + 1]!;
      const r = f.walkT - full;
      ctx.lineTo(a[0] + (b[0] - a[0]) * r, a[1] + (b[1] - a[1]) * r);
    }
    ctx.stroke();
    walk.forEach((i, s) => {
      if (s > f.walkT) return;
      const c = pos[i]!;
      ellipse(c, rx * 1.35, ry * 1.35);
      fill(bg, 1);
      ctx.fill();
      stroke(fg, 0.9, 1.3);
      ctx.stroke();
    });
  }

  // points and falling pages
  const order = m.docs.map((_, i) => i).sort((a, b) => pos[a]![1] - pos[b]![1]);
  for (const i of order) {
    const p = f.landed[i] ?? 0;
    if (p <= 0) continue;
    const c = pos[i]!;
    const isHit = ranking && hitIdx.has(i) && f.walkT >= walk.length;
    const dot = clamp01((p - 0.6) / 0.4);
    if (p < 1) {
      // shadow grows as the page comes down
      const k = Math.min(1, p / 0.7);
      ellipse([c[0], c[1] + 1], rx * (0.6 + 0.5 * k), ry * (0.6 + 0.5 * k));
      fill(fg, 0.1 * k);
      ctx.fill();
    }
    if (dot > 0) {
      ellipse([c[0], c[1] - (isHit ? 2 : 0)], rx * (0.35 + 0.65 * dot), ry * (0.35 + 0.65 * dot) * 1.12);
      if (isHit) {
        fill(fg, 1);
        ctx.fill();
        stroke(bg, 0.9, 1.5);
        ctx.stroke();
      } else {
        const faded = ranking ? 0.2 : 0.4;
        fill(fg, faded * (ranking ? 1 : 0.9) + (ranking ? 0 : 0.05));
        ctx.fill();
      }
    }
    if (p < 0.8) {
      // the page itself: eases down from above, fading and shrinking into the point
      const e = 1 - Math.pow(1 - clamp01(p / 0.8), 3);
      const lift = (1 - e) * g.hx * 0.55 + 12;
      const sc = 1 - 0.55 * clamp01((p - 0.5) / 0.3);
      const w = 17 * sc;
      const h = 21 * sc;
      const x = c[0] - w / 2;
      const y = c[1] - lift - h;
      const a = clamp01(p / 0.15) * (1 - clamp01((p - 0.55) / 0.25));
      ctx.save();
      A(a);
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 3);
      ctx.fillStyle = bg;
      ctx.fill();
      stroke(fg, 0.55 * a, 1.2);
      ctx.stroke();
      stroke(fg, 0.45 * a, 1);
      ctx.beginPath();
      [0.3, 0.5, 0.7].forEach((r, li) => {
        ctx.moveTo(x + w * 0.22, y + h * r);
        ctx.lineTo(x + w * (li === 2 ? 0.55 : 0.78), y + h * r);
      });
      ctx.stroke();
      ctx.restore();
    }
  }

  // cluster labels
  if (f.labels > 0) {
    ctx.font = "500 12px ui-sans-serif, system-ui, sans-serif";
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    for (const grp of m.groups) {
      const members = m.docs.map((d, i) => [d, i] as const).filter(([d]) => d.group === grp.id);
      if (members.length === 0) continue;
      let sx = 0;
      let minY = Infinity;
      members.forEach(([, i]) => {
        sx += pos[i]![0];
        minY = Math.min(minY, pos[i]![1]);
      });
      const cxl = sx / members.length;
      const cyl = minY - 22;
      const text = grp.label;
      const w = ctx.measureText(text).width + 16;
      const h = 22;
      const active = ranking && f.hitAlpha > 0 && hits.some((hh) => m.docs.find((d) => d.id === hh.id)?.group === grp.id);
      const alpha = f.labels * (active ? 1 : ranking ? 0.4 : 0.8);
      ctx.save();
      A(alpha);
      ctx.beginPath();
      ctx.roundRect(cxl - w / 2, cyl - h / 2, w, h, 8);
      ctx.fillStyle = bg;
      ctx.fill();
      stroke(fg, active ? 0.8 : 0.28, 1);
      ctx.stroke();
      fill(fg, active ? 1 : 0.65);
      ctx.fillText(text, cxl, cyl + 0.5);
      ctx.restore();
    }
  }

  // the query cube
  if (qpos && f.cube > 0) {
    const e = 1 - Math.pow(1 - f.cube, 3);
    const lift = (1 - e) * g.hx * 0.6;
    const s = rx * 0.95;
    const cxq = qpos[0];
    const cyq = qpos[1] - 5 - lift;
    ellipse([qpos[0], qpos[1] + 1], rx * 1.7, ry * 1.7);
    fill(fg, 0.12 * e);
    ctx.fill();
    const face = (pts: Pt[], a: number) => {
      poly(pts);
      fill(fg, a);
      ctx.fill();
      stroke(bg, 0.5, 0.8);
      ctx.stroke();
    };
    face([[cxq, cyq - s * 0.9], [cxq + s, cyq - s * 0.4], [cxq, cyq + s * 0.1], [cxq - s, cyq - s * 0.4]], 1);
    face([[cxq - s, cyq - s * 0.4], [cxq, cyq + s * 0.1], [cxq, cyq + s * 1.1], [cxq - s, cyq + s * 0.6]], 0.82);
    face([[cxq + s, cyq - s * 0.4], [cxq, cyq + s * 0.1], [cxq, cyq + s * 1.1], [cxq + s, cyq + s * 0.6]], 0.62);
  }
  ctx.globalAlpha = 1;
}

/* ── Component ── */

const DESCRIPTIONS: Record<VectorStage, (n: number, dims: number, q: string, k: number) => string> = {
  embed: (n, dims) => `Each of ${n} pages becomes a vector of ${dims} numbers. Pages about the same thing land close together.`,
  index: () => "Nearby vectors are linked into a graph, so a search can walk it instead of checking every page.",
  query: (_n, _d, q) => `"${q}" is embedded with the same model and lands in the same space.`,
  rank: (_n, _d, _q, k) => `The walk reaches the query's neighbourhood. The ${k} closest pages come back, ranked by cosine similarity.`,
};

const STAGE_LABEL: Record<VectorStage, string> = { embed: "Embed", index: "Index", query: "Query", rank: "Rank" };

export function VectorSearch(props: VectorSearchProps) {
  const { stage: controlled, onStage, autoplay = true, speed = 1, paused, tabs = true, inspector = true, dims = 384, k = 4, label, className } = props;
  const model = useModel(props);
  const root = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { live, reduced } = useLive(root, paused);
  const [inner, setInner] = useState<VectorStage>("rank");
  const stage = controlled ?? inner;
  const [qi, setQi] = useState(0);
  const [manualPause, setManualPause] = useState(false);
  const [size, setSize] = useState({ w: 676, h: 507 });
  const [themeTick, setThemeTick] = useState(0);
  const [side, setSide] = useState<Frame>(() => frameAt(model, "rank", Infinity, 0));
  const start = useRef<number | null>(null); // null: settled (the finished frame)
  const stageRef = useRef(stage);
  const sp = Math.max(0.1, speed);
  const running = live && !manualPause;

  const goTo = useCallback(
    (next: VectorStage, replay = true) => {
      start.current = replay ? performance.now() : null;
      setInner(next);
      onStage?.(next);
    },
    [onStage],
  );

  // A stage change from outside (controlled) restarts that stage's animation.
  useEffect(() => {
    if (stageRef.current !== stage) {
      stageRef.current = stage;
      start.current = performance.now();
    }
  }, [stage]);

  // Size of the drawing box, and theme changes (class on <html>).
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: Math.round(el.clientWidth), h: Math.round(el.clientHeight) }));
    ro.observe(el);
    const mo = new MutationObserver(() => setThemeTick((n) => n + 1));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style"] });
    return () => {
      ro.disconnect();
      mo.disconnect();
    };
  }, []);

  // The frame loop: draws while the stage animation runs, then once more for the finished frame.
  useEffect(() => {
    const cv = canvas.current;
    if (!cv || size.w === 0 || size.h === 0) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(size.w * dpr);
    cv.height = Math.round(size.h * dpr);
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const cs = getComputedStyle(cv);
    const pal: Palette = {
      fg: cs.getPropertyValue("--foreground").trim() || "#111",
      bg: cs.getPropertyValue("--background").trim() || "#fff",
      dark: document.documentElement.classList.contains("dark"),
    };
    const g = geometry(size.w, size.h);
    let raf = 0;
    let lastKey = "";
    const tick = () => {
      const now = performance.now();
      const dur = durations(model, qi)[stage];
      const t = reduced || start.current === null ? Infinity : (now - start.current) * sp;
      const f = frameAt(model, stage, Math.min(t, 1e9), qi);
      const key = `${f.embedded}|${f.links}|${f.hops}|${f.typed}|${Math.round(f.hitAlpha * 4)}|${f.current}|${stage}|${qi}`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(ctx, g, pal, model, f, stage, qi);
      if (key !== lastKey) {
        lastKey = key;
        setSide(f);
      }
      if (t < dur + 50 && running) raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [model, stage, qi, size, themeTick, running, reduced, sp]);

  // Autoplay: after a stage has played and held, move on; after Rank, the next query.
  useEffect(() => {
    if (!autoplay || !running || reduced) return;
    const dur = durations(model, qi)[stage];
    const elapsed = start.current === null ? dur : (performance.now() - start.current) * sp;
    const wait = Math.max(0, dur - elapsed) / sp + HOLD[stage] / sp;
    const id = window.setTimeout(() => {
      const i = STAGES.indexOf(stage);
      if (stage === "rank") setQi((n) => (n + 1) % Math.max(1, model.queries.length));
      goTo(STAGES[(i + 1) % STAGES.length]!);
    }, wait);
    return () => clearTimeout(id);
  }, [autoplay, running, reduced, model, qi, stage, sp, goTo]);

  const q = model.queries[qi];
  const hits = model.hits[qi] ?? [];
  const si = STAGES.indexOf(stage);
  const text = q?.text ?? "";
  const typedText = text.slice(0, side.typed);
  const strip = si >= 2 ? (text === DEMO_QUERY ? DEMO_QUERY_VEC : summaryVec(`q:${text}`)) : (model.vecs[side.current] ?? []);
  const stripLabel = si >= 2 ? "Query" : (model.docs[side.current]?.title ?? "");
  const description = DESCRIPTIONS[stage](model.docs.length, dims, text, k);
  const ranked = stage === "rank" && side.hitAlpha > 0.5;

  const canvasBox = (
    <div ref={box} className="relative aspect-[4/3] min-w-0 overflow-hidden rounded-xl border border-border bg-[color-mix(in_srgb,var(--foreground)_2.5%,var(--background))] @[720px]:aspect-auto @[720px]:min-h-[420px]">
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 size-full" />
    </div>
  );

  return (
    <div
      ref={root}
      data-su-ill="vector-search"
      data-live={running}
      className={cn("@container w-full max-w-[960px] text-foreground", className)}
      role="group"
      aria-roledescription="illustration"
      aria-label={label ?? "Vector search: how pages are embedded, indexed and retrieved"}
    >
      <p className="sr-only" aria-live="off">
        {description}
      </p>
      {tabs && (
        <div className="mb-3 flex items-center justify-between gap-2">
          <SegmentedControl aria-label="Stage" size="sm" value={stage} onValueChange={(v) => goTo(v as VectorStage)} options={STAGES.map((s) => ({ value: s, label: STAGE_LABEL[s] }))} />
          <button type="button" onClick={() => setManualPause((p) => !p)} className="rounded-md px-2 py-1 text-xs text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" aria-pressed={manualPause}>
            {manualPause ? "Play" : "Pause"}
          </button>
        </div>
      )}
      <div className={cn("grid gap-3", inspector && "@[720px]:grid-cols-[minmax(0,1fr)_256px]")}>
        {canvasBox}
        {inspector && (
          <aside className="flex min-w-0 flex-col gap-4 rounded-xl border border-border bg-card p-4 text-[13px]" aria-hidden="true">
            <p className="min-h-[54px] leading-snug text-muted-foreground">{description}</p>
            <div className="flex min-h-9 items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-2">
              <svg viewBox="0 0 16 16" className="size-3.5 flex-none text-muted-foreground" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                <circle cx="7" cy="7" r="4.5" />
                <path d="m10.5 10.5 3 3" />
              </svg>
              <span className="min-w-0 truncate data-[empty=true]:before:text-muted-foreground data-[empty=true]:before:content-['Ask_the_docs']" data-empty={typedText.length === 0}>
                {typedText}
              </span>
            </div>
            <dl className="grid grid-cols-3 gap-2">
              {[
                ["Embedded", `${side.embedded}/${model.docs.length}`],
                ["Links", String(side.links)],
                ["Hops", String(side.hops)],
              ].map(([k2, v]) => (
                <div key={k2} className="min-w-0">
                  <dt className="text-[11px] text-muted-foreground">{k2}</dt>
                  <dd className="text-[15px] font-medium tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
            <div>
              <div className="mb-1.5 flex items-baseline justify-between gap-2 text-[11px] text-muted-foreground">
                <span className="min-w-0 truncate">{stripLabel}</span>
                <span className="flex-none tabular-nums">{dims} dims</span>
              </div>
              <div className="relative flex h-9 gap-px before:absolute before:inset-x-0 before:top-1/2 before:h-px before:bg-border">
                {strip.map((v, i) => (
                  <span key={i} className="relative h-full flex-1">
                    <span
                      className={cn("absolute inset-x-0 h-1/2 rounded-[1px] bg-primary transition-transform duration-(--su-dur) ease-(--su-ease-out)", v >= 0 ? "bottom-1/2 origin-bottom" : "top-1/2 origin-top", si < 2 && "opacity-30")}
                      style={{ transform: `scaleY(${Math.abs(v)})` }}
                    />
                  </span>
                ))}
              </div>
            </div>
            <div className="min-w-0">
              <div className="mb-1.5 text-[11px] text-muted-foreground">Nearest pages</div>
              <ol className={cn("flex flex-col transition-opacity duration-(--su-dur-slow) ease-(--su-ease-out)", ranked ? "opacity-100" : "opacity-45")}>
                {hits.map((h, i) => {
                  const doc = model.docs.find((d) => d.id === h.id);
                  const group = model.groups.find((g) => g.id === doc?.group)?.label ?? doc?.group;
                  return (
                    <li key={h.id} className="flex min-w-0 items-center gap-2 border-t py-1.5 first:border-t-0">
                      <span className="w-3 flex-none text-[11px] text-muted-foreground tabular-nums">{i + 1}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-medium">{doc?.title ?? h.id}</span>
                        <span className="block truncate text-[11px] text-muted-foreground">{group}</span>
                      </span>
                      <span className={cn("flex-none text-[12px] tabular-nums", i === 0 ? "text-foreground" : "text-muted-foreground")}>{h.score.toFixed(2)}</span>
                    </li>
                  );
                })}
              </ol>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
