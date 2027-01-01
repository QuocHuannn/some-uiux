"use client";
/** @registry name="topo-background" type="block" title="Topo Background" description="A living contour map: seeded terrain traced into contour lines that drift slowly, heavier index contours with elevation labels that keep clear of your copy, a hill that rises under the pointer and a ripple on click. Canvas, paused offscreen, still under reduced motion." */

// Adapted from kokonut-labs/kokonutui (MIT, © 2025 kokonutUI) components/kokonutui/topo-background.tsx @ade00ed.

import { useEffect, useRef } from "react";
import { useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { BackgroundFrame } from "@/components/ui/some-uiux/blocks/backgrounds/background-frame";
import { contentRects, fitCanvas, resolveRgba, watchContent, watchTheme } from "@/components/ui/some-uiux/blocks/backgrounds/bg-canvas";
import { densityScale, intensityScale, speedScale, tokenColor, type BackgroundProps } from "@/components/ui/some-uiux/blocks/backgrounds/bg-utils";
import { onPaper } from "@/lib/some-uiux/utils";

export interface TopoBackgroundProps extends BackgroundProps {
  /** Raise a hill under the pointer and send a ripple on click or tap. Default true. */
  interactive?: boolean;
  /** Print elevations on the index contours, as on a survey map. Default true. */
  labels?: boolean;
  /** Seed for the terrain, so a page always opens on the same map. Default 26. */
  seed?: number;
  /** Fade the lines out softly under your content (its lines of text, buttons and media). Default true. */
  clear?: boolean;
}

/** Distance between field samples in CSS px: contours are traced through this grid. */
const CELL = 12;
/** Width of a hill in the terrain, in px. */
const TERRAIN_SCALE = 360;
/** Every fifth line is an index contour, drawn heavier, as on a real map. */
const INDEX_EVERY = 5;
/** Height difference between two contour lines at medium density. */
const INTERVAL = 0.07;
/** The hill under the pointer: height in field units, spread (px), and how fast it follows and rises (per second). */
const HILL_HEIGHT = 0.5;
const HILL_SPREAD = 120;
const HILL_FOLLOW = 9;
const HILL_RISE = 5;
/** A click sends a short train of rings outwards through the terrain. */
const RIPPLE_MS = 1800;
const RIPPLE_SPEED = 0.24;
const RIPPLE_WIDTH = 42;
const RIPPLE_HEIGHT = 0.2;
const RIPPLE_WAVELENGTH = 96;
/** When only the drift moves, a frame every 33ms is plenty. */
const IDLE_FRAME_MS = 33;
/** Elevation labels: at most one per slot of this size (px), riding with the terrain; level n reads BASE + n × STEP. */
const LABEL_SPACING = 210;
const LABEL_BASE = 500;
const LABEL_STEP = 20;
/** Labels keep clear of the faded top and bottom edges, and of steep stretches. */
const LABEL_MARGIN = 0.16;
const MAX_LABEL_ANGLE = Math.PI / 3;
const LABEL_FONT = "500 10px ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif";

type Box = [number, number, number, number];

interface Label {
  x: number;
  y: number;
  angle: number;
  level: number;
  /** Squared distance to the slot's centre; the closest candidate wins. */
  score: number;
}

interface LabelSlots {
  drift: number;
  width: number;
  height: number;
  best: Map<number, Label>;
  /** Boxes covered by the content, where a number would read as noise. */
  avoid: Box[];
}

/** Seeded 3D gradient noise (improved Perlin), about -1 to 1. */
export function createNoise(seed: number): (x: number, y: number, z: number) => number {
  const p = Array.from({ length: 256 }, (_, i) => i);
  let state = seed >>> 0 || 1;
  const random = () => {
    state = (state * 1_664_525 + 1_013_904_223) >>> 0;
    return state / 4_294_967_296;
  };
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const t = p[i] ?? 0;
    p[i] = p[j] ?? 0;
    p[j] = t;
  }
  const perm = new Uint8Array(512);
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255] ?? 0;
  const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const grad = (hash: number, x: number, y: number, z: number) => {
    const h = hash & 15;
    const u = h < 8 ? x : y;
    const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
    return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
  };
  const at = (i: number) => perm[i] ?? 0;
  return (x, y, z) => {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    const Z = Math.floor(z) & 255;
    const fx = x - Math.floor(x);
    const fy = y - Math.floor(y);
    const fz = z - Math.floor(z);
    const u = fade(fx);
    const v = fade(fy);
    const w = fade(fz);
    const A = at(X) + Y;
    const AA = at(A) + Z;
    const AB = at(A + 1) + Z;
    const B = at(X + 1) + Y;
    const BA = at(B) + Z;
    const BB = at(B + 1) + Z;
    return lerp(
      lerp(lerp(grad(at(AA), fx, fy, fz), grad(at(BA), fx - 1, fy, fz), u), lerp(grad(at(AB), fx, fy - 1, fz), grad(at(BB), fx - 1, fy - 1, fz), u), v),
      lerp(lerp(grad(at(AA + 1), fx, fy, fz - 1), grad(at(BA + 1), fx - 1, fy, fz - 1), u), lerp(grad(at(AB + 1), fx, fy - 1, fz - 1), grad(at(BB + 1), fx - 1, fy - 1, fz - 1), u), v),
      w,
    );
  };
}

