"use client";
/** @registry name="highlighter" type="ui" title="Highlighter" description="A hand-drawn mark on a phrase: marker highlight, underline, box, circle, strike-through, cross-out or brackets, drawn in SVG when it scrolls into view." */

/**
 * Adapted from magicuidesign/magicui (MIT, © Magic UI) apps/www/registry/magicui/highlighter.tsx @2ef6969, which wraps
 * the rough-notation library; the sketchy strokes are re-implemented here in SVG without it.
 *
 * Highlighter: the phrase stays real, untouched text (links and screen readers work as usual). Next to it sits an
 * aria-hidden 1px SVG, absolutely positioned at its static place, so it never moves the line. The
 * marks are measured from the phrase's line boxes (one per wrapped line for highlight, underline and strike) relative
 * to that SVG, drawn as slightly wobbly seeded curves (the same shape on every render), and stroked on with
 * stroke-dashoffset. The highlight sits behind the text, the other marks over it.
 */

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { TEXT_GATE, useLive } from "@/components/ui/some-uiux/text-animation/text-core";

export type HighlighterAction = "highlight" | "underline" | "box" | "circle" | "strike" | "cross" | "bracket";

export interface HighlighterProps {
  /** The phrase to mark. Stays plain, selectable text. */
  children: ReactNode;
  /** The mark. Default "highlight". */
  action?: HighlighterAction;
  /** Any CSS colour or variable. Default a marker yellow for highlight (tuned for light and dark), the theme's --su-brand, else var(--chart-1), for the rest. */
  color?: string;
  /** Stroke width in px for the line marks. Default 2. */
  strokeWidth?: number;
  /** Ms to draw the whole mark, all passes and lines. Default 800. */
  duration?: number;
  /** Ms to wait before drawing. Default 0. */
  delay?: number;
  /** Times the pen goes over the mark, each a little off the last. Default 2. */
  iterations?: number;
  /** Space between the text and the mark in px. Default 2 for highlight, 4 for box and brackets, 6 for circle, 0 otherwise. */
  padding?: number;
  /** Draw when the phrase scrolls into view (default) or as soon as it mounts. */
  trigger?: "mount" | "view";
  /** Seed for the wobble. Default 1. */
  seed?: number;
  paused?: boolean;
  className?: string;
}

type Box = { x: number; y: number; w: number; h: number };
export interface MarkPath {
  d: string;
  /** Stroke width in px. */
  width: number;
  /** Share of the drawing time, 0–1. */
  share: number;
  cap: "round" | "butt";
}

const PAD: Record<HighlighterAction, number> = { highlight: 2, underline: 0, box: 4, circle: 6, strike: 0, cross: 0, bracket: 4 };

/** Small seeded PRNG, so a mark keeps its shape across renders and server/client. */
function prng(seed: number): () => number {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (n: number) => Math.round(n * 10) / 10;

/** A hand-drawn straight line: the ends a little off, the middle bowing slightly to one side. */
export function roughLine(x1: number, y1: number, x2: number, y2: number, rng: () => number, wobble = 1): string {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const a = Math.min(len * 0.03, 2.2) * wobble;
  const [nx, ny] = [-(y2 - y1) / len, (x2 - x1) / len];
  const j = () => (rng() - 0.5) * a;
  const bow = (rng() - 0.5) * a * 1.6;
  const sx = x1 + j();
  const sy = y1 + j();
  const ex = x2 + j();
  const ey = y2 + j();
  const c1 = [x1 + (x2 - x1) / 3 + nx * bow, y1 + (y2 - y1) / 3 + ny * bow];
  const c2 = [x1 + ((x2 - x1) * 2) / 3 + nx * bow * 0.6, y1 + ((y2 - y1) * 2) / 3 + ny * bow * 0.6];
  return `M${f(sx)} ${f(sy)}C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(ex)} ${f(ey)}`;
}

/** A hand-drawn ellipse: starts at a random angle, the radius drifts a little, and the end overshoots the start. */
export function roughEllipse(cx: number, cy: number, rx: number, ry: number, rng: () => number): string {
  const n = 10;
  const start = rng() * Math.PI * 2;
  const sweep = Math.PI * 2 + 0.35 + rng() * 0.35;
  const pts = Array.from({ length: n + 1 }, (_, i) => {
    const t = start + (sweep * i) / n;
    const k = 1 + (rng() - 0.5) * 0.06 + (i === n ? 0.03 : 0);
    return [cx + Math.cos(t) * rx * k, cy + Math.sin(t) * ry * k] as const;
  });
  // Catmull-Rom through the points, as cubic Béziers.
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(n, i + 2)];
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}

