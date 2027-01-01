"use client";
/**
 * Customer Galaxy: every customer is a dot sized by monthly spend and coloured by its trend, drifting in a two-arm
 * spiral. Grouping pulls the dots on springs into one round cluster per tier, market or trend (largest customers at the
 * centre of each), and the panel beside it totals whatever is in view. Drag to move, pinch or Ctrl + scroll to zoom,
 * double-click a cluster to go in; everything also works from the keyboard and the panel.
 *
 * One 2D canvas, devicePixelRatio capped at 2, one requestAnimationFrame loop that only runs while something moves and
 * the block is on screen in a visible tab.
 */

import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { cn, focusRing, onPaper } from "@/lib/some-uiux/utils";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { SAMPLE_CUSTOMERS, SAMPLE_GROUPINGS, TREND_LABEL, TRENDS, seeded, type GalaxyCustomer, type GalaxyGrouping, type GalaxyTrend } from "./customer-galaxy-data";

export type { GalaxyCustomer, GalaxyGrouping, GalaxyTrend } from "./customer-galaxy-data";
export { SAMPLE_CUSTOMERS, SAMPLE_GROUPINGS, TREND_LABEL, buildCustomers } from "./customer-galaxy-data";

export interface CustomerGalaxyProps {
  customers?: GalaxyCustomer[];
  /** Ways to group, in order. One without `key` shows the spiral. */
  groupings?: GalaxyGrouping[];
  defaultGrouping?: string;
  title?: string;
  description?: string;
  /** Formats money. Default: US dollars, compact above ten thousand. */
  formatMoney?: (n: number) => string;
  /** Called when a customer is picked on the map or in the panel (null when cleared). */
  onSelectCustomer?: (customer: GalaxyCustomer | null) => void;
  className?: string;
}

interface Cluster {
  name: string;
  x: number;
  y: number;
  r: number;
  ids: number[];
  spend: number;
}

/** Trend colours as CSS, for the legend and the bars; the canvas reads the same values at run time. */
const TREND_CSS: Record<GalaxyTrend, string> = {
  new: "var(--chart-1)",
  growing: "var(--chart-3)",
  flat: "color-mix(in srgb, var(--foreground) 32%, transparent)",
  shrinking: "var(--chart-5)",
};

const compactUsd = (n: number) => (Math.abs(n) >= 10000 ? `$${new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: n >= 1e6 ? 2 : 1 }).format(n)}` : `$${Math.round(n).toLocaleString("en-US")}`);
const int = new Intl.NumberFormat("en-US");
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 14;

const dotRadius = (spend: number, max: number) => 1.1 + 6.4 * Math.sqrt(spend / max);

/** Round clusters, one per group, largest customers at the centre, laid out in rows. */
function clusterLayout(customers: GalaxyCustomer[], grouping: GalaxyGrouping, radii: Float32Array, tx: Float32Array, ty: Float32Array): Cluster[] {
  const key = grouping.key!;
  const groups = new Map<string, number[]>();
  customers.forEach((c, i) => {
    const k = key(c);
    const list = groups.get(k);
    if (list) list.push(i);
    else groups.set(k, [i]);
  });
  const spendOf = (ids: number[]) => ids.reduce((a, i) => a + customers[i].spend, 0);
  const names = [...groups.keys()].sort((a, b) => {
    const oa = grouping.order?.indexOf(a) ?? -1;
    const ob = grouping.order?.indexOf(b) ?? -1;
    if (oa >= 0 || ob >= 0) return (oa < 0 ? 99 : oa) - (ob < 0 ? 99 : ob);
    return spendOf(groups.get(b)!) - spendOf(groups.get(a)!);
  });
  const clusters: Cluster[] = names.map((name) => {
    const ids = [...groups.get(name)!].sort((a, b) => customers[b].spend - customers[a].spend);
    // Sunflower packing by area: each dot sits at the radius that holds the area of the dots before it.
    let area = 0;
    let r = 0;
    ids.forEach((i, k) => {
      const d = radii[i] + 0.9;
      area += Math.PI * d * d;
      const rho = Math.sqrt(area / Math.PI) * 1.08 - d * 0.6;
      tx[i] = Math.cos(k * GOLDEN) * Math.max(0, rho);
      ty[i] = Math.sin(k * GOLDEN) * Math.max(0, rho);
      r = Math.max(r, rho + d);
    });
    return { name, x: 0, y: 0, r, ids, spend: spendOf(ids) };
  });
  // Rows of clusters, centred.
  const cols = Math.ceil(Math.sqrt(clusters.length * 1.6));
  const gap = 46;
  const rows: Cluster[][] = [];
  clusters.forEach((c, i) => {
    (rows[Math.floor(i / cols)] ??= []).push(c);
  });
  let y = 0;
  const rowYs: number[] = [];
  rows.forEach((row) => {
    const h = Math.max(...row.map((c) => c.r));
    rowYs.push(y + h);
    y += h * 2 + gap + 18;
  });
  const total = y - gap - 18;
  rows.forEach((row, ri) => {
    const width = row.reduce((a, c) => a + c.r * 2, 0) + gap * (row.length - 1);
    let x = -width / 2;
    row.forEach((c) => {
      c.x = x + c.r;
      c.y = rowYs[ri] - total / 2;
      x += c.r * 2 + gap;
    });
  });
  for (const c of clusters) {
    for (const i of c.ids) {
      tx[i] += c.x;
      ty[i] += c.y;
    }
  }
  return clusters;
}

