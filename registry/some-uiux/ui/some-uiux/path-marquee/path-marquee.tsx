"use client";
/** @registry name="path-marquee" type="ui" title="Path Marquee" description="Any cards, images or chips looping along a curve: a wave, an arc, an oval or an SVG path of your own. Items keep their own size and spacing, turn with the curve or stay upright, and on an oval the near side comes forward. A visible Pause button, pause on hover and focus, offscreen and in hidden tabs; reduced motion lays the items still along the curve." */
/* Adapted from danielpetho/fancy (MIT, © 2024 Daniel Petho) src/fancy/components/blocks/marquee-along-svg-path.tsx @adde0de. */

import { Children, useCallback, useEffect, useLayoutEffect, useRef, useState, type FocusEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { MarqueeToggle } from "@/components/ui/some-uiux/marquee/marquee";

export type PathMarqueeShape = "wave" | "arc" | "oval";

/** Ready-made curves, each with the viewBox it was drawn in. The oval is closed, so its loop has no ends. */
export const PATH_MARQUEE_SHAPES: Record<PathMarqueeShape, { d: string; viewBox: string }> = {
  wave: { d: "M 0 150 C 150 60, 270 60, 400 135 S 650 215, 800 120", viewBox: "0 0 800 280" },
  arc: { d: "M 0 250 Q 400 -50 800 250", viewBox: "0 0 800 260" },
  oval: { d: "M 400 40 A 340 110 0 1 1 399.9 40 Z", viewBox: "0 0 800 300" },
};

export interface PathMarqueeProps {
  /** The things to loop: cards, images, chips. Each child is one item. */
  children: ReactNode;
  /** A ready-made curve. Default "wave". Ignored when `path` is set. */
  shape?: PathMarqueeShape;
  /** Your own SVG path data in `viewBox` units. A path that ends with Z is closed: the loop has no ends. */
  path?: string;
  /** The coordinate box of `path`; the marquee takes its aspect ratio. Default "0 0 800 280". */
  viewBox?: string;
  /** Steady speed in px per second along the curve. Default 40. */
  speed?: number;
  /** Travel toward the start of the curve instead of its end. */
  reverse?: boolean;
  /** Space between items along the curve, in px. Default 24. */
  gap?: number;
  /** Turn each item with the curve, never past sideways, so nothing hangs upside down. Default true; false keeps them upright. */
  rotate?: boolean;
  /** Items lower in the box come forward: larger and on top. Suits an oval seen from above. Default false. */
  depth?: boolean;
  /** On an open curve, items fade into the left and right edges of the box (a mask, so their text never sits half-faded). Default true. */
  fade?: boolean;
  /** Draw the curve in a faint stroke. */
  showPath?: boolean;
  /** Pause while a mouse or pen is over it. Default true. Focus inside always pauses. */
  pauseOnHover?: boolean;
  /** Hold the loop where it is (a controlled pause). The Pause button toggles its own state when this is not set. */
  paused?: boolean;
  /** Lay the items still along the curve, one of each (reduced motion does this on its own). */
  still?: boolean;
  /** The Pause button: "end" (above, right, default), "start" (above, left) or false for none. Without one, give people another way to stop the loop. */
  controls?: "start" | "end" | false;
  /** What the Pause button's screen-reader name says is paused: "Pause gallery". Default "marquee". */
  controlsLabel?: string;
  /** Render the items as a list (ul > li) so a screen reader counts them. Default false. */
  list?: boolean;
  /** Names the group for a screen reader. */
  label?: string;
  className?: string;
  /** Classes for the drawn curve (stroke colour, dash). */
  pathClassName?: string;
}

/** Points sampled along the curve; the layout walks this polyline, so a frame costs no SVG geometry calls. */
const SAMPLES = 480;
/** How long focusing an item takes to glide it to the middle of the curve. */
const BRING_MS = 420;

const wrap = (v: number, m: number) => ((v % m) + m) % m;
/** The soft sides of an open curve: items fade into the box's left and right edges. */
const EDGE_FADE = "linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent)";

interface Geometry {
  /** Polyline in px: x, y pairs. */
  pts: Float32Array;
  /** Length in px up to each point. */
  cum: Float32Array;
  length: number;
  yMin: number;
  yMax: number;
  closed: boolean;
  /** Width of each item, in px. */
  widths: number[];
  /** One set of items with its gaps, in px. */
  unit: number;
  /** Scale that fits one set round a closed curve that is too short for it (1 otherwise). */
  shrink: number;
}

/** Position and heading at `s` px along the polyline. Past the ends of an open curve it carries on along the end tangent. */
function pointAt(g: Geometry, s: number): { x: number; y: number; a: number } {
  const { pts, cum, length } = g;
  const n = cum.length;
  if (n < 2) return { x: 0, y: 0, a: 0 };
  let i: number;
  if (s <= 0) i = 0;
  else if (s >= length) i = n - 2;
  else {
    // Binary search for the segment that holds s.
    let lo = 0;
    let hi = n - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if ((cum[mid] ?? 0) <= s) lo = mid;
      else hi = mid;
    }
    i = lo;
  }
  const x0 = pts[i * 2] ?? 0;
  const y0 = pts[i * 2 + 1] ?? 0;
  const x1 = pts[i * 2 + 2] ?? x0;
  const y1 = pts[i * 2 + 3] ?? y0;
  const seg = (cum[i + 1] ?? 0) - (cum[i] ?? 0) || 1;
  const t = (s - (cum[i] ?? 0)) / seg;
  return { x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, a: Math.atan2(y1 - y0, x1 - x0) };
}