/**
 * The segment a contour draws through one grid cell (marching squares), given which corners are above the level
 * (bits: top-left 8, top-right 4, bottom-right 2, bottom-left 1) and where it crosses each edge.
 */
function cellSegments(path: Path2D, index: number, box: Box, cross: { top: number; right: number; bottom: number; left: number }) {
  const [x0, y0, x1, y1] = box;
  const { top, right, bottom, left } = cross;
  const line = (ax: number, ay: number, bx: number, by: number) => {
    path.moveTo(ax, ay);
    path.lineTo(bx, by);
  };
  switch (index) {
    case 1:
    case 14:
      line(x0, left, bottom, y1);
      break;
    case 2:
    case 13:
      line(bottom, y1, x1, right);
      break;
    case 3:
    case 12:
      line(x0, left, x1, right);
      break;
    case 4:
    case 11:
      line(top, y0, x1, right);
      break;
    case 6:
    case 9:
      line(top, y0, bottom, y1);
      break;
    case 7:
    case 8:
      line(x0, left, top, y0);
      break;
    // Saddles: opposite corners are high, so the level crosses the cell twice.
    case 5:
      line(x0, left, top, y0);
      line(bottom, y1, x1, right);
      break;
    case 10:
      line(top, y0, x1, right);
      line(x0, left, bottom, y1);
      break;
    default:
      break;
  }
}

/**
 * Offers a point on an index contour as a label spot. Slots drift with the terrain and every other row is offset by
 * half a slot, so labels scatter instead of lining up in a grid.
 */
function offerLabel(slots: LabelSlots, label: Omit<Label, "score">) {
  const { x, y } = label;
  if (y < slots.height * LABEL_MARGIN || y > slots.height * (1 - LABEL_MARGIN) || x < 24 || x > slots.width - 24) return;
  if (slots.avoid.some(([x0, y0, x1, y1]) => x > x0 && x < x1 && y > y0 && y < y1)) return;
  const row = Math.floor(y / LABEL_SPACING);
  const shifted = x + slots.drift + (row % 2) * (LABEL_SPACING / 2);
  const col = Math.floor(shifted / LABEL_SPACING);
  const score = (shifted - (col + 0.5) * LABEL_SPACING) ** 2 + (y - (row + 0.5) * LABEL_SPACING) ** 2;
  // Too far from the slot's centre: a neighbouring label could sit right next to it.
  if (score > (LABEL_SPACING * 0.32) ** 2) return;
  const key = row * 100_000 + col;
  const current = slots.best.get(key);
  if (!current || score < current.score) slots.best.set(key, { ...label, score });
}