/**
 * The paths of a mark, from the phrase's line boxes (relative to the SVG origin). Pure, so it is the same in tests.
 * Each path gets its share of the drawing time by length, so long lines take longer than short ones.
 */
export function markPaths(action: HighlighterAction, lines: Box[], opts: { padding: number; strokeWidth: number; iterations: number; seed: number }): MarkPath[] {
  if (!lines.length) return [];
  const rng = prng(opts.seed * 31 + action.length);
  const pad = opts.padding;
  const sw = opts.strokeWidth;
  const passes = Math.max(1, Math.round(opts.iterations));
  const x0 = Math.min(...lines.map((l) => l.x));
  const y0 = Math.min(...lines.map((l) => l.y));
  const x1 = Math.max(...lines.map((l) => l.x + l.w));
  const y1 = Math.max(...lines.map((l) => l.y + l.h));
  const out: { d: string; width: number; len: number; cap: "round" | "butt" }[] = [];
  for (let p = 0; p < passes; p++) {
    switch (action) {
      case "highlight":
        // Marker strokes a bit thinner than the line, alternately high and low, with ragged ends: together they cover
        // the line with uneven edges, the way a chisel-tip marker does. One pass draws a single full-height band.
        for (const l of lines) {
          const shift = passes === 1 ? 0 : (p % 2 ? 1 : -1) * l.h * 0.1;
          const y = l.y + l.h / 2 + shift + (rng() - 0.5) * l.h * 0.06;
          const tilt = (rng() - 0.5) * l.h * 0.1;
          out.push({
            d: roughLine(l.x - pad + (rng() - 0.5) * 4, y - tilt, l.x + l.w + pad + (rng() - 0.5) * 4, y + tilt, rng, 0.5),
            width: l.h * (passes === 1 ? 0.92 : 0.74),
            len: l.w,
            cap: "butt",
          });
        }
        break;
      case "underline":
        for (const l of lines) {
          const y = l.y + l.h * 0.94 + pad;
          out.push({ d: roughLine(l.x, y, l.x + l.w, y, rng), width: sw, len: l.w, cap: "round" });
        }
        break;
      case "strike":
        for (const l of lines) {
          const y = l.y + l.h * 0.56;
          out.push({ d: roughLine(l.x - 1, y, l.x + l.w + 1, y, rng), width: sw, len: l.w, cap: "round" });
        }
        break;
      case "cross": {
        const w = x1 - x0;
        out.push({ d: roughLine(x0, y0 + 2, x1, y1 - 2, rng), width: sw, len: w, cap: "round" });
        out.push({ d: roughLine(x1, y0 + 2, x0, y1 - 2, rng), width: sw, len: w, cap: "round" });
        break;
      }
      case "box": {
        const [l, t, r, b] = [x0 - pad, y0 - pad, x1 + pad, y1 + pad];
        out.push({ d: roughLine(l, t, r, t, rng) + roughLine(r, t, r, b, rng) + roughLine(r, b, l, b, rng) + roughLine(l, b, l, t, rng), width: sw, len: 2 * (r - l + b - t), cap: "round" });
        break;
      }
      case "circle": {
        const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
        // Around the phrase with a little room; the root adds .3em of inline padding for circle, so the stroke lands
        // in that space instead of on the words beside it.
        const rx = ((x1 - x0) / 2) * 1.04 + pad * 0.5;
        const ry = ((y1 - y0) / 2) * 1.25 + pad;
        out.push({ d: roughEllipse(cx, cy, rx, ry, rng), width: sw, len: Math.PI * (rx + ry), cap: "round" });
        break;
      }
      case "bracket": {
        const arm = Math.min(10, (y1 - y0) * 0.28);
        const [l, t, r, b] = [x0 - pad, y0 - pad * 0.5, x1 + pad, y1 + pad * 0.5];
        out.push({ d: roughLine(l + arm, t, l, t, rng, 0.5) + roughLine(l, t, l, b, rng, 0.5) + roughLine(l, b, l + arm, b, rng, 0.5), width: sw, len: b - t + 2 * arm, cap: "round" });
        out.push({ d: roughLine(r - arm, t, r, t, rng, 0.5) + roughLine(r, t, r, b, rng, 0.5) + roughLine(r, b, r - arm, b, rng, 0.5), width: sw, len: b - t + 2 * arm, cap: "round" });
        break;
      }
    }
  }
  const total = out.reduce((s, o) => s + Math.max(1, o.len), 0);
  return out.map((o) => ({ d: o.d, width: f(o.width), cap: o.cap, share: Math.max(1, o.len) / total }));
}