/** The spiral: two arms, the biggest customers near the core. Returns radius and angle per dot. */
function spiralLayout(customers: GalaxyCustomer[], radii: Float32Array) {
  const n = customers.length;
  const order = customers.map((_, i) => i).sort((a, b) => customers[b].spend - customers[a].spend);
  let area = 0;
  for (let i = 0; i < n; i++) area += Math.PI * (radii[i] + 1) ** 2;
  const R = Math.sqrt(area) * 1.15;
  const rand = seeded(5);
  const rr = new Float32Array(n);
  const th = new Float32Array(n);
  order.forEach((i, rank) => {
    const u = (rank + 0.5) / n;
    const arm = rank % 2;
    const r = R * (0.06 + 0.94 * Math.pow(u, 0.62)) * (1 + (rand() - 0.5) * 0.16);
    rr[i] = r;
    th[i] = arm * Math.PI + 2.4 * Math.log(1 + 5 * (r / R)) + (rand() - 0.5) * (0.35 + 0.5 * u);
  });
  return { rr, th, R };
}

export function CustomerGalaxy(props: CustomerGalaxyProps) {
  // Data that comes after the sample starts afresh.
  return <CustomerGalaxyView key={props.customers ? "data" : "sample"} {...props} />;
}

function CustomerGalaxyView({
  customers = SAMPLE_CUSTOMERS,
  groupings = SAMPLE_GROUPINGS,
  defaultGrouping,
  title = "Who spends what",
  description = `Every customer${customers === SAMPLE_CUSTOMERS ? " of the API" : ""}, sized by monthly spend and coloured by where that spend is heading.`,
  formatMoney = compactUsd,
  onSelectCustomer,
  className,
}: CustomerGalaxyProps) {
  const uid = useId();
  const reduced = useReducedMotion();
  const n = customers.length;
  const [groupId, setGroupId] = useState(defaultGrouping ?? groupings[0]?.id ?? "all");
  const grouping = groupings.find((g) => g.id === groupId) ?? groupings[0];
  const [cluster, setCluster] = useState<string | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [highlight, setHighlight] = useState<GalaxyTrend | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const [announce, setAnnounce] = useState("");
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const rowRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const maxSpend = useMemo(() => customers.reduce((a, c) => Math.max(a, c.spend), 1), [customers]);
  const radii = useMemo(() => Float32Array.from(customers, (c) => dotRadius(c.spend, maxSpend)), [customers, maxSpend]);
  const spiral = useMemo(() => spiralLayout(customers, radii), [customers, radii]);
  const layout = useMemo(() => {
    const tx = new Float32Array(n);
    const ty = new Float32Array(n);
    const clusters = grouping?.key ? clusterLayout(customers, grouping, radii, tx, ty) : [];
    return { tx, ty, clusters };
  }, [customers, grouping, radii, n]);
  const clusters = layout.clusters;

  // Everything the loop reads, kept in one ref; React state is only for what the DOM shows.
  const sim = useRef({
    px: new Float32Array(0),
    py: new Float32Array(0),
    vx: new Float32Array(0),
    vy: new Float32Array(0),
    cam: { x: 0, y: 0, k: 1 },
    camTo: { x: 0, y: 0, k: 1 },
    time: 0,
    hover: -1,
    wake: () => {},
    size: { w: 0, h: 0, dpr: 1 },
    colors: { new: "#6366f1", growing: "#10a37f", flat: "#9ca3af", shrinking: "#e5484d", ring: "#111", fg: "#111" } as Record<string, string>,
    fitted: false,
  });
  const state = useRef({ layout, spiral, radii, customers, reduced, picked, highlight, cluster, clusters, grouped: !!grouping?.key, formatMoney });
  useEffect(() => {
    state.current = { layout, spiral, radii, customers, reduced, picked, highlight, cluster, clusters, grouped: !!grouping?.key, formatMoney };
    sim.current.wake();
  });

  /** Camera that shows every target, or one cluster. */
  const fitTo = useCallback((box: { x0: number; y0: number; x1: number; y1: number } | null) => {
    const s = sim.current;
    const { w, h } = s.size;
    if (!w || !h) return;
    let b = box;
    if (!b) {
      const st = state.current;
      let x0 = Infinity;
      let y0 = Infinity;
      let x1 = -Infinity;
      let y1 = -Infinity;
      if (st.grouped) {
        for (const c of st.clusters) {
          x0 = Math.min(x0, c.x - c.r);
          x1 = Math.max(x1, c.x + c.r);
          y0 = Math.min(y0, c.y - c.r - 26);
          y1 = Math.max(y1, c.y + c.r + 26);
        }
      } else {
        const R = st.spiral.R * 1.08;
        x0 = -R;
        x1 = R;
        y0 = -R * 0.62;
        y1 = R * 0.62;
      }
      b = { x0, y0, x1, y1 };
    }
    const k = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM * 0.2, Math.min((w - 32) / (b.x1 - b.x0), (h - 40) / (b.y1 - b.y0))));
    s.camTo = { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2, k };
    if (!s.fitted || state.current.reduced) s.cam = { ...s.camTo };
    s.fitted = true;
    s.wake();
  }, []);
  const fitAll = useCallback(() => fitTo(null), [fitTo]);
  const flyToCluster = useCallback(
    (name: string) => {
      const c = state.current.clusters.find((x) => x.name === name);
      if (c) fitTo({ x0: c.x - c.r * 1.25, y0: c.y - c.r * 1.25 - 20, x1: c.x + c.r * 1.25, y1: c.y + c.r * 1.25 });
    },
    [fitTo],
  );

  // Grouping change: new targets, refit, clear the cluster.
  useEffect(() => {
    fitAll();
  }, [layout, fitAll]);

  // The loop.
  useEffect(() => {
    const stage = stageRef.current;
    const cv = canvasRef.current;
    if (!stage || !cv) return;
    const s = sim.current;
    if (s.px.length !== n) {
      s.px = new Float32Array(n);
      s.py = new Float32Array(n);
      s.vx = new Float32Array(n);
      s.vy = new Float32Array(n);
      const { rr, th } = state.current.spiral;
      for (let i = 0; i < n; i++) {
        s.px[i] = Math.cos(th[i]) * rr[i];
        s.py[i] = Math.sin(th[i]) * rr[i] * 0.55;
      }
    }
    let raf = 0;
    let visible = false;
    let last = 0;
    let frame = 0;

    const readColors = () => {
      const probe = document.createElement("span");
      stage.appendChild(probe);
      const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      const out: Record<string, string> = {};
      for (const [k, css] of [...TRENDS.map((t) => [t, TREND_CSS[t]] as const), ["ring", "var(--foreground)"] as const, ["fg", "var(--muted-foreground)"] as const]) {
        probe.style.color = css;
        const c = getComputedStyle(probe).color;
        if (ctx) {
          ctx.clearRect(0, 0, 1, 1);
          ctx.fillStyle = "#000";
          ctx.fillStyle = c;
          ctx.fillRect(0, 0, 1, 1);
          const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
          out[k] = `rgba(${r}, ${g}, ${b}, ${(a / 255).toFixed(3)})`;
        } else out[k] = c;
      }
      probe.remove();
      s.colors = out;
    };

    const resize = () => {
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      s.size = { w, h, dpr };
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      const name = state.current.cluster;
      if (name) flyToCluster(name);
      else fitTo(null);
      s.wake();
    };

    const step = (dt: number) => {
      const st = state.current;
      let moving = false;
      if (!st.grouped && !st.reduced) s.time += dt;
      const { tx, ty } = st.layout;
      const { rr, th } = st.spiral;
      const R = st.spiral.R;
      for (let i = 0; i < n; i++) {
        let gx: number;
        let gy: number;
        if (st.grouped) {
          gx = tx[i];
          gy = ty[i];
        } else {
          // Inner dots turn faster than outer ones, so the arms wind slowly.
          const a = th[i] + (0.05 / (0.25 + rr[i] / R)) * s.time;
          gx = Math.cos(a) * rr[i];
          gy = Math.sin(a) * rr[i] * 0.55;
        }
        if (st.reduced) {
          s.px[i] = gx;
          s.py[i] = gy;
          continue;
        }
        const ax = (gx - s.px[i]) * 48 - s.vx[i] * 11;
        const ay = (gy - s.py[i]) * 48 - s.vy[i] * 11;
        s.vx[i] += ax * dt;
        s.vy[i] += ay * dt;
        s.px[i] += s.vx[i] * dt;
        s.py[i] += s.vy[i] * dt;
        if (Math.abs(s.vx[i]) + Math.abs(s.vy[i]) > 0.5 || Math.abs(gx - s.px[i]) + Math.abs(gy - s.py[i]) > 0.3) moving = true;
      }
      const c = s.cam;
      const t = s.camTo;
      const e = st.reduced ? 1 : 1 - Math.exp(-dt * 7);
      c.x += (t.x - c.x) * e;
      c.y += (t.y - c.y) * e;
      c.k *= Math.pow(t.k / c.k, e);
      if (Math.abs(t.x - c.x) * c.k + Math.abs(t.y - c.y) * c.k > 0.3 || Math.abs(Math.log(t.k / c.k)) > 0.002) moving = true;
      return moving || (!st.grouped && !st.reduced);
    };

    const draw = () => {
      const ctx = cv.getContext("2d");
      const { w, h, dpr } = s.size;
      if (!ctx || !w) return;
      const st = state.current;
      const { x: cx, y: cy, k } = s.cam;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * (w / 2 - cx * k), dpr * (h / 2 - cy * k));
      const inCluster = st.cluster ? new Set(st.clusters.find((c) => c.name === st.cluster)?.ids ?? []) : null;
      // One path per trend and dim state.
      for (const dim of [true, false]) {
        for (const tr of TRENDS) {
          ctx.beginPath();
          let any = false;
          for (let i = 0; i < n; i++) {
            const cu = st.customers[i];
            if (cu.trend !== tr) continue;
            const faded = (st.highlight && st.highlight !== tr) || (inCluster && !inCluster.has(i));
            if (!!faded !== dim) continue;
            const r = st.radii[i];
            ctx.moveTo(s.px[i] + r, s.py[i]);
            ctx.arc(s.px[i], s.py[i], r, 0, Math.PI * 2);
            any = true;
          }
          if (!any) continue;
          ctx.globalAlpha = dim ? 0.16 : tr === "flat" ? 0.9 : 0.82;
          ctx.fillStyle = s.colors[tr];
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      for (const i of [s.hover, st.picked ?? -1]) {
        if (i < 0 || i >= n) continue;
        ctx.beginPath();
        ctx.arc(s.px[i], s.py[i], st.radii[i] + 2.5 / k, 0, Math.PI * 2);
        ctx.lineWidth = 1.6 / k;
        ctx.strokeStyle = s.colors.ring;
        ctx.stroke();
      }
      // Cluster labels and the tooltip are HTML; place them here, in screen px.
      // Labels go above their cluster; one that would overlap a bigger cluster's label moves below, else it hides.
      const placed: { l: number; t: number; r: number; b: number }[] = [];
      const byspend = st.clusters.map((c, i) => ({ c, i })).sort((a, b) => b.c.spend - a.c.spend);
      for (const { c, i } of byspend) {
        const el = labelRefs.current[i];
        if (!el) continue;
        const lw = el.offsetWidth;
        const lh = el.offsetHeight;
        const x = w / 2 + (c.x - cx) * k;
        const above = h / 2 + (c.y - c.r - cy) * k - 6 - lh;
        const below = h / 2 + (c.y + c.r - cy) * k + 6;
        const hit = (t: number) => placed.some((q) => x - lw / 2 < q.r && x + lw / 2 > q.l && t < q.b && t + lh > q.t);
        const top = !hit(above) ? above : !hit(below) ? below : null;
        el.style.visibility = top === null ? "hidden" : "visible";
        if (top === null) continue;
        placed.push({ l: x - lw / 2 - 4, t: top, r: x + lw / 2 + 4, b: top + lh });
        el.style.transform = `translate(${(x - lw / 2).toFixed(1)}px, ${top.toFixed(1)}px)`;
      }
      const tip = tipRef.current;
      const ti = s.hover >= 0 ? s.hover : -1;
      if (tip && ti >= 0) {
        const x = w / 2 + (s.px[ti] - cx) * k;
        const y = h / 2 + (s.py[ti] - cy) * k;
        const flip = x > w - 190;
        tip.style.transform = `translate(${(flip ? x - 12 : x + 12).toFixed(1)}px, ${(y - 12).toFixed(1)}px) translate(${flip ? "-100%" : "0"}, -100%)`;
      }
    };

    const loop = (t: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      const dt = Math.min(0.064, last ? (t - last) / 1000 : 0.016);
      last = t;
      if (frame++ === 0) readColors();
      const more = step(dt);
      draw();
      if (more) raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (raf || !visible || document.hidden) return;
      last = 0;
      raf = requestAnimationFrame(loop);
    };
    s.wake = start;
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    });
    io.observe(stage);
    const onVis = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else start();
    };
    document.addEventListener("visibilitychange", onVis);
    const ro = new ResizeObserver(resize);
    ro.observe(stage);
    // All of it on paper, and back on screen the view that was there.
    const seen = () => ({ cam: { ...s.cam }, camTo: { ...s.camTo } });
    let view = seen();
    const offPaper = onPaper(
      (paper) => {
        if (paper) view = seen();
        resize();
        Object.assign(s, paper ? { cam: { ...s.camTo } } : view);
        draw();
      },
      () => cv,
    );
    resize();
    const mo = new MutationObserver(() => {
      frame = 0;
      start();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style"] });
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      offPaper();
      mo.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      s.wake = () => {};
    };
  }, [n, fitTo, flyToCluster]);

  // Zoom state for the controls and touch behaviour, sampled when the camera target changes.
  const zoomBy = (f: number) => {
    const s = sim.current;
    s.camTo = { ...s.camTo, k: Math.min(MAX_ZOOM, Math.max(MIN_ZOOM * 0.2, s.camTo.k * f)) };
    if (state.current.reduced) s.cam = { ...s.camTo };
    setZoomed(f > 1 || zoomed);
    s.wake();
  };

  const pickCustomer = (i: number | null, fly = true) => {
    setPicked(i);
    const c = i === null ? null : customers[i];
    onSelectCustomer?.(c);
    if (c && i !== null) {
      setAnnounce(`${c.name}: ${formatMoney(c.spend)} a month, ${c.tier}, ${c.market}, ${TREND_LABEL[c.trend].toLowerCase()}.`);
      if (fly) {
        const s = sim.current;
        const r = radii[i] * 9;
        fitTo({ x0: s.px[i] - r, y0: s.py[i] - r, x1: s.px[i] + r, y1: s.py[i] + r });
        setZoomed(true);
      }
    }
  };

  const pickCluster = (name: string | null) => {
    setCluster(name);
    setPicked(null);
    setHighlight(null);
    const c = clusters.find((x) => x.name === name);
    if (c) {
      flyToCluster(c.name);
      setZoomed(true);
      const shrink = c.ids.filter((i) => customers[i].trend === "shrinking").reduce((a, i) => a + customers[i].spend, 0);
      setAnnounce(`${c.name}: ${formatMoney(c.spend)} a month from ${int.format(c.ids.length)} customers, ${Math.round((shrink / (c.spend || 1)) * 100)}% of it shrinking.`);
    } else {
      fitAll();
      setZoomed(false);
    }
  };

  const changeGrouping = (id: string) => {
    if (id === groupId) return;
    setGroupId(id);
    setCluster(null);
    setPicked(null);
    setHighlight(null);
    setZoomed(false);
    const g = groupings.find((x) => x.id === id);
    setAnnounce(g?.key ? `Grouped by ${g.label.toLowerCase()}.` : "All customers in one spiral.");
  };

  // Pointer: drag to pan, hover for the tooltip, click to pick, double-click a cluster to go in.
  const drag = useRef<{ x: number; y: number; moved: number; id: number } | null>(null);
  const [hoverInfo, setHoverInfo] = useState<number>(-1);
  const toWorld = (e: { clientX: number; clientY: number }) => {
    const s = sim.current;
    const b = stageRef.current!.getBoundingClientRect();
    return [(e.clientX - b.left - s.size.w / 2) / s.cam.k + s.cam.x, (e.clientY - b.top - s.size.h / 2) / s.cam.k + s.cam.y] as const;
  };
  const dotAt = (wx: number, wy: number) => {
    const s = sim.current;
    let best = -1;
    let bestD = Infinity;
    const slack = 4 / s.cam.k;
    for (let i = 0; i < n; i++) {
      const d = Math.hypot(s.px[i] - wx, s.py[i] - wy);
      if (d < radii[i] + slack && d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return best;
  };
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    drag.current = { x: e.clientX, y: e.clientY, moved: 0, id: e.pointerId };
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const s = sim.current;
    const d = drag.current;
    if (d && d.id === e.pointerId) {
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      d.moved += Math.abs(dx) + Math.abs(dy);
      if (d.moved > 4) {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId);
        s.camTo = { ...s.camTo, x: s.camTo.x - dx / s.cam.k, y: s.camTo.y - dy / s.cam.k };
        s.cam = { ...s.cam, x: s.cam.x - dx / s.cam.k, y: s.cam.y - dy / s.cam.k };
        d.x = e.clientX;
        d.y = e.clientY;
        s.wake();
        return;
      }
    }
    if (e.pointerType !== "mouse") return;
    const [wx, wy] = toWorld(e);
    const i = dotAt(wx, wy);
    if (i !== s.hover) {
      s.hover = i;
      setHoverInfo(i);
      s.wake();
    }
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.id !== e.pointerId || d.moved > 4) return;
    const [wx, wy] = toWorld(e);
    const i = dotAt(wx, wy);
    if (i >= 0) pickCustomer(i, false);
  };
  const onDoubleClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    const [wx, wy] = toWorld(e);
    const c = clusters.find((x) => Math.hypot(x.x - wx, x.y - wy) < x.r + 12);
    if (c) pickCluster(c.name);
    else zoomBy(1.8);
  };
  // Only pinch (ctrlKey) or Ctrl + wheel zooms; plain scrolling keeps moving the page. A native, non-passive listener,
  // so the browser's own page zoom can be cancelled.
  const zoomRef = useRef(zoomBy);
  useEffect(() => {
    zoomRef.current = zoomBy;
  });
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      zoomRef.current(Math.exp(-e.deltaY * 0.01));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const ordered = useMemo(() => [...clusters].sort((a, b) => b.spend - a.spend), [clusters]);
  const onStageKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === "+" || e.key === "=") zoomBy(1.5);
    else if (e.key === "-" || e.key === "_") zoomBy(1 / 1.5);
    else if (e.key === "0" || e.key === "Home") {
      setCluster(null);
      setPicked(null);
      fitAll();
      setZoomed(false);
    } else if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && ordered.length) {
      const i = ordered.findIndex((c) => c.name === cluster);
      const next = ordered[(i + (e.key === "ArrowRight" ? 1 : -1) + ordered.length + (i < 0 && e.key === "ArrowLeft" ? 1 : 0)) % ordered.length];
      pickCluster(next.name);
    } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && cluster) {
      const ids = clusters.find((c) => c.name === cluster)?.ids ?? [];
      if (!ids.length) return;
      const at = picked === null ? -1 : ids.indexOf(picked);
      const j = Math.max(0, Math.min(ids.length - 1, at + (e.key === "ArrowDown" ? 1 : -1)));
      pickCustomer(ids[j]);
    } else return;
    e.preventDefault();
  };

  const onSectionKey = (e: ReactKeyboardEvent<HTMLElement>) => {
    if (e.key !== "Escape" || e.defaultPrevented) return;
    if (picked !== null) {
      pickCustomer(null);
      if (cluster) flyToCluster(cluster);
      else fitAll();
    } else if (cluster) {
      const inPanel = (document.activeElement as HTMLElement | null)?.closest("[data-su-galaxy-list]");
      const name = cluster;
      pickCluster(null);
      // The customer list is about to go: hand focus to the cluster's own row.
      if (inPanel) requestAnimationFrame(() => rowRefs.current.get(name)?.focus());
    } else if (highlight) setHighlight(null);
    else {
      fitAll();
      setZoomed(false);
    }
    e.preventDefault();
  };

  // Totals for the scope on screen.
  const scopeIds = useMemo(() => (cluster ? (clusters.find((c) => c.name === cluster)?.ids ?? []) : customers.map((_, i) => i)), [cluster, clusters, customers]);
  const sumBy = (ids: number[], tr?: GalaxyTrend) => ids.reduce((a, i) => (tr && customers[i].trend !== tr ? a : a + customers[i].spend), 0);
  const total = sumBy(scopeIds);
  const rows = grouping?.key
    ? clusters.map((c) => ({ id: c.name, name: c.name, ids: c.ids }))
    : TRENDS.map((t) => ({ id: t, name: TREND_LABEL[t], ids: customers.map((_, i) => i).filter((i) => customers[i].trend === t) }));
  const topRow = Math.max(1, ...rows.map((r) => sumBy(r.ids)));
  const top = cluster ? scopeIds.slice(0, 5) : [];
  const pickedC = picked !== null ? customers[picked] : null;
  const hovered = hoverInfo >= 0 && hoverInfo < n ? customers[hoverInfo] : null;

  const ctrl = cn("grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground", focusRing);
  return (
    <section aria-labelledby={`${uid}-title`} onKeyDown={onSectionKey} className={cn("@container w-full", className)}>
      <div className="overflow-hidden rounded-2xl border bg-card">
        <div className="flex flex-col gap-3 border-b px-4 py-4 sm:px-5">
          <div>
            <h3 id={`${uid}-title`} className="text-[15px] font-semibold tracking-tight">
              {title}
            </h3>
            <p className="mt-0.5 text-[12.5px] text-muted-foreground">
              {description} {int.format(n)} customers.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <SegmentedControl aria-label="Group by" size="sm" value={groupId} onValueChange={changeGrouping} options={groupings.map((g) => ({ value: g.id, label: g.label }))} />
            <ul aria-label="Colour key" className="flex flex-wrap gap-x-3 gap-y-1 text-[11.5px] text-muted-foreground">
              {TRENDS.map((t) => (
                <li key={t} className="inline-flex items-center gap-1.5">
                  <span aria-hidden="true" className="size-2 rounded-full" style={{ background: TREND_CSS[t] }} />
                  {TREND_LABEL[t]}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="grid grid-cols-1 @[880px]:grid-cols-[minmax(0,1fr)_300px]">
          <div className="relative border-b @[880px]:border-r @[880px]:border-b-0">
            <div
              ref={stageRef}
              tabIndex={0}
              role="application"
              aria-roledescription="customer map"
              aria-label={`${title}: ${int.format(n)} customers, ${formatMoney(customers.reduce((a, c) => a + c.spend, 0))} a month${grouping?.key ? `, grouped by ${grouping.label.toLowerCase()}` : ""}.`}
              aria-describedby={`${uid}-keys`}
              onKeyDown={onStageKey}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={() => (drag.current = null)}
              onPointerLeave={() => {
                sim.current.hover = -1;
                setHoverInfo(-1);
                sim.current.wake();
              }}
              onDoubleClick={onDoubleClick}
              className={cn("relative h-[480px] cursor-grab overflow-hidden outline-none select-none active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset @max-[620px]:h-[420px] @[880px]:h-full @[880px]:min-h-[480px]", zoomed ? "touch-none" : "touch-pan-y")}
            >
              <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 size-full" />
              {clusters.map((c, i) => (
                <div
                  key={c.name}
                  aria-hidden="true"
                  ref={(el) => {
                    labelRefs.current[i] = el;
                  }}
                  className={cn("pointer-events-none absolute top-0 left-0 text-center whitespace-nowrap transition-opacity duration-(--su-dur)", cluster && cluster !== c.name && "opacity-30")}
                >
                  <span className="block text-[12px] font-medium text-foreground">{c.name}</span>
                  <span className="block text-[11px] text-muted-foreground tabular-nums">{formatMoney(c.spend)}</span>
                </div>
              ))}
              <div ref={tipRef} aria-hidden="true" className={cn("pointer-events-none absolute top-0 left-0 w-max max-w-[220px] rounded-lg border bg-popover px-2.5 py-1.5 text-[12px] text-popover-foreground shadow-md", !hovered && "hidden")}>
                {hovered && (
                  <>
                    <span className="block font-medium">{hovered.name}</span>
                    <span className="block text-muted-foreground tabular-nums">
                      {formatMoney(hovered.spend)} a month · {hovered.tier}
                    </span>
                    <span className="block text-muted-foreground">
                      {hovered.market} · {TREND_LABEL[hovered.trend]}
                    </span>
                  </>
                )}
              </div>
            </div>
            <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-end justify-between gap-3">
              <p id={`${uid}-keys`} className="max-w-[40ch] text-[11.5px] text-muted-foreground @max-[620px]:sr-only">
                Ctrl + wheel or a pinch zooms; double-click a group to open it. Keys: ← → groups, ↑ ↓ customers, + −, 0, Esc.
              </p>
              <div className="pointer-events-auto flex items-center gap-0.5 rounded-xl border bg-background/90 p-0.5 shadow-xs">
                <button type="button" aria-label="Zoom out" onClick={() => zoomBy(1 / 1.5)} className={ctrl}>
                  <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
                    <path d="M3.5 8h9" />
                  </svg>
                </button>
                <button type="button" aria-label="Zoom in" onClick={() => zoomBy(1.5)} className={ctrl}>
                  <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
                    <path d="M3.5 8h9M8 3.5v9" />
                  </svg>
                </button>
                <button
                  type="button"
                  aria-label="Fit everything"
                  onClick={() => {
                    setCluster(null);
                    setPicked(null);
                    fitAll();
                    setZoomed(false);
                  }}
                  className={ctrl}
                >
                  <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
          <div className="flex min-w-0 flex-col gap-4 p-4 sm:p-5">
            <div>
              <p className="text-[12px] text-muted-foreground">
                {cluster ?? (highlight ? `${TREND_LABEL[highlight]} customers` : "All customers")}, {int.format(highlight && !cluster ? scopeIds.filter((i) => customers[i].trend === highlight).length : scopeIds.length)} of them
              </p>
              <p className="mt-1 flex items-baseline gap-1.5">
                <span className="text-[26px] leading-none font-semibold tracking-tight tabular-nums">{formatMoney(highlight && !cluster ? sumBy(scopeIds, highlight) : total)}</span>
                <span className="text-[12px] text-muted-foreground">a month</span>
              </p>
              {(() => {
                const net = sumBy(scopeIds, "growing") - sumBy(scopeIds, "shrinking");
                return (
                  <p className="mt-2 text-[12.5px] text-muted-foreground">
                    <span className="font-medium text-foreground tabular-nums">{formatMoney(sumBy(scopeIds, "growing"))}</span> rising against <span className="font-medium text-foreground tabular-nums">{formatMoney(sumBy(scopeIds, "shrinking"))}</span> falling: {net >= 0 ? "net up" : "net down"} <span className={cn("font-medium tabular-nums", net >= 0 ? STATE_TEXT.finished : STATE_TEXT.failed)}>{formatMoney(Math.abs(net))}</span>.
                  </p>
                );
              })()}
            </div>
            <div className="border-t pt-4">
              <h4 className="mb-1.5 text-[12px] font-medium text-muted-foreground">{grouping?.key ? `Spend by ${grouping.label.toLowerCase()}` : "Spend by trend"}</h4>
              <ul className="-mx-1.5 grid gap-0.5">
                {rows.map((r) => {
                  const spend = sumBy(r.ids);
                  const on = grouping?.key ? cluster === r.id : highlight === r.id;
                  const shrink = sumBy(r.ids, "shrinking");
                  return (
                    <li key={r.id}>
                      <button
                        type="button"
                        ref={(el) => {
                          if (el) rowRefs.current.set(r.id, el);
                          else rowRefs.current.delete(r.id);
                        }}
                        aria-pressed={on}
                        aria-label={`${r.name}: ${formatMoney(spend)} a month, ${int.format(r.ids.length)} customers, ${Math.round((shrink / (spend || 1)) * 100)}% shrinking`}
                        onClick={() => {
                          if (grouping?.key) pickCluster(on ? null : r.id);
                          else {
                            const next = on ? null : (r.id as GalaxyTrend);
                            setHighlight(next);
                            setAnnounce(next ? `Showing ${TREND_LABEL[next].toLowerCase()} customers: ${formatMoney(spend)} a month.` : "Showing all customers.");
                          }
                        }}
                        className={cn("grid w-full grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 rounded-lg px-1.5 py-1.5 text-left text-[13px] transition-colors duration-(--su-dur-fast) hover:bg-muted", on && "bg-muted", focusRing)}
                      >
                        <span className="truncate font-medium">{r.name}</span>
                        <span className="tabular-nums">{formatMoney(spend)}</span>
                        <span aria-hidden="true" className="col-span-2 mt-1.5 flex h-1.5 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)]" style={{ width: `${Math.max(4, (spend / topRow) * 100).toFixed(2)}%` }}>
                          {TRENDS.map((t) => {
                            const part = sumBy(r.ids, t);
                            return part > 0 ? <span key={t} className="h-full" style={{ width: `${((part / (spend || 1)) * 100).toFixed(2)}%`, background: TREND_CSS[t] }} /> : null;
                          })}
                        </span>
                        <span className="col-span-2 mt-1 text-[11.5px] text-muted-foreground tabular-nums">
                          {int.format(r.ids.length)} customers · {Math.round((shrink / (spend || 1)) * 100)}% shrinking
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
            {cluster && (
              <div className="border-t pt-4" data-su-galaxy-list="">
                <h4 className="mb-1.5 text-[12px] font-medium text-muted-foreground">Biggest in {cluster}</h4>
                <ul className="-mx-1.5 grid gap-0.5">
                  {top.map((i) => {
                    const c = customers[i];
                    return (
                      <li key={c.id}>
                        <button
                          type="button"
                          aria-pressed={picked === i}
                          onClick={() => pickCustomer(picked === i ? null : i)}
                          className={cn("flex w-full items-center gap-2 rounded-lg px-1.5 py-1.5 text-left text-[13px] hover:bg-muted", picked === i && "bg-muted", focusRing)}
                        >
                          <span aria-hidden="true" className="size-2 flex-none rounded-full" style={{ background: TREND_CSS[c.trend] }} />
                          <span className="min-w-0 flex-1 truncate">{c.name}</span>
                          <span className="text-muted-foreground tabular-nums">{formatMoney(c.spend)}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
            {pickedC && (
              <div className="rounded-xl border p-3 text-[12.5px]">
                <p className="font-medium">{pickedC.name}</p>
                <p className="mt-0.5 text-muted-foreground">
                  {pickedC.tier} · {pickedC.market} · customer since {pickedC.since}
                </p>
                <p className="mt-2 flex items-baseline justify-between gap-2">
                  <span className="text-[17px] font-semibold tabular-nums">{formatMoney(pickedC.spend)}</span>
                  <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <span aria-hidden="true" className="size-2 rounded-full" style={{ background: TREND_CSS[pickedC.trend] }} />
                    {TREND_LABEL[pickedC.trend]}
                  </span>
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
    </section>
  );
}

export default CustomerGalaxy;