/** Traces every contour level through the field and offers label spots on the index contours. */
function traceContours(field: Float32Array, cols: number, rows: number, interval: number, minor: Path2D, major: Path2D, slots: LabelSlots | null) {
  const half = CELL / 2;
  for (let j = 0; j < rows - 1; j++) {
    for (let i = 0; i < cols - 1; i++) {
      const a = field[j * cols + i] ?? 0;
      const b = field[j * cols + i + 1] ?? 0;
      const c = field[(j + 1) * cols + i + 1] ?? 0;
      const d = field[(j + 1) * cols + i] ?? 0;
      const first = Math.ceil(Math.min(a, b, c, d) / interval);
      const last = Math.floor(Math.max(a, b, c, d) / interval);
      if (first > last) continue;
      const x0 = i * CELL;
      const y0 = j * CELL;
      const box: Box = [x0, y0, x0 + CELL, y0 + CELL];
      for (let level = first; level <= last; level++) {
        const t = level * interval;
        const index = (a > t ? 8 : 0) | (b > t ? 4 : 0) | (c > t ? 2 : 0) | (d > t ? 1 : 0);
        if (index === 0 || index === 15) continue;
        const isIndex = level % INDEX_EVERY === 0;
        cellSegments(isIndex ? major : minor, index, box, {
          top: x0 + CELL * ((t - a) / (b - a)),
          right: y0 + CELL * ((t - b) / (c - b)),
          bottom: x0 + CELL * ((t - d) / (c - d)),
          left: y0 + CELL * ((t - a) / (d - a)),
        });
        // Saddles are poor label spots: the line turns sharply there.
        if (!isIndex || !slots || index === 5 || index === 10) continue;
        // The cell's gradient gives a steadier direction than the short segment; slide from the centre onto the line.
        const gx = b - a + c - d;
        const gy = d - a + c - b;
        const px = gx / (2 * CELL);
        const py = gy / (2 * CELL);
        const g2 = px * px + py * py;
        const lift = g2 > 0 ? (t - (a + b + c + d) / 4) / g2 : 0;
        let angle = Math.atan2(gx, -gy);
        // Keep the text upright, and skip steep stretches: a number on its side is hard to read.
        if (angle > Math.PI / 2) angle -= Math.PI;
        else if (angle < -Math.PI / 2) angle += Math.PI;
        if (Math.abs(angle) > MAX_LABEL_ANGLE) continue;
        const ox = Math.max(-half, Math.min(half, lift * px));
        const oy = Math.max(-half, Math.min(half, lift * py));
        offerLabel(slots, { x: x0 + half + ox, y: y0 + half + oy, angle, level });
      }
    }
  }
}

/**
 * A topographic map behind your content: seeded terrain traced into contour lines (marching squares) that drift
 * slowly, every fifth line heavier with its elevation printed on it, as on a survey map. The labels keep clear of
 * the content. Move the pointer to raise a hill; click or tap to send a ripple. Canvas, half rate while only the
 * drift moves, nothing while offscreen or in a hidden tab. Reduced motion or `paused`: one still map, no hill.
 */