/**
 * Items looping along a curve. One set of your items (and as many copies as the curve needs) is laid along the path
 * by their own widths plus `gap`, so nothing overlaps at any size: a phone simply shows fewer of them. A single frame
 * loop moves an offset and writes each item's transform from a sampled polyline. On a closed curve the spacing
 * stretches a little so a whole number of sets meets itself without a seam; on an open curve items fade at the ends.
 * Only the first set is read by screen readers and reached with Tab; focusing an item pauses the loop and glides
 * that item to the middle of the curve. Hover, the Pause button, offscreen and hidden tabs hold the loop; reduced
 * motion lays one set still along the curve.
 */
export function PathMarquee({
  children,
  shape = "wave",
  path,
  viewBox,
  speed = 40,
  reverse = false,
  gap = 24,
  rotate = true,
  depth = false,
  fade = true,
  showPath = false,
  pauseOnHover = true,
  paused,
  still: stillProp,
  controls = "end",
  controlsLabel = "marquee",
  list = false,
  label,
  className,
  pathClassName,
}: PathMarqueeProps) {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const curve = useRef<SVGPathElement>(null);
  const slots = useRef<(HTMLElement | null)[]>([]);
  const [userPaused, setUserPaused] = useState(false);
  const { live, reduced } = useLive(root, paused || userPaused);
  const still = reduced || Boolean(stillProp);
  const items = Children.toArray(children);
  const count = items.length;
  const d = path ?? PATH_MARQUEE_SHAPES[shape].d;
  const box = viewBox ?? (path ? "0 0 800 280" : PATH_MARQUEE_SHAPES[shape].viewBox);
  const [, , vbW = 800, vbH = 280] = box.split(/[\s,]+/).map(Number);
  const [copies, setCopies] = useState(1);
  // Still, with a set longer than the curve (a phone): the items wrap in rows instead of piling up past its ends.
  const [flow, setFlow] = useState(false);
  const sets = still ? 1 : copies;

  const geo = useRef<Geometry | null>(null);
  const offset = useRef(0);
  const hold = useRef({ hover: false, focus: false });
  const bring = useRef<{ from: number; to: number; t0: number } | null>(null);
  const flowing = still && flow;
  const cfg = useRef({ speed, reverse, gap, rotate, depth, fade, still, sets, count, flow: flowing });
  // Restarts the frame loop after it stopped itself (held, or speed 0); a no-op while it runs or is off.
  const wake = useRef(() => {});
  useLayoutEffect(() => {
    cfg.current = { speed, reverse, gap, rotate, depth, fade, still, sets, count, flow: flowing };
    wake.current();
  });

  /** Where slot `j` sits along the loop's cycle before the offset, and the cycle's length. */
  const layoutOf = (g: Geometry) => {
    const c = cfg.current;
    const n = c.count;
    const firstStarts: number[] = [];
    let acc = 0;
    for (let i = 0; i < n; i++) {
      firstStarts.push(acc + (g.widths[i] ?? 0) / 2);
      acc += (g.widths[i] ?? 0) + c.gap;
    }
    if (c.still) {
      // One set, centred on the curve; on a closed curve, evenly around it.
      if (g.closed) return { base: firstStarts.map((_, i) => (g.length * i) / Math.max(1, n)), cycle: g.length, pad: 0 };
      const span = g.unit - c.gap;
      const start = (g.length - span) / 2;
      return { base: firstStarts, cycle: Infinity, pad: -start };
    }
    const stretch = g.closed ? g.length / Math.max(1, c.sets * g.unit) : 1;
    const base: number[] = [];
    for (let s = 0; s < c.sets; s++) for (let i = 0; i < n; i++) base.push((s * g.unit + (firstStarts[i] ?? 0)) * stretch);
    const cycle = g.closed ? g.length : c.sets * g.unit;
    // An open curve's loop is longer than the curve; centring it lets items come in before the start and leave past the end.
    return { base, cycle, pad: g.closed ? 0 : (cycle - g.length) / 2 };
  };

  const paint = useCallback(() => {
    const g = geo.current;
    if (!g || !g.length) return;
    const c = cfg.current;
    if (c.flow) {
      for (const el of slots.current) {
        if (!el) continue;
        el.style.transform = "";
        el.style.opacity = "";
        el.style.zIndex = "";
        el.style.pointerEvents = "";
        el.style.visibility = "";
      }
      return;
    }
    const { base, cycle, pad } = layoutOf(g);
    const ySpan = g.yMax - g.yMin || 1;
    for (let j = 0; j < base.length; j++) {
      const el = slots.current[j];
      if (!el) continue;
      const w = g.widths[j % Math.max(1, c.count)] ?? 0;
      const raw = (base[j] ?? 0) + (c.still ? 0 : offset.current);
      const s = Number.isFinite(cycle) ? wrap(raw, cycle) - pad : raw - pad;
      // Past the ends of an open curve an item is switched off, never half-faded (half-faded text fails contrast checks);
      // the soft edge comes from the stage's mask instead.
      const o = !g.closed && (s < -w / 2 || s > g.length + w / 2) ? 0 : 1;
      // The heading folded into -90°…90° (asin of sin is continuous): an item on the far side of an oval, or on a curve
      // drawn right to left, turns with it without ever standing upside down.
      const p = pointAt(g, g.closed ? wrap(s, g.length) : s);
      const k = c.depth ? (p.y - g.yMin) / ySpan : 1;
      const scale = (c.depth ? 0.74 + 0.26 * k : 1) * g.shrink;
      el.style.transform = `translate(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px) translate(-50%, -50%)${c.rotate ? ` rotate(${((Math.asin(Math.sin(p.a)) * 180) / Math.PI).toFixed(2)}deg)` : ""}${scale !== 1 ? ` scale(${scale.toFixed(3)})` : ""}`;
      el.style.opacity = o ? "" : "0";
      el.style.zIndex = c.depth ? String(Math.round(k * 100)) : "";
      // Opacity only: a faded item stays in the accessibility tree and in the Tab order (focus brings it to the middle).
      el.style.pointerEvents = o ? "" : "none";
      el.style.visibility = "";
    }
  }, []);

  // Sample the curve in px and measure one set of items. Runs on resize, on new items and when the fonts load.
  const measure = useCallback(() => {
    const st = stage.current;
    const p = curve.current;
    if (!st || !p) return;
    const W = st.clientWidth;
    let total = 0;
    try {
      total = p.getTotalLength();
    } catch {
      return;
    }
    if (!W || !total) return;
    const [x0 = 0, y0 = 0, bw = 800, bh = 280] = (p.ownerSVGElement?.getAttribute("viewBox") ?? "").split(/[\s,]+/).map(Number);
    const c = cfg.current;
    const closed = /z\s*$/i.test(p.getAttribute("d")?.trim() ?? "");
    const widths = Array.from({ length: c.count }, (_, i) => slots.current[i]?.offsetWidth ?? 0);
    const unit = widths.reduce((a, w) => a + w + c.gap, 0) || 1;
    const maxW = Math.max(0, ...widths);
    // How far an item hangs past the curve: its diagonal when it turns, half its height when it stays upright.
    const reach = Math.max(
      0,
      ...widths.map((w, i) => {
        const h = slots.current[i]?.offsetHeight ?? 0;
        return c.rotate ? Math.hypot(w, h) / 2 : h / 2;
      }),
    );
    const H = W * ((bh || 280) / (bw || 800));
    const raw = new Float32Array(SAMPLES * 2);
    let vx0 = Infinity;
    let vx1 = -Infinity;
    let vy0 = Infinity;
    let vy1 = -Infinity;
    for (let i = 0; i < SAMPLES; i++) {
      const q = p.getPointAtLength((total * i) / (SAMPLES - 1));
      raw[i * 2] = q.x;
      raw[i * 2 + 1] = q.y;
      vx0 = Math.min(vx0, q.x);
      vx1 = Math.max(vx1, q.x);
      vy0 = Math.min(vy0, q.y);
      vy1 = Math.max(vy1, q.y);
    }
    // One scale for both axes: the stage keeps the viewBox's aspect ratio. A closed curve has no ends to run off, so
    // it is drawn a little smaller and centred when its widest items would hang past the sides of the box.
    let k = W / (bw || 1);
    let ox = -x0 * k;
    let oy = -y0 * k;
    if (closed && vx1 > vx0) {
      k = Math.min(k, Math.max(0.05, (W - maxW) / (vx1 - vx0)));
      ox = (W - (vx1 - vx0) * k) / 2 - vx0 * k;
      oy = (H - (vy1 - vy0) * k) / 2 - vy0 * k;
    }
    // The drawn curve follows the same fit (its points are read before this transform, so sampling is unaffected).
    const s0 = W / (bw || 1);
    if (closed) p.setAttribute("transform", `translate(${(x0 + ox / s0).toFixed(3)} ${(y0 + oy / s0).toFixed(3)}) scale(${(k / s0).toFixed(5)})`);
    else p.removeAttribute("transform");
    const pts = new Float32Array(SAMPLES * 2);
    const cum = new Float32Array(SAMPLES);
    let yMin = Infinity;
    let yMax = -Infinity;
    for (let i = 0; i < SAMPLES; i++) {
      const x = (raw[i * 2] ?? 0) * k + ox;
      const y = (raw[i * 2 + 1] ?? 0) * k + oy;
      pts[i * 2] = x;
      pts[i * 2 + 1] = y;
      yMin = Math.min(yMin, y);
      yMax = Math.max(yMax, y);
      if (i) cum[i] = (cum[i - 1] ?? 0) + Math.hypot(x - (pts[i * 2 - 2] ?? 0), y - (pts[i * 2 - 1] ?? 0));
    }
    const length = cum[SAMPLES - 1] ?? 0;
    // A closed curve too short for one set shrinks the items until they fit round it.
    const shrink = closed ? Math.min(1, length / unit) : 1;
    geo.current = { pts, cum, length, yMin, yMax, closed, widths, unit, shrink };
    // Room above and below for the items that hang past the curve, so they never cover the Pause button or what follows.
    st.style.marginTop = c.flow ? "" : `${Math.max(0, reach * shrink - yMin).toFixed(1)}px`;
    st.style.marginBottom = c.flow ? "" : `${Math.max(0, yMax + reach * shrink - H).toFixed(1)}px`;
    const need = closed ? Math.max(1, Math.floor(length / unit)) : Math.max(1, Math.ceil((length + maxW * 2) / unit));
    setCopies((n) => (n === need ? n : need));
    const fits = closed || unit - c.gap <= length;
    setFlow(c.still && !fits);
    paint();
  }, [paint]);

  useLayoutEffect(() => {
    measure();
  }, [measure, d, box, count, gap, sets, still, rotate, depth, fade, flowing]);

  useEffect(() => {
    const st = stage.current;
    if (!st || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(st);
    for (let i = 0; i < count; i++) {
      const el = slots.current[i];
      if (el) ro.observe(el);
    }
    let gone = false;
    document.fonts?.ready.then(() => !gone && measure()).catch(() => {});
    return () => {
      gone = true;
      ro.disconnect();
    };
  }, [measure, count, sets]);

  // The loop: one offset, moved while live and not held by hover or focus. Steps are capped, so a tab that comes back
  // does not jump. While held (or at speed 0) it stops itself, and leaving, blur, a focus glide or a new speed wakes it.
  const running = live && !still;
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      raf = 0;
      const dt = Math.min(64, now - (last || now));
      last = now;
      const c = cfg.current;
      const b = bring.current;
      if (b) {
        const u = Math.min(1, (now - b.t0) / BRING_MS);
        const e = 1 - (1 - u) ** 3;
        offset.current = b.from + (b.to - b.from) * e;
        if (u >= 1) bring.current = null;
        paint();
      } else if (!hold.current.hover && !hold.current.focus && c.speed !== 0) {
        offset.current += ((c.reverse ? -1 : 1) * c.speed * dt) / 1000;
        paint();
      } else {
        last = 0;
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    wake.current = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    wake.current();
    return () => {
      cancelAnimationFrame(raf);
      wake.current = () => {};
    };
  }, [running, paint]);

  // Focus on an item holds the loop; focus on the Pause button does not, so Play works from the keyboard.
  const onFocus = (e: FocusEvent<HTMLDivElement>) => {
    const j = slots.current.findIndex((el) => el?.contains(e.target as Node));
    if (j < 0) {
      hold.current.focus = false;
      wake.current();
      return;
    }
    hold.current.focus = true;
    const g = geo.current;
    const c = cfg.current;
    if (!g || c.still) return;
    // Glide the focused item to the middle of the curve the short way round.
    const { base, cycle, pad } = layoutOf(g);
    const now = wrap((base[j] ?? 0) + offset.current, cycle) - pad;
    let delta = g.length / 2 - now;
    if (Math.abs(delta) > cycle / 2) delta -= Math.sign(delta) * cycle;
    if (Math.abs(delta) < 1) return;
    if (!running) {
      offset.current += delta;
      paint();
      return;
    }
    bring.current = { from: offset.current, to: offset.current + delta, t0: performance.now() };
    wake.current();
  };
  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (stage.current?.contains(e.relatedTarget as Node | null)) return;
    hold.current.focus = false;
    wake.current();
  };

  if (count === 0) return null;

  const Group = list ? "ul" : "div";
  const Item = list ? "li" : "div";
  const button = !still && controls && (
    <div className={cn("mb-2 flex flex-none", controls === "start" ? "justify-start" : "justify-end")}>
      <MarqueeToggle playing={!userPaused && !paused} onToggle={() => setUserPaused((p) => !p)} label={controlsLabel} />
    </div>
  );

  return (
    <div
      ref={root}
      data-slot="path-marquee"
      data-live={live}
      role={label ? "group" : undefined}
      aria-label={label}
      className={cn("relative min-w-0", className)}
      onFocus={onFocus}
      onBlur={onBlur}
    >
      {button}
      {/* Clipped sideways only: items fading at the ends never widen the page, and tall items can still rise above the curve. */}
      <div
        ref={stage}
        className="relative w-full overflow-x-clip"
        style={flowing ? undefined : { aspectRatio: `${vbW || 800} / ${vbH || 280}`, ...(fade && !still && !/z\s*$/i.test(d.trim()) ? { maskImage: EDGE_FADE, WebkitMaskImage: EDGE_FADE } : null) }}
        // Hover over the curve holds the loop; hovering the Pause button does not, so Play moves it at once.
        onPointerEnter={(e) => {
          if (pauseOnHover && e.pointerType !== "touch") hold.current.hover = true;
        }}
        onPointerLeave={() => {
          hold.current.hover = false;
          wake.current();
        }}
      >
        <svg aria-hidden="true" focusable="false" viewBox={box} preserveAspectRatio="none" className={cn("pointer-events-none absolute inset-0 size-full overflow-visible", flowing && "hidden")}>
          <path ref={curve} d={d} fill="none" stroke={showPath ? "currentColor" : "none"} strokeWidth={1.5} strokeDasharray={showPath ? "4 6" : undefined} vectorEffect="non-scaling-stroke" className={cn("text-border", pathClassName)} />
        </svg>
        <Group className={cn("m-0 list-none p-0", flowing ? "flex flex-wrap items-start justify-center" : "absolute inset-0")} style={flowing ? { gap } : undefined}>
          {Array.from({ length: sets }, (_, s) =>
            items.map((child, i) => {
              const j = s * count + i;
              const copy = s > 0;
              return (
                <Item
                  key={`${s}-${i}`}
                  ref={(el: HTMLElement | null) => void (slots.current[j] = el)}
                  aria-hidden={copy || undefined}
                  inert={copy || undefined}
                  // Before the first layout the items wait out of sight, so the server render never flashes them in a pile.
                  className={cn("w-max", !flowing && "absolute left-0 top-0 will-change-transform")}
                  style={{ visibility: "hidden" }}
                >
                  {child}
                </Item>
              );
            }),
          )}
        </Group>
      </div>
    </div>
  );
}

export default PathMarquee;