/** Rects of the phrase's line boxes, relative to `origin`. Line boxes of the same line (inline children) are merged. */
function lineBoxes(el: HTMLElement, origin: DOMRect): Box[] {
  const range = document.createRange();
  range.selectNodeContents(el);
  const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0.5 && r.height > 0.5);
  range.detach();
  const lines: Box[] = [];
  for (const r of rects) {
    const box = { x: r.left - origin.left, y: r.top - origin.top, w: r.width, h: r.height };
    const same = lines.find((l) => Math.abs(l.y + l.h / 2 - (box.y + box.h / 2)) < Math.min(l.h, box.h) / 2);
    if (same) {
      const x = Math.min(same.x, box.x);
      const y = Math.min(same.y, box.y);
      same.w = Math.max(same.x + same.w, box.x + box.w) - x;
      same.h = Math.max(same.y + same.h, box.y + box.h) - y;
      same.x = x;
      same.y = y;
    } else lines.push(box);
  }
  return lines;
}

/**
 * A hand-drawn mark on a phrase inside your text: a marker highlight, an underline, a box, a circle, a strike-through,
 * a cross-out or brackets. Draws itself when it scrolls into view and redraws (without animating) when the text
 * reflows. The phrase stays real text; the mark is decorative, so do not let it carry meaning on its own. Reduced
 * motion shows it drawn; offscreen and hidden tabs pause it.
 */
export function Highlighter({
  children,
  action = "highlight",
  color,
  strokeWidth = 2,
  duration = 800,
  delay = 0,
  iterations = 2,
  padding,
  trigger = "view",
  seed = 1,
  paused,
  className,
}: HighlighterProps) {
  const root = useRef<HTMLSpanElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const { live } = useLive(root, paused);
  const [shown, setShown] = useState(trigger === "mount");
  const [paths, setPaths] = useState<MarkPath[]>([]);
  // The first drawing animates; redraws after a reflow or a font swap appear at once.
  const [animate, setAnimate] = useState(true);
  const pad = padding ?? PAD[action];

  useEffect(() => {
    const el = root.current;
    if (trigger !== "view" || !el) return;
    // IntersectionObserver is in every browser the kit supports; without it the phrase stays unmarked.
    if (typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [trigger]);

  // Measure and draw. Re-measures when the containing block resizes, the window resizes or the fonts arrive.
  useLayoutEffect(() => {
    const t = text.current;
    const s = svg.current;
    if (!shown || !t || !s) return;
    let last = "";
    const measure = () => {
      const next = markPaths(action, lineBoxes(t, s.getBoundingClientRect()), { padding: pad, strokeWidth, iterations, seed });
      const key = next.map((p) => p.d).join("|");
      if (key === last) return;
      if (last) setAnimate(false);
      last = key;
      setPaths(next);
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (t.parentElement?.parentElement) ro.observe(t.parentElement.parentElement);
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [shown, action, pad, strokeWidth, iterations, seed, children]);

  const ink = color ?? (action === "highlight" ? "var(--su-hl-mark)" : "var(--su-brand, var(--chart-1))");
  let at = delay;

  return (
    <span
      ref={root}
      data-su-text="highlighter"
      data-live={live}
      className={cn(
        "relative isolate",
        action === "circle" && "px-[.3em]",
        "[--su-hl-mark:color-mix(in_oklab,#fde047_70%,var(--background))] dark:[--su-hl-mark:color-mix(in_oklab,#ca8a04_42%,var(--background))]",
        className,
      )}
    >
      <style href="su-text-core" precedence="default">
        {TEXT_GATE}
      </style>
      {/* 1px, at its static place (a zero-size SVG would not paint at all): the marks are drawn relative to where it actually sits. */}
      <svg ref={svg} aria-hidden="true" focusable="false" className={cn("pointer-events-none absolute size-px overflow-visible", action === "highlight" && "-z-10")}>
        {shown &&
          paths.map((p, i) => {
            const dur = duration * p.share;
            const style = animate
              ? { animation: `su-hl-draw ${Math.max(60, dur).toFixed(0)}ms cubic-bezier(.45,.05,.55,.95) ${at.toFixed(0)}ms backwards` }
              : undefined;
            at += dur;
            return <path key={i} d={p.d} pathLength={1} fill="none" stroke={ink} strokeWidth={p.width} strokeLinecap={p.cap} strokeLinejoin="round" strokeDasharray="1 1" style={style} />;
          })}
      </svg>
      <span ref={text}>{children}</span>
    </span>
  );
}

export default Highlighter;