export function TopoBackground({
  density,
  speed,
  color,
  mask = "edges",
  focus,
  intensity,
  paused,
  interactive = true,
  labels = true,
  seed = 26,
  clear = true,
  className,
  style,
  children,
}: TopoBackgroundProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { live, reduced } = useLive(root, paused);
  const s = speedScale(speed);
  const k = intensityScale(intensity);
  const css = tokenColor(color);
  const interval = INTERVAL / densityScale(density);
  const moving = live && !reduced;
  const motion = useRef({ moving, start: () => {} });

  useEffect(() => {
    const el = root.current;
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!el || !cv || !ctx) return;
    const noise = createNoise(seed);
    let w = 0;
    let h = 0;
    let cols = 0;
    let rows = 0;
    let field = new Float32Array(0);
    let ink = "rgb(128 128 128)";
    const hill = { x: 0, y: 0, tx: 0, ty: 0, amount: 0, on: false };
    const ripples: { x: number; y: number; start: number }[] = [];
    let time = 0;
    let last = 0;
    let lastPaint = 0;
    let raf = 0;
    const slots: LabelSlots = { drift: 0, width: 0, height: 0, best: new Map(), avoid: [] };

    const sample = (now: number) => {
      const z = time * 0.05;
      const drift = time * 6;
      const hillOn = hill.amount > 0.001;
      const spread = 2 * HILL_SPREAD * HILL_SPREAD;
      const ring = 2 * RIPPLE_WIDTH * RIPPLE_WIDTH;
      for (let j = 0; j < rows; j++) {
        const y = j * CELL;
        for (let i = 0; i < cols; i++) {
          const x = i * CELL;
          const nx = (x + drift) / TERRAIN_SCALE;
          const ny = y / TERRAIN_SCALE;
          let v = noise(nx, ny, z) * 0.78 + noise(nx * 2.3 + 17.1, ny * 2.3 + 4.7, z * 1.4) * 0.22;
          if (hillOn) {
            const dx = x - hill.x;
            const dy = y - hill.y;
            v += HILL_HEIGHT * hill.amount * Math.exp(-(dx * dx + dy * dy) / spread);
          }
          for (const r of ripples) {
            const age = now - r.start;
            const d = Math.hypot(x - r.x, y - r.y) - age * RIPPLE_SPEED;
            const fade = 1 - age / RIPPLE_MS;
            // A short train of crests and troughs, like a stone dropped in water.
            v += RIPPLE_HEIGHT * fade * fade * Math.exp(-(d * d) / ring) * Math.cos((d / RIPPLE_WAVELENGTH) * Math.PI * 2);
          }
          field[j * cols + i] = v;
        }
      }
    };

    const paint = (now: number) => {
      sample(now);
      const minor = new Path2D();
      const major = new Path2D();
      slots.best.clear();
      slots.drift = time * 6;
      slots.width = w;
      slots.height = h;
      traceContours(field, cols, rows, interval, minor, major, labels ? slots : null);
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = ink;
      ctx.fillStyle = ink;
      ctx.lineCap = "round";
      ctx.globalAlpha = Math.min(1, 0.16 * k);
      ctx.lineWidth = 0.75;
      ctx.stroke(minor);
      ctx.globalAlpha = Math.min(1, 0.34 * k);
      ctx.lineWidth = 1.1;
      ctx.stroke(major);
      if (clear && slots.avoid.length) {
        // Knock the lines out under the content with soft edges: each box is filled far off-canvas and only its
        // blurred shadow lands here, which works in every browser (no canvas filter needed).
        const off = 10_000;
        ctx.save();
        ctx.globalCompositeOperation = "destination-out";
        ctx.globalAlpha = 1;
        ctx.shadowColor = "#000";
        ctx.shadowBlur = 22;
        ctx.shadowOffsetX = off * ctx.getTransform().a;
        ctx.beginPath();
        for (const [x0, y0, x1, y1] of slots.avoid) ctx.roundRect(x0 - off + 6, y0 + 6, x1 - x0 - 12, y1 - y0 - 12, 10);
        ctx.fill();
        ctx.restore();
      }
      if (labels) {
        // Knock the lines out under each label, then print the elevation, so the contour breaks where the number sits.
        ctx.font = LABEL_FONT;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        for (const label of slots.best.values()) {
          const text = `${LABEL_BASE + label.level * LABEL_STEP}`;
          const tw = ctx.measureText(text).width + 8;
          ctx.save();
          ctx.translate(Math.round(label.x), Math.round(label.y));
          ctx.rotate(label.angle);
          ctx.globalCompositeOperation = "destination-out";
          ctx.globalAlpha = 1;
          ctx.fillRect(-tw / 2, -6, tw, 12);
          ctx.globalCompositeOperation = "source-over";
          ctx.globalAlpha = Math.min(1, 0.5 * k);
          ctx.fillText(text, 0, 0.5);
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;
    };

    const fit = () => {
      const f = fitCanvas(cv, el);
      w = f.w;
      h = f.h;
      ctx.setTransform(f.dpr, 0, 0, f.dpr, 0, 0);
      cols = Math.ceil(w / CELL) + 1;
      rows = Math.ceil(h / CELL) + 1;
      field = new Float32Array(cols * rows);
      slots.avoid = contentRects(el, true, undefined, [16, 12]);
      paint(performance.now());
    };

    const frame = (now: number) => {
      raf = 0;
      if (!motion.current.moving) return;
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      const follow = 1 - Math.exp(-HILL_FOLLOW * dt);
      hill.x += (hill.tx - hill.x) * follow;
      hill.y += (hill.ty - hill.y) * follow;
      const goal = hill.on ? 1 : 0;
      hill.amount += (goal - hill.amount) * (1 - Math.exp(-HILL_RISE * dt));
      const hillMoving = Math.abs(hill.tx - hill.x) > 0.5 || Math.abs(hill.ty - hill.y) > 0.5 || Math.abs(goal - hill.amount) > 0.002;
      while (ripples.length && now - (ripples[0]?.start ?? 0) > RIPPLE_MS) ripples.shift();
      const settling = hillMoving || ripples.length > 0;
      time += dt * s;
      // The drift alone is slow: half the frame rate looks the same. Anything following the hand gets every frame.
      if (settling || now - lastPaint >= IDLE_FRAME_MS) {
        paint(now);
        lastPaint = now;
      }
      if (s > 0 || settling) raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (!raf && motion.current.moving) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };
    const m = motion.current;
    m.start = start;

    ink = (() => {
      const [r, g, b] = resolveRgba(el, css);
      return `rgb(${r} ${g} ${b})`;
    })();
    fit();
    start();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    const offPaper = onPaper(fit, () => cv);
    window.addEventListener("resize", fit);
    const unwatchContent = watchContent(el, () => {
      slots.avoid = contentRects(el, true, undefined, [16, 12]);
      if (!raf) paint(performance.now());
    });
    const unwatchTheme = watchTheme(() => {
      const [r, g, b] = resolveRgba(el, css);
      ink = `rgb(${r} ${g} ${b})`;
      if (!raf) paint(performance.now());
    });

    const local = (e: PointerEvent) => {
      const rect = cv.getBoundingClientRect();
      const z = rect.width ? w / rect.width : 1;
      return { x: (e.clientX - rect.left) * z, y: (e.clientY - rect.top) * z };
    };
    const onMove = (e: PointerEvent) => {
      // Touch has no hover: a hill left where a finger lifted looks wrong.
      if (e.pointerType !== "mouse" || !motion.current.moving) return;
      const p = local(e);
      if (!hill.on) {
        // Rise where the pointer came in, not slide over from where it left.
        hill.x = p.x;
        hill.y = p.y;
      }
      hill.tx = p.x;
      hill.ty = p.y;
      hill.on = true;
      start();
    };
    const onLeave = () => {
      hill.on = false;
      start();
    };
    const onDown = (e: PointerEvent) => {
      // Clicks on the content (links, buttons, fields) are not meant for the map.
      if (!motion.current.moving || (e.target as Element | null)?.closest?.("a, button, input, textarea, select, label, [role=button]")) return;
      ripples.push({ ...local(e), start: performance.now() });
      if (ripples.length > 4) ripples.shift();
      start();
    };
    if (interactive) {
      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerleave", onLeave);
      el.addEventListener("pointerdown", onDown);
    }

    return () => {
      cancelAnimationFrame(raf);
      m.start = () => {};
      ro.disconnect();
      offPaper();
      window.removeEventListener("resize", fit);
      unwatchContent();
      unwatchTheme();
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("pointerdown", onDown);
    };
  }, [css, k, s, interval, interactive, labels, seed, clear]);

  // Start and stop with the motion gate: offscreen, hidden tab, paused or reduced motion stop the loop on the next frame.
  useEffect(() => {
    motion.current.moving = moving;
    if (moving) motion.current.start();
  }, [moving]);

  return (
    <BackgroundFrame ref={root} name="topo-background" live={live} mask={mask} focus={focus} className={className} style={style} layer={<canvas ref={canvas} className="absolute inset-0" />}>
      {children}
    </BackgroundFrame>
  );
}

export default TopoBackground;
